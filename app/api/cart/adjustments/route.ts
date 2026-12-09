import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { requireSameOrigin } from "@/lib/auth/origin";
import { readJsonBody } from "@/lib/http-json";
import { consumeRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import {
  CartCookieError,
  readCartState,
  readCheckoutAdjustments,
  writeCheckoutAdjustments,
} from "@/services/checkout/cart-state";
import { buildCheckoutQuote, getCouponEvaluation, getQuotePricing } from "@/services/checkout/checkout-data";
import { fromPaise } from "@/services/checkout/money";
import { serializePricedLine } from "@/services/checkout/pricing";
import type { CheckoutAdjustments } from "@/services/checkout/cart-state";

const requestSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("coupon"), code: z.string().trim().min(1).max(50) }).strict(),
  z.object({ action: z.literal("points"), points: z.number().int().min(0).max(1_000_000) }).strict(),
  z.object({ action: z.literal("clear-coupon") }).strict(),
  z.object({ action: z.literal("clear-points") }).strict(),
]);

function quoteResponse(
  quote: Awaited<ReturnType<typeof buildCheckoutQuote>>,
  adjustments: CheckoutAdjustments,
) {
  return NextResponse.json(
    {
      adjustments,
      items: quote.items.map(serializePricedLine),
      subtotalPaise: quote.subtotalPaise,
      subtotal: fromPaise(quote.subtotalPaise),
      shippingPaise: quote.shippingPaise,
      shipping: fromPaise(quote.shippingPaise),
      couponDiscountPaise: quote.couponDiscountPaise,
      couponDiscount: fromPaise(quote.couponDiscountPaise),
      couponCode: quote.couponCode,
      couponError: quote.couponError,
      loyaltyDiscountPaise: quote.loyaltyDiscountPaise,
      loyaltyDiscount: fromPaise(quote.loyaltyDiscountPaise),
      loyaltyPoints: quote.loyaltyPoints,
      loyaltyBalance: quote.loyaltyBalance,
      loyaltyError: quote.loyaltyError,
      totalPaise: quote.totalPaise,
      total: fromPaise(quote.totalPaise),
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function POST(request: Request): Promise<Response> {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const session = await auth();
  if (session?.user?.accountType !== "customer" || !session.user.id) {
    return NextResponse.json({ error: "Sign in to apply checkout discounts" }, { status: 401 });
  }
  const userId = Number(session.user.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: "Customer session is invalid" }, { status: 401 });
  }

  const limit = await consumeRateLimit("checkout", `checkout:${userId}`, request);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many checkout attempts" }, { status: 429 });
  }
  const body = await readJsonBody(request);
  if (!body.ok) {
    return NextResponse.json({ error: "Invalid JSON request" }, { status: 400 });
  }
  const parsed = requestSchema.safeParse(body.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Checkout adjustment is invalid" }, { status: 400 });
  }

  try {
    const [cart, current] = await Promise.all([readCartState(), readCheckoutAdjustments()]);
    let updated: CheckoutAdjustments;
    switch (parsed.data.action) {
      case "coupon": {
        const pricing = await getQuotePricing(prisma, cart);
        const result = await getCouponEvaluation(
          prisma,
          parsed.data.code,
          userId,
          pricing.items,
        );
        if (!result.valid) {
          return NextResponse.json({ error: result.message }, { status: 400 });
        }
        updated = { ...current, couponCode: result.coupon.code };
        break;
      }
      case "points":
        updated = { ...current, loyaltyPoints: parsed.data.points };
        break;
      case "clear-coupon":
        updated = { ...current, couponCode: null };
        break;
      case "clear-points":
        updated = { ...current, loyaltyPoints: 0 };
        break;
    }

    const quote = await buildCheckoutQuote(prisma, cart, updated, userId, "ONLINE");
    if (quote.couponError) {
      return NextResponse.json({ error: quote.couponError }, { status: 400 });
    }
    if (updated.loyaltyPoints > 0 && quote.loyaltyError) {
      return NextResponse.json({ error: quote.loyaltyError }, { status: 400 });
    }

    if (parsed.data.action === "points" && quote.loyaltyPoints !== updated.loyaltyPoints) {
      updated = { ...updated, loyaltyPoints: quote.loyaltyPoints };
    }
    await writeCheckoutAdjustments(updated);
    return quoteResponse(quote, updated);
  } catch (error) {
    if (error instanceof CartCookieError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Checkout adjustment could not be calculated");
    return NextResponse.json({ error: "Checkout adjustment could not be applied" }, { status: 500 });
  }
}
