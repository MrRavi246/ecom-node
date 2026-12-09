import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthorizedAdmin } from "../../../../lib/auth/authorization";
import { hasSameOrigin } from "../../../../lib/auth/origin";
import { loadEnv } from "../../../../lib/env";
import { prisma } from "../../../../lib/prisma";

const couponSchema = z.object({
  code: z.string().trim().min(2).max(50).transform((v) => v.toUpperCase()),
  name: z.string().trim().min(1).max(150),
  description: z.string().optional().default(""),
  discount_type: z.enum(["percentage", "fixed"]),
  discount_value: z.coerce.number().positive(),
  max_discount_amount: z.coerce.number().nonnegative().nullable().optional(),
  min_order_amount: z.coerce.number().nonnegative().default(0),
  start_date: z.string().nullable().optional(),
  expiry_date: z.string().nullable().optional(),
  total_usage_limit: z.coerce.number().int().positive().nullable().optional(),
  customer_usage_limit: z.coerce.number().int().positive().nullable().optional(),
  first_order_only: z.boolean().default(false),
  status: z.enum(["active", "disabled"]).default("active"),
});

export async function POST(request: NextRequest) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = couponSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Invalid coupon details", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const d = parsed.data;
  const created = await prisma.coupons.create({
    data: {
      code: d.code,
      name: d.name,
      description: d.description || null,
      discount_type: d.discount_type,
      discount_value: d.discount_value,
      max_discount_amount: d.max_discount_amount ?? null,
      min_order_amount: d.min_order_amount,
      start_date: d.start_date ? new Date(d.start_date) : null,
      expiry_date: d.expiry_date ? new Date(d.expiry_date) : null,
      total_usage_limit: d.total_usage_limit ?? null,
      customer_usage_limit: d.customer_usage_limit ?? null,
      first_order_only: d.first_order_only,
      status: d.status,
    },
  });

  return NextResponse.json({ success: true, id: created.id });
}
