import { fromPaise, toPaise } from "./money";

export type LoyaltyConfig = {
  enabled: boolean;
  minimumRedemptionPoints: number;
  maximumRedemptionPerOrder: number;
  minimumOrderAmountPaise: number;
  redemptionValuePerPointPaise: number;
  allowWithCoupons: boolean;
  allowForShipping: boolean;
};

export type RedemptionResult =
  | { valid: true; points: number; discountPaise: number }
  | { valid: false; message: string };

export function calculateRedemption(input: {
  requestedPoints: number;
  availablePoints: number;
  orderAmountPaise: number;
  hasCoupon: boolean;
  config: LoyaltyConfig;
}): RedemptionResult {
  const points = Math.min(input.requestedPoints, input.availablePoints);
  if (points <= 0) return { valid: true, points: 0, discountPaise: 0 };
  if (!input.config.enabled) {
    return { valid: false, message: "Pure Era Circle loyalty is currently disabled." };
  }
  if (
    input.config.minimumRedemptionPoints > 0 &&
    points < input.config.minimumRedemptionPoints
  ) {
    return {
      valid: false,
      message: `Minimum ${input.config.minimumRedemptionPoints} Pure Points required to redeem.`,
    };
  }
  if (
    input.config.maximumRedemptionPerOrder > 0 &&
    points > input.config.maximumRedemptionPerOrder
  ) {
    return {
      valid: false,
      message: `Maximum ${input.config.maximumRedemptionPerOrder} Pure Points allowed per order.`,
    };
  }
  if (
    input.config.minimumOrderAmountPaise > 0 &&
    input.orderAmountPaise < input.config.minimumOrderAmountPaise
  ) {
    return {
      valid: false,
      message: `Minimum order total of ₹${fromPaise(input.config.minimumOrderAmountPaise)} required to redeem Pure Points.`,
    };
  }
  if (input.hasCoupon && !input.config.allowWithCoupons) {
    return {
      valid: false,
      message: "Pure Points redemption cannot be combined with coupon codes.",
    };
  }
  if (input.config.redemptionValuePerPointPaise <= 0) {
    return { valid: false, message: "Pure Points redemption is not configured correctly." };
  }

  const requestedDiscount = points * input.config.redemptionValuePerPointPaise;
  const discountPaise = Math.min(input.orderAmountPaise, requestedDiscount);
  const adjustedPoints =
    discountPaise < requestedDiscount
      ? Math.ceil(discountPaise / Math.max(1, input.config.redemptionValuePerPointPaise))
      : points;
  return { valid: true, points: adjustedPoints, discountPaise };
}

export function loyaltyConfigFromSettings(
  values: Map<string, string | null>,
): LoyaltyConfig {
  const integer = (key: string, fallback: number) => {
    const raw = values.get(key);
    if (raw === undefined) return fallback;
    const value = Number(raw);
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new Error(`Loyalty setting ${key} is invalid`);
    }
    return value;
  };
  const decimalPaise = (key: string, fallback: number) => {
    const raw = values.get(key);
    if (raw === undefined) return fallback;
    if (raw === null) return fallback;
    if (raw === "") return 0;
    try {
      return Math.max(0, toPaise(raw));
    } catch (error) {
      throw new Error(`Loyalty setting ${key} is invalid`, { cause: error });
    }
  };
  const enabledValue = values.get("program_enabled");
  if (enabledValue !== undefined && enabledValue !== null && !["0", "1"].includes(enabledValue)) {
    throw new Error("Loyalty setting program_enabled is invalid");
  }
  return {
    enabled: enabledValue === null || enabledValue === undefined || enabledValue === "1",
    minimumRedemptionPoints: integer("minimum_redemption_points", 0),
    maximumRedemptionPerOrder: integer("maximum_redemption_per_order", 0),
    minimumOrderAmountPaise: decimalPaise("minimum_order_amount_for_redeem", 0),
    redemptionValuePerPointPaise: decimalPaise("redemption_value_per_point", 100),
    allowWithCoupons: values.get("allow_with_coupons") !== "0",
    allowForShipping: values.get("allow_for_shipping") !== "0",
  };
}

export function pointsForEligibleSpend(eligibleSpendPaise: number, pointsPer100: number): number {
  if (eligibleSpendPaise <= 0 || pointsPer100 <= 0) return 0;
  return Math.floor(eligibleSpendPaise / 10_000) * Math.round(pointsPer100);
}
