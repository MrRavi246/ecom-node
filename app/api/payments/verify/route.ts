import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { requireSameOrigin } from "@/lib/auth/origin";
import { loadEnv } from "@/lib/env";
import { readJsonBody } from "@/lib/http-json";
import { consumeRateLimit } from "@/lib/rate-limit";
import { prisma } from "@/lib/prisma";
import { CartCookieError, clearCartState } from "@/services/checkout/cart-state";
import { CheckoutError, finalizeCapturedPayment } from "@/services/checkout/order-service";
import { createRazorpayPaymentProvider } from "@/services/payments/RazorpayPaymentProvider";

const callbackSchema = z.object({
  razorpay_order_id: z.string().min(1).max(100),
  razorpay_payment_id: z.string().min(1).max(100),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/i),
}).strict();

export async function POST(request: Request): Promise<Response> {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const session = await auth();
  if (session?.user?.accountType !== "customer" || !session.user.id) {
    return NextResponse.json({ error: "Sign in to verify this payment" }, { status: 401 });
  }
  const userId = Number(session.user.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: "Customer session is invalid" }, { status: 401 });
  }

  const limit = await consumeRateLimit("checkout", `checkout:${userId}`, request);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many payment verification attempts" }, { status: 429 });
  }
  const body = await readJsonBody(request);
  if (!body.ok) {
    return NextResponse.json({ error: "Invalid payment response" }, { status: 400 });
  }
  const parsed = callbackSchema.safeParse(body.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payment response is invalid" }, { status: 400 });
  }

  const env = loadEnv();
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET || !env.RAZORPAY_WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Payment verification is unavailable" }, { status: 503 });
  }
  const provider = createRazorpayPaymentProvider();
  if (!provider.verifyCallback(parsed.data, parsed.data.razorpay_signature)) {
    return NextResponse.json({ error: "Payment signature is invalid" }, { status: 400 });
  }

  const order = await prisma.orders.findFirst({
    where: {
      user_id: userId,
      razorpay_order_id: parsed.data.razorpay_order_id,
    },
    select: { id: true },
  });
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  try {
    const payment = await provider.fetchPayment(parsed.data.razorpay_payment_id);
    if (!payment.captured) {
      return NextResponse.json(
        { error: "Payment has not been captured yet" },
        { status: 409 },
      );
    }
    const result = await finalizeCapturedPayment({
      providerOrderId: parsed.data.razorpay_order_id,
      payment,
      callbackSignature: parsed.data.razorpay_signature,
    });
    await clearCartState();
    return NextResponse.json(
      {
        status: "paid",
        orderNumber: result.orderNumber,
        redirectTo: `/order-success?order=${encodeURIComponent(result.orderNumber)}`,
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    if (error instanceof CartCookieError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error("Razorpay payment could not be verified", { orderId: order.id });
    return NextResponse.json({ error: "Payment could not be verified" }, { status: 502 });
  }
}
