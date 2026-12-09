import { describe, expect, it } from "vitest";
import { isCapturedPaymentForOrder, isPaymentForOrder } from "./payment-validation";

const order = { razorpay_order_id: "order_saved", total_amount: "149.50" };
const payment = {
  providerPaymentId: "pay_captured",
  providerOrderId: "order_saved",
  amountPaise: 14950,
  currency: "INR",
  captured: true,
};

describe("captured payment validation", () => {
  it("accepts only a captured payment matching the stored order, INR currency, and exact paise total", () => {
    expect(isCapturedPaymentForOrder(order, payment)).toBe(true);
    expect(isCapturedPaymentForOrder(order, { ...payment, amountPaise: 14949 })).toBe(false);
    expect(isCapturedPaymentForOrder(order, { ...payment, currency: "USD" })).toBe(false);
    expect(isCapturedPaymentForOrder(order, { ...payment, providerOrderId: "order_other" })).toBe(false);
    expect(isCapturedPaymentForOrder(order, { ...payment, captured: false })).toBe(false);
    expect(isCapturedPaymentForOrder(order, { ...payment, amountPaise: Number.NaN })).toBe(false);
    expect(isPaymentForOrder(order, { ...payment, captured: false }, false)).toBe(true);
    expect(isPaymentForOrder(order, payment, false)).toBe(false);
  });
});
