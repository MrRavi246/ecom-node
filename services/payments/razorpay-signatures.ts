import { createHmac, timingSafeEqual } from "node:crypto";

function constantTimeHexMatch(expected: string, received: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(received)) return false;
  const expectedBytes = Buffer.from(expected, "hex");
  const receivedBytes = Buffer.from(received, "hex");
  return (
    expectedBytes.length === receivedBytes.length &&
    timingSafeEqual(expectedBytes, receivedBytes)
  );
}

export function verifyRazorpayCallbackSignature(
  payload: unknown,
  signature: string,
  secret: string,
): boolean {
  if (!payload || typeof payload !== "object") return false;
  const record = payload as Record<string, unknown>;
  const orderId = record.razorpay_order_id;
  const paymentId = record.razorpay_payment_id;
  if (
    typeof orderId !== "string" ||
    !orderId ||
    typeof paymentId !== "string" ||
    !paymentId ||
    !secret
  ) {
    return false;
  }
  const expected = createHmac("sha256", secret)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  return constantTimeHexMatch(expected, signature);
}

export function verifyRazorpayWebhookSignature(
  rawBody: Uint8Array,
  signature: string,
  secret: string,
): boolean {
  if (!secret) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  return constantTimeHexMatch(expected, signature);
}
