import { describe, expect, it } from "vitest";
import { evaluateCoupon, type CouponSnapshot } from "./coupons";
import type { PricedCartLine } from "./pricing";

const coupon: CouponSnapshot = {
  id: 1,
  code: "SAVE10",
  discountType: "percentage",
  discountValue: "10.00",
  maxDiscountAmount: "20.00",
  minOrderAmount: "0.00",
  startDate: null,
  expiryDate: null,
  totalUsageLimit: 10,
  customerUsageLimit: 1,
  firstOrderOnly: false,
  customerRestrictionType: "all",
  productRestrictionType: "specific",
  status: "active",
  includedProductIds: [1],
  includedCategories: [],
  excludedProductIds: [],
  excludedCategories: [],
  allowedCustomerIds: [],
};
const line: PricedCartLine = {
  productId: 1,
  variantId: null,
  name: "Product",
  category: "Spices",
  unitSize: "100g",
  imagePath: "/product.webp",
  quantity: 1,
  unitPricePaise: 50000,
  originalUnitPricePaise: 50000,
  discountPercent: 0,
  lineTotalPaise: 50000,
};

describe("coupon evaluation", () => {
  it("applies product restrictions and caps percentage discounts", () => {
    const result = evaluateCoupon({
      coupon,
      userId: 9,
      lines: [line],
      totalUses: 0,
      customerUses: 0,
      priorOrders: 0,
    });
    expect(result).toMatchObject({ valid: true, discountPaise: 2000, eligibleSubtotalPaise: 50000 });
  });

  it("rejects exhausted usage limits and carts without eligible products", () => {
    expect(
      evaluateCoupon({
        coupon: { ...coupon, totalUsageLimit: 1 },
        userId: 9,
        lines: [line],
        totalUses: 1,
        customerUses: 0,
        priorOrders: 0,
      }),
    ).toMatchObject({ valid: false });
    expect(
      evaluateCoupon({
        coupon: { ...coupon, includedProductIds: [2] },
        userId: 9,
        lines: [line],
        totalUses: 0,
        customerUses: 0,
        priorOrders: 0,
      }),
    ).toMatchObject({ valid: false });
  });
});
