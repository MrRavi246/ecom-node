import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthorizedAdmin } from "../../../../../lib/auth/authorization";
import { hasSameOrigin } from "../../../../../lib/auth/origin";
import { loadEnv } from "../../../../../lib/env";
import { prisma } from "../../../../../lib/prisma";

const updateOrderSchema = z.object({
  status: z.enum([
    "Pending_Payment",
    "Placed",
    "Packed",
    "In_Transit",
    "Out_for_Delivery",
    "Delivered",
    "Cancelled",
  ]),
  awb_number: z.string().trim().max(50).optional().nullable(),
});

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasSameOrigin(request, loadEnv().APP_URL)) {
    return NextResponse.json({ success: false, message: "Invalid request origin" }, { status: 403 });
  }
  const authResult = await getAuthorizedAdmin("admin:access");
  if (!authResult.admin) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: authResult.status ?? 401 },
    );
  }
  const admin = authResult.admin;

  const { id } = await context.params;
  const orderId = Number.parseInt(id, 10);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ success: false, message: "Invalid order ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = updateOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid order data" }, { status: 400 });
  }

  await prisma.orders.update({
    where: { id: orderId },
    data: {
      status: parsed.data.status,
      ...(parsed.data.awb_number !== undefined
        ? { awb_number: parsed.data.awb_number || null }
        : {}),
    },
  });

  return NextResponse.json({ success: true });
}
