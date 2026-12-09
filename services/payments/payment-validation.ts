import { toPaise } from "../checkout/money";
import type { ProviderPayment } from "./PaymentProvider";

export function isPaymentForOrder(
  order: { razorpay_order_id: string | null; total_amount: unknown },
  payment: ProviderPayment,
  expectedCaptured?: boolean,
): boolean {
  return (
    Boolean(order.razorpay_order_id) &&
    payment.providerOrderId === order.razorpay_order_id &&
    payment.currency === "INR" &&
    Number.isSafeInteger(payment.amountPaise) &&
    payment.amountPaise === toPaise(String(order.total_amount)) &&
    (expectedCaptured === undefined || payment.captured === expectedCaptured)
  );
}

export function isCapturedPaymentForOrder(
  order: { razorpay_order_id: string | null; total_amount: unknown },
  payment: ProviderPayment,
): boolean {
  return isPaymentForOrder(order, payment, true);
}
