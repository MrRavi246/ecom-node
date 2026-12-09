import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { requireSameOrigin } from "@/lib/auth/origin";
import { prisma } from "@/lib/prisma";

const querySchema = z.object({
  productId: z.coerce.number().int().positive(),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

const reviewSchema = z
  .object({
    productId: z.number().int().positive(),
    rating: z.number().int().min(1).max(5),
    title: z.string().trim().max(255).default(""),
    comment: z.string().trim().min(5).max(4000),
  })
  .strict();

export async function GET(request: Request) {
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    productId: url.searchParams.get("productId"),
    page: url.searchParams.get("page") ?? "1",
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid review page" }, { status: 400 });
  }

  const pageSize = 5;
  const rows = await prisma.reviews.findMany({
    where: { product_id: parsed.data.productId },
    orderBy: { id: "desc" },
    skip: (parsed.data.page - 1) * pageSize,
    take: pageSize + 1,
    select: {
      id: true,
      user_name: true,
      rating: true,
      title: true,
      comment: true,
      created_at: true,
    },
  });

  return NextResponse.json(
    {
      reviews: rows.slice(0, pageSize).map((review) => ({
        id: review.id,
        userName: review.user_name,
        rating: review.rating,
        title: review.title,
        comment: review.comment,
        createdAt: review.created_at?.toISOString() ?? null,
      })),
      hasMore: rows.length > pageSize,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request: Request) {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const session = await auth();
  if (
    session?.user?.accountType !== "customer" ||
    !session.user.id ||
    !session.user.email
  ) {
    return NextResponse.json({ error: "Sign in to submit a review" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request body" }, { status: 400 });
  }

  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Review details are invalid" }, { status: 400 });
  }

  const product = await prisma.products.findUnique({
    where: { id: parsed.data.productId },
    select: { id: true },
  });
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const userName = session.user.name?.trim().slice(0, 150) || "Verified Customer";
  const userEmail = session.user.email.trim().toLowerCase().slice(0, 150);
  try {
    await prisma.$transaction(async (transaction) => {
      await transaction.reviews.create({
        data: {
          product_id: parsed.data.productId,
          user_name: userName,
          user_email: userEmail,
          rating: parsed.data.rating,
          title: parsed.data.title,
          comment: parsed.data.comment,
        },
      });

      const summary = await transaction.reviews.aggregate({
        where: { product_id: parsed.data.productId },
        _avg: { rating: true },
        _count: { _all: true },
      });
      await transaction.products.update({
        where: { id: parsed.data.productId },
        data: {
          rating: summary._avg.rating ?? 0,
          reviews_count: summary._count._all,
        },
      });
    });
  } catch {
    console.error("Product review could not be saved");
    return NextResponse.json({ error: "Review could not be saved" }, { status: 500 });
  }

  return NextResponse.json({ message: "Review submitted" }, { status: 201 });
}

