import type { PricedCartLine } from "./pricing";
import { toPaise } from "./money";

export type CouponSnapshot = {
  id: number;
  code: string;
  discountType: "percentage" | "fixed";
  discountValue: string;
  maxDiscountAmount: string | null;
  minOrderAmount: string;
  startDate: Date | null;
  expiryDate: Date | null;
  totalUsageLimit: number | null;
  customerUsageLimit: number | null;
  firstOrderOnly: boolean;
  customerRestrictionType: "all" | "specific" | null;
  productRestrictionType: "all" | "specific" | null;
  status: "active" | "disabled" | null;
  includedProductIds: number[];
  includedCategories: string[];
  excludedProductIds: number[];
  excludedCategories: string[];
  allowedCustomerIds: number[];
};

export type CouponEvaluationInput = {
  coupon: CouponSnapshot | null;
  userId: number;
  lines: PricedCartLine[];
  totalUses: number;
  customerUses: number;
  priorOrders: number;
  now?: Date;
};

export type CouponEvaluation =
  | { valid: true; coupon: CouponSnapshot; discountPaise: number; eligibleSubtotalPaise: number }
  | { valid: false; message: string };

export function evaluateCoupon(input: CouponEvaluationInput): CouponEvaluation {
  const { coupon } = input;
  if (!coupon) return { valid: false, message: "Invalid coupon code." };
  if (coupon.status === "disabled") {
    return { valid: false, message: "This coupon is currently disabled." };
  }

  const now = input.now ?? new Date();
  if (coupon.startDate && now < coupon.startDate) {
    return { valid: false, message: "This coupon is not active yet." };
  }
  if (coupon.expiryDate && now > coupon.expiryDate) {
    return { valid: false, message: "This coupon has expired." };
  }
  if (coupon.totalUsageLimit && input.totalUses >= coupon.totalUsageLimit) {
    return { valid: false, message: "This coupon has reached its total usage limit." };
  }
  if (
    coupon.customerUsageLimit &&
    input.customerUses >= coupon.customerUsageLimit
  ) {
    return { valid: false, message: "This coupon has already been used on your account." };
  }
  if (coupon.firstOrderOnly && input.priorOrders > 0) {
    return { valid: false, message: "This coupon is valid for your first order only." };
  }
  if (
    coupon.customerRestrictionType === "specific" &&
    !coupon.allowedCustomerIds.includes(input.userId)
  ) {
    return { valid: false, message: "This coupon is not valid for your account." };
  }

  const includedProducts = new Set(coupon.includedProductIds);
  const includedCategories = new Set(
    coupon.includedCategories.map((category) => category.trim().toLowerCase()),
  );
  const excludedProducts = new Set(coupon.excludedProductIds);
  const excludedCategories = new Set(
    coupon.excludedCategories.map((category) => category.trim().toLowerCase()),
  );
  const eligibleSubtotalPaise = input.lines.reduce((subtotal, line) => {
    const category = line.category.trim().toLowerCase();
    if (
      excludedProducts.has(line.productId) ||
      excludedCategories.has(category)
    ) {
      return subtotal;
    }
    if (
      coupon.productRestrictionType === "specific" &&
      !includedProducts.has(line.productId) &&
      !includedCategories.has(category)
    ) {
      return subtotal;
    }
    return subtotal + line.lineTotalPaise;
  }, 0);

  if (eligibleSubtotalPaise <= 0) {
    return {
      valid: false,
      message: "This coupon is not valid for any items currently in your cart.",
    };
  }

  const minimumPaise = toPaise(coupon.minOrderAmount);
  if (eligibleSubtotalPaise < minimumPaise) {
    return { valid: false, message: "Your cart does not meet this coupon's minimum order value." };
  }

  let discountPaise: number;
  if (coupon.discountType === "percentage") {
    const percentageHundredths = toPaise(coupon.discountValue);
    discountPaise = Math.round((eligibleSubtotalPaise * percentageHundredths) / 10_000);
    const capPaise = coupon.maxDiscountAmount ? toPaise(coupon.maxDiscountAmount) : 0;
    if (capPaise > 0) discountPaise = Math.min(discountPaise, capPaise);
  } else {
    discountPaise = toPaise(coupon.discountValue);
  }

  return {
    valid: true,
    coupon,
    eligibleSubtotalPaise,
    discountPaise: Math.min(eligibleSubtotalPaise, discountPaise),
  };
}
