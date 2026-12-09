import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { requireSameOrigin } from "@/lib/auth/origin";
import { readJsonBody } from "@/lib/http-json";
import { prisma } from "@/lib/prisma";

const addressFields = {
  addressTitle: z.string().trim().min(1).max(100),
  fullName: z.string().trim().min(2).max(150),
  phone: z.string().trim().min(7).max(20).regex(/^[0-9+().\-\s]+$/),
  addressLine1: z.string().trim().min(3).max(255),
  addressLine2: z.string().trim().max(255).nullable().optional(),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  pincode: z.string().trim().min(4).max(20).regex(/^[A-Za-z0-9 -]+$/),
};

const postSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("add"), ...addressFields, isDefault: z.boolean() }).strict(),
  z.object({ action: z.literal("set-default"), id: z.number().int().positive() }).strict(),
]);
const deleteSchema = z.object({
  action: z.literal("delete"),
  id: z.number().int().positive(),
}).strict();

class AddressMutationError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

async function customerId(): Promise<number | null> {
  const session = await auth();
  if (session?.user.accountType !== "customer" || !session.user.id) return null;
  const id = Number(session.user.id);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

async function mutateAddress(
  userId: number,
  input: z.infer<typeof postSchema> | z.infer<typeof deleteSchema>,
) {
  return prisma.$transaction(async (transaction) => {
    const user = await transaction.$queryRaw<Array<{ id: number }>>`
      SELECT id FROM users WHERE id = ${userId} FOR UPDATE
    `;
    if (user.length === 0) throw new AddressMutationError("Customer account not found", 401);

    if (input.action === "add") {
      const count = await transaction.user_addresses.count({ where: { user_id: userId } });
      const makeDefault = input.isDefault || count === 0;
      if (makeDefault) {
        await transaction.user_addresses.updateMany({
          where: { user_id: userId },
          data: { is_default: false },
        });
      }
      await transaction.user_addresses.create({
        data: {
          user_id: userId,
          address_title: input.addressTitle,
          full_name: input.fullName,
          phone: input.phone,
          address_line1: input.addressLine1,
          address_line2: input.addressLine2 || null,
          city: input.city,
          state: input.state,
          pincode: input.pincode,
          is_default: makeDefault,
        },
      });
      return "Address saved.";
    }

    const address = await transaction.user_addresses.findFirst({
      where: { id: input.id, user_id: userId },
      select: { id: true, is_default: true },
    });
    if (!address) throw new AddressMutationError("Address not found", 404);

    if (input.action === "set-default") {
      await transaction.user_addresses.updateMany({
        where: { user_id: userId },
        data: { is_default: false },
      });
      await transaction.user_addresses.update({
        where: { id: address.id },
        data: { is_default: true },
      });
      return "Default address updated.";
    }

    await transaction.user_addresses.delete({
      where: { id: address.id },
    });
    if (address.is_default) {
      const replacement = await transaction.user_addresses.findFirst({
        where: { user_id: userId },
        orderBy: { id: "desc" },
        select: { id: true },
      });
      if (replacement) {
        await transaction.user_addresses.update({
          where: { id: replacement.id },
          data: { is_default: true },
        });
      }
    }
    return "Address removed.";
  });
}

export async function POST(request: Request): Promise<Response> {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const userId = await customerId();
  if (!userId) return NextResponse.json({ error: "Sign in to manage addresses" }, { status: 401 });

  const body = await readJsonBody(request);
  if (!body.ok) return NextResponse.json({ error: "Invalid JSON request" }, { status: 400 });
  const parsed = postSchema.safeParse(body.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Address details are invalid" }, { status: 400 });
  }

  try {
    const message = await mutateAddress(userId, parsed.data);
    return NextResponse.json({ message }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof AddressMutationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Customer address could not be updated");
    return NextResponse.json({ error: "Address could not be updated" }, { status: 500 });
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const userId = await customerId();
  if (!userId) return NextResponse.json({ error: "Sign in to manage addresses" }, { status: 401 });

  const body = await readJsonBody(request);
  if (!body.ok) return NextResponse.json({ error: "Invalid JSON request" }, { status: 400 });
  const parsed = deleteSchema.safeParse(body.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Address details are invalid" }, { status: 400 });
  }

  try {
    const message = await mutateAddress(userId, parsed.data);
    return NextResponse.json({ message }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof AddressMutationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Customer address could not be removed");
    return NextResponse.json({ error: "Address could not be removed" }, { status: 500 });
  }
}
