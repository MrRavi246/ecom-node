import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { requireSameOrigin } from "@/lib/auth/origin";
import { consumeRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import {
  CartCookieError,
  readCartState,
  readCheckoutAdjustments,
} from "@/services/checkout/cart-state";
import { buildCheckoutQuote } from "@/services/checkout/checkout-data";
import { fromPaise } from "@/services/checkout/money";
import { serializePricedLine } from "@/services/checkout/pricing";

const quoteSchema = z.object({ paymentMethod: z.enum(["COD", "ONLINE"]) }).strict();

export async function POST(request: Request): Promise<Response> {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const session = await auth();
  if (session?.user?.accountType !== "customer" || !session.user.id) {
    return NextResponse.json({ error: "Sign in before checkout" }, { status: 401 });
  }
  const userId = Number(session.user.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: "Customer session is invalid" }, { status: 401 });
  }
  const limit = await consumeRateLimit("checkout", `checkout:${userId}`, request);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many checkout attempts" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON request" }, { status: 400 });
  }
  const parsed = quoteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Checkout details are invalid" }, { status: 400 });
  }

  try {
    const [cart, adjustments] = await Promise.all([
      readCartState(),
      readCheckoutAdjustments(),
    ]);
    const quote = await buildCheckoutQuote(
      prisma,
      cart,
      adjustments,
      userId,
      parsed.data.paymentMethod,
    );
    return NextResponse.json(
      {
        items: quote.items.map(serializePricedLine),
        subtotalPaise: quote.subtotalPaise,
        shippingPaise: quote.shippingPaise,
        couponDiscountPaise: quote.couponDiscountPaise,
        couponCode: quote.couponCode,
        couponError: quote.couponError,
        loyaltyDiscountPaise: quote.loyaltyDiscountPaise,
        loyaltyPoints: quote.loyaltyPoints,
        loyaltyBalance: quote.loyaltyBalance,
        loyaltyError: quote.loyaltyError,
        totalPaise: quote.totalPaise,
        subtotal: fromPaise(quote.subtotalPaise),
        shipping: fromPaise(quote.shippingPaise),
        couponDiscount: fromPaise(quote.couponDiscountPaise),
        loyaltyDiscount: fromPaise(quote.loyaltyDiscountPaise),
        total: fromPaise(quote.totalPaise),
        hasFreeGift: quote.hasFreeGift,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof CartCookieError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Checkout quote could not be calculated");
    return NextResponse.json({ error: "Checkout total could not be calculated" }, { status: 500 });
  }
}
