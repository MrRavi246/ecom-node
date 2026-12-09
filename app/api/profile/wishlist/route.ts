import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { requireSameOrigin } from "@/lib/auth/origin";
import { readJsonBody } from "@/lib/http-json";
import { prisma } from "@/lib/prisma";

const addSchema = z.object({
  action: z.literal("add"),
  productId: z.number().int().positive(),
}).strict();
const removeSchema = z.object({ id: z.number().int().positive() }).strict();

class WishlistMutationError extends Error {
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

export async function POST(request: Request): Promise<Response> {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const userId = await customerId();
  if (!userId) return NextResponse.json({ error: "Sign in to save wishlist items" }, { status: 401 });

  const body = await readJsonBody(request);
  if (!body.ok) return NextResponse.json({ error: "Invalid JSON request" }, { status: 400 });
  const parsed = addSchema.safeParse(body.value);
  if (!parsed.success) return NextResponse.json({ error: "Product details are invalid" }, { status: 400 });

  try {
    const product = await prisma.products.findUnique({
      where: { id: parsed.data.productId },
      select: { id: true, name: true, price: true, image_url: true },
    });
    if (!product) throw new WishlistMutationError("Product not found", 404);

    const message = await prisma.$transaction(async (transaction) => {
      const user = await transaction.$queryRaw<Array<{ id: number }>>`
        SELECT id FROM users WHERE id = ${userId} FOR UPDATE
      `;
      if (user.length === 0) throw new WishlistMutationError("Customer account not found", 401);
      const existing = await transaction.wishlist.findFirst({
        where: {
          user_id: userId,
          OR: [{ product_id: product.id }, { product_name: product.name }],
        },
        select: { id: true },
      });
      if (existing) return "This product is already in your wishlist.";
      await transaction.wishlist.create({
        data: {
          user_id: userId,
          product_id: product.id,
          product_name: product.name,
          price: product.price,
          image_path: product.image_url,
        },
      });
      return "Product added to your wishlist.";
    });
    return NextResponse.json({ message }, { headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    if (error instanceof WishlistMutationError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Wishlist item could not be added");
    return NextResponse.json({ error: "Wishlist item could not be added" }, { status: 500 });
  }
}

export async function DELETE(request: Request): Promise<Response> {
  const originError = requireSameOrigin(request);
  if (originError) return originError;
  const userId = await customerId();
  if (!userId) return NextResponse.json({ error: "Sign in to manage your wishlist" }, { status: 401 });

  const body = await readJsonBody(request);
  if (!body.ok) return NextResponse.json({ error: "Invalid JSON request" }, { status: 400 });
  const parsed = removeSchema.safeParse(body.value);
  if (!parsed.success) return NextResponse.json({ error: "Wishlist item is invalid" }, { status: 400 });

  try {
    const result = await prisma.wishlist.deleteMany({
      where: { id: parsed.data.id, user_id: userId },
    });
    if (result.count === 0) {
      return NextResponse.json({ error: "Wishlist item not found" }, { status: 404 });
    }
    return NextResponse.json(
      { message: "Wishlist item removed." },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    console.error("Wishlist item could not be removed");
    return NextResponse.json({ error: "Wishlist item could not be removed" }, { status: 500 });
  }
}
