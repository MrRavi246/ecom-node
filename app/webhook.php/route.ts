import { NextResponse } from "next/server";
import { z } from "zod";
import { CheckoutError, failPendingPayment, finalizeCapturedPayment } from "@/services/checkout/order-service";
import { createRazorpayPaymentProvider } from "@/services/payments/RazorpayPaymentProvider";

const webhookSchema = z.object({
  event: z.string().min(1).max(100),
  payload: z.object({
    payment: z.object({
      entity: z.object({
        id: z.string().min(1).max(100),
        order_id: z.string().min(1).max(100),
      }),
    }).optional(),
  }).optional(),
});

export async function POST(request: Request): Promise<Response> {
  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > 1_000_000) {
    return NextResponse.json({ error: "Webhook payload is too large" }, { status: 413 });
  }

  const signature = request.headers.get("x-razorpay-signature") ?? "";
  let rawBody: Uint8Array;
  try {
    rawBody = new Uint8Array(await request.arrayBuffer());
  } catch {
    return NextResponse.json({ error: "Webhook payload could not be read" }, { status: 400 });
  }
  if (rawBody.byteLength > 1_000_000) {
    return NextResponse.json({ error: "Webhook payload is too large" }, { status: 413 });
  }

  let provider;
  try {
    provider = createRazorpayPaymentProvider();
  } catch {
    console.error("Razorpay webhook rejected because payment configuration is unavailable");
    return NextResponse.json({ error: "Webhook verification is unavailable" }, { status: 503 });
  }
  if (!signature || !provider.verifyWebhook(rawBody, signature)) {
    return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  let json: unknown;
  try {
    json = JSON.parse(Buffer.from(rawBody).toString("utf8"));
  } catch {
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }
  const parsed = webhookSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid webhook payload" }, { status: 400 });
  }
  if (!["payment.captured", "payment.failed"].includes(parsed.data.event)) {
    return NextResponse.json({ status: "ignored" }, { status: 200 });
  }
  const entity = parsed.data.payload?.payment?.entity;
  if (!entity) {
    return NextResponse.json({ error: "Payment details are missing" }, { status: 400 });
  }

  try {
    const payment = await provider.fetchPayment(entity.id);
    if (payment.providerOrderId !== entity.order_id) {
      return NextResponse.json({ error: "Payment order association is invalid" }, { status: 400 });
    }
    if (payment.captured) {
      await finalizeCapturedPayment({
        providerOrderId: entity.order_id,
        payment,
      });
    } else if (parsed.data.event === "payment.failed") {
      await failPendingPayment({
        providerOrderId: entity.order_id,
        payment,
      });
    } else {
      return NextResponse.json({ status: "pending" }, { status: 202 });
    }
    return NextResponse.json({ status: "accepted" }, { status: 200 });
  } catch (error) {
    if (error instanceof CheckoutError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("Razorpay webhook processing failed");
    return NextResponse.json({ error: "Webhook processing failed" }, { status: 503 });
  }
}
