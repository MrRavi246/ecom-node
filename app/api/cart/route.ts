import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { requireSameOrigin } from "@/lib/auth/origin";
import { readJsonBody } from "@/lib/http-json";
import { prisma } from "@/lib/prisma";
import {
  CartCookieError,
  clearCartState,
  readCartState,
  readCheckoutAdjustments,
  writeCartState,
} from "@/services/checkout/cart-state";
import {
  buildCheckoutQuote,
  getQuotePricing,
  type CheckoutQuote,
} from "@/services/checkout/checkout-data";
import { fromPaise } from "@/services/checkout/money";
import {
  CartPricingError,
  serializePricedLine,
  type CartItemInput,
  type CartPricing,
} from "@/services/checkout/pricing";

const mutationSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("add"),
    productId: z.number().int().positive(),
    variantId: z.number().int().positive().nullable(),
    quantity: z.number().int().min(1).max(99),
  }).strict(),
  z.object({
    action: z.literal("update"),
    productId: z.number().int().positive(),
    variantId: z.number().int().positive().nullable(),
    quantity: z.number().int().min(1).max(99),
  }).strict(),
  z.object({
    action: z.literal("remove"),
    productId: z.number().int().positive(),
    variantId: z.number().int().positive().nullable(),
  }).strict(),
  z.object({ action: z.literal("clear") }).strict(),
]);

function sameItem(
  left: Pick<CartItemInput, "productId" | "variantId">,
  right: Pick<CartItemInput, "productId" | "variantId">,
): boolean {
  return left.productId === right.productId && left.variantId === right.variantId;
}

function isCheckoutQuote(value: CheckoutQuote | CartPricing): value is CheckoutQuote {
  return "totalPaise" in value;
}

async function cartResponse(cart: CartItemInput[]): Promise<NextResponse> {
  const session = await auth();
  const userId =
    session?.user?.accountType === "customer" && session.user.id
      ? Number(session.user.id)
      : null;
  const adjustments = await readCheckoutAdjustments();
  let summary: CheckoutQuote | CartPricing;
  if (cart.length > 0 && userId && Number.isSafeInteger(userId) && userId > 0) {
    try {
      summary = await buildCheckoutQuote(prisma, cart, adjustments, userId, "ONLINE");
    } catch (quoteError) {
      if (!(quoteError instanceof Error) || quoteError.message !== "Your cart is empty") {
        throw quoteError;
      }
      summary = await getQuotePricing(prisma, []);
    }
  } else {
    summary = await getQuotePricing(prisma, cart);
  }
  const checkoutQuote = isCheckoutQuote(summary) ? summary : null;
  const items = summary.items;
  const subtotalPaise = summary.subtotalPaise;
  const shippingPaise =
    checkoutQuote
      ? checkoutQuote.shippingPaise
      : subtotalPaise === 0 || subtotalPaise >= 24_900
        ? 0
        : 5_000;
  return NextResponse.json(
    {
      items: items.map(serializePricedLine),
      subtotalPaise,
      subtotal: fromPaise(subtotalPaise),
      shippingPaise,
      shipping: fromPaise(shippingPaise),
      quantity: items.reduce((total, item) => total + item.quantity, 0),
      couponDiscountPaise: checkoutQuote?.couponDiscountPaise ?? 0,
      couponCode: checkoutQuote?.couponCode ?? null,
      couponError: checkoutQuote?.couponError ?? null,
      loyaltyDiscountPaise: checkoutQuote?.loyaltyDiscountPaise ?? 0,
      loyaltyPoints: checkoutQuote?.loyaltyPoints ?? 0,
      loyaltyBalance: checkoutQuote?.loyaltyBalance ?? 0,
      loyaltyError: checkoutQuote?.loyaltyError ?? null,
      totalPaise: checkoutQuote?.totalPaise ?? subtotalPaise + shippingPaise,
      adjustments,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

export async function GET(): Promise<Response> {
  try {
    const cart = await readCartState();
    return await cartResponse(cart);
  } catch (error) {
    if (error instanceof CartCookieError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Cart could not be calculated");
    return NextResponse.json({ error: "Cart could not be loaded" }, { status: 500 });
  }
}

export async function POST(request: Request): Promise<Response> {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const body = await readJsonBody(request);
  if (!body.ok) {
    return NextResponse.json({ error: "Invalid JSON request" }, { status: 400 });
  }
  const parsed = mutationSchema.safeParse(body.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Cart details are invalid" }, { status: 400 });
  }

  try {
    const current = parsed.data.action === "clear" ? [] : await readCartState();
    let updated: CartItemInput[];
    switch (parsed.data.action) {
      case "clear":
        updated = [];
        break;
      case "add": {
        const action = parsed.data;
        const existing = current.find((item) => sameItem(item, action));
        if (existing) {
          const quantity = existing.quantity + action.quantity;
          if (quantity > 99) {
            return NextResponse.json({ error: "Maximum quantity per item is 99" }, { status: 400 });
          }
          updated = current.map((item) =>
            sameItem(item, action) ? { ...item, quantity } : item,
          );
        } else {
          updated = [...current, {
            productId: action.productId,
            variantId: action.variantId,
            quantity: action.quantity,
          }];
        }
        break;
      }
      case "update": {
        const action = parsed.data;
        updated = current.map((item) =>
          sameItem(item, action)
            ? { ...item, quantity: action.quantity }
            : item,
        );
        if (!updated.some((item) => sameItem(item, action))) {
          return NextResponse.json({ error: "Cart item not found" }, { status: 404 });
        }
        break;
      }
      case "remove": {
        const action = parsed.data;
        updated = current.filter((item) => !sameItem(item, action));
        break;
      }
    }

    await getQuotePricing(prisma, updated);
    if (parsed.data.action === "clear") {
      await clearCartState();
    } else {
      await writeCartState(updated);
    }
    return await cartResponse(updated);
  } catch (error) {
    if (error instanceof CartCookieError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof CartPricingError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Cart could not be updated");
    return NextResponse.json({ error: "Cart could not be updated" }, { status: 500 });
  }
}
