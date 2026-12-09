import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { requireSameOrigin } from "@/lib/auth/origin";
import { loadEnv } from "@/lib/env";
import { readJsonBody } from "@/lib/http-json";
import { consumeRateLimit } from "@/lib/rate-limit";
import {
  CartCookieError,
  readCartState,
  readCheckoutAdjustments,
  clearCartState,
} from "@/services/checkout/cart-state";
import { CheckoutError, createCheckoutOrder } from "@/services/checkout/order-service";

const checkoutSchema = z.object({
  shipping: z.object({
    fullName: z.string().trim().min(2).max(150),
    addressLine1: z.string().trim().min(3).max(255),
    addressLine2: z.string().trim().max(255).default(""),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    pincode: z.string().trim().min(4).max(20).regex(/^[A-Za-z0-9 -]+$/),
    phone: z.string().trim().min(7).max(20).regex(/^[0-9+().\-\s]+$/),
  }).strict(),
  paymentMethod: z.enum(["COD", "ONLINE"]),
  idempotencyKey: z.string().uuid(),
  saveAddress: z.boolean().default(false),
}).strict();

export async function POST(request: Request): Promise<Response> {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const session = await auth();
  if (session?.user?.accountType !== "customer" || !session.user.id) {
    return NextResponse.json({ error: "Sign in before placing your order" }, { status: 401 });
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
  const parsed = checkoutSchema.safeParse(body.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Checkout details are invalid" }, { status: 400 });
  }

  try {
    const [cartItems, adjustments] = await Promise.all([
      readCartState(),
      readCheckoutAdjustments(),
    ]);
    if (parsed.data.paymentMethod === "ONLINE") {
      const env = loadEnv();
      if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET || !env.RAZORPAY_WEBHOOK_SECRET) {
        return NextResponse.json(
          { error: "Online payment is not configured in this environment" },
          { status: 503 },
        );
      }
    }

    const result = await createCheckoutOrder({
      userId,
      cartItems,
      adjustments,
      shipping: parsed.data.shipping,
      paymentMethod: parsed.data.paymentMethod,
      idempotencyKey: parsed.data.idempotencyKey,
      saveAddress: parsed.data.saveAddress,
    });

    if (result.kind === "cod") {
      await clearCartState();
      return NextResponse.json(
        {
          status: "placed",
          orderNumber: result.orderNumber,
          redirectTo: `/order-success?order=${encodeURIComponent(result.orderNumber)}`,
        },
        { status: 201, headers: { "Cache-Control": "private, no-store" } },
      );
    }

    if (result.alreadyPaid) await clearCartState();
    return NextResponse.json(
      {
        status: result.alreadyPaid ? "paid" : "payment_required",
        orderNumber: result.orderNumber,
        providerOrderId: result.providerOrderId,
        amountPaise: result.amountPaise,
        currency: result.currency,
        publicKeyId: result.publicKeyId,
        redirectTo: result.alreadyPaid
          ? `/order-success?order=${encodeURIComponent(result.orderNumber)}`
          : null,
      },
      { status: result.alreadyPaid ? 200 : 201, headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof CartCookieError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof CheckoutError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Checkout could not be completed");
    return NextResponse.json({ error: "Checkout could not be completed" }, { status: 500 });
  }
}
