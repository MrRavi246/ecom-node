import { revalidateTag } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthorizedAdmin } from "../../../../../lib/auth/authorization";
import { hasSameOrigin } from "../../../../../lib/auth/origin";
import { loadEnv } from "../../../../../lib/env";
import { prisma } from "../../../../../lib/prisma";

const variantSchema = z.object({
  unit_size: z.string().trim().min(1).max(100),
  price: z.coerce.number().nonnegative(),
  original_price: z.coerce.number().nonnegative().default(0),
  image_url: z.string().trim().max(255).optional().default(""),
  images: z.string().optional().default(""),
});

const productPayloadSchema = z.object({
  name: z.string().trim().min(1).max(150),
  category: z.string().trim().min(1).max(100),
  price: z.coerce.number().nonnegative(),
  original_price: z.coerce.number().nonnegative(),
  unit_sizes: z.string().trim().max(255).default("50g, 100g, 250g"),
  badge: z.string().trim().max(100).optional().default("100% PURE & NATURAL"),
  rating: z.coerce.number().min(0).max(5).optional().default(4.9),
  reviews_count: z.coerce.number().int().nonnegative().optional().default(0),
  short_description: z.string().optional().default(""),
  full_description: z.string().optional().default(""),
  ingredients: z.string().optional().default(""),
  usage_instructions: z.string().optional().default(""),
  shelf_life: z.string().trim().max(100).optional().default("12 Months"),
  why_love_it: z.string().optional().default(""),
  stock_status: z.enum(["In_Stock", "Out_of_Stock"]).default("In_Stock"),
  image_url: z.string().trim().min(1).max(255),
  gallery_images: z.string().optional().default(""),
  variants: z.array(variantSchema).optional().default([]),
});

export async function PUT(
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
  const productId = Number.parseInt(id, 10);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ success: false, message: "Invalid product ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = productPayloadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Validation failed", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const { variants, ...productData } = parsed.data;
  const computedUnitSizes =
    variants.length > 0 ? variants.map((v) => v.unit_size).join(", ") : productData.unit_sizes;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.products.update({
        where: { id: productId },
        data: {
          ...productData,
          unit_sizes: computedUnitSizes,
          updated_at: new Date(),
        },
      });

      await tx.product_variants.deleteMany({ where: { product_id: productId } });
      if (variants.length > 0) {
        await tx.product_variants.createMany({
          data: variants.map((v) => ({
            product_id: productId,
            unit_size: v.unit_size,
            price: v.price,
            original_price: v.original_price,
            image_url: v.image_url,
            images: v.images || null,
          })),
        });
      }
    });
  } catch (err) {
    console.error("Failed to update product:", err);
    return NextResponse.json(
      { success: false, message: "Failed to update product in database." },
      { status: 500 },
    );
  }

  revalidateTag("catalog", "max");
  return NextResponse.json({ success: true, id: productId });
}

export async function DELETE(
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
  const productId = Number.parseInt(id, 10);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ success: false, message: "Invalid product ID" }, { status: 400 });
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.wishlist.deleteMany({ where: { product_id: productId } });
      await tx.orders.updateMany({
        where: { free_jar_product_id: productId },
        data: { free_jar_product_id: null },
      });
      await tx.reviews.deleteMany({ where: { product_id: productId } });
      await tx.coupon_products.deleteMany({ where: { product_id: productId } });
      await tx.coupon_excluded_products.deleteMany({ where: { product_id: productId } });
      await tx.products.delete({ where: { id: productId } });
    });
    revalidateTag("catalog", "max");
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("Failed to delete product:", err);
    return NextResponse.json(
      { success: false, message: "Failed to delete product." },
      { status: 500 },
    );
  }
}
