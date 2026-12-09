import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  verifyRazorpayCallbackSignature,
  verifyRazorpayWebhookSignature,
} from "./razorpay-signatures";

describe("Razorpay signature verification", () => {
  it("verifies callback signatures over provider order and payment identifiers", () => {
    const payload = {
      razorpay_order_id: "order_test",
      razorpay_payment_id: "pay_test",
    };
    const signature = createHmac("sha256", "test-secret")
      .update("order_test|pay_test")
      .digest("hex");
    expect(verifyRazorpayCallbackSignature(payload, signature, "test-secret")).toBe(true);
    expect(verifyRazorpayCallbackSignature(payload, signature, "wrong-secret")).toBe(false);
  });

  it("verifies raw webhook bytes and rejects malformed signatures", () => {
    const body = Buffer.from('{"event":"payment.captured"}');
    const signature = createHmac("sha256", "test-secret").update(body).digest("hex");
    expect(verifyRazorpayWebhookSignature(body, signature, "test-secret")).toBe(true);
    expect(verifyRazorpayWebhookSignature(body, "invalid", "test-secret")).toBe(false);
  });
});
