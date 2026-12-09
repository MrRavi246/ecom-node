import { describe, expect, it } from "vitest";
import {
  calculateRedemption,
  pointsForEligibleSpend,
  type LoyaltyConfig,
} from "./loyalty";

const config: LoyaltyConfig = {
  enabled: true,
  minimumRedemptionPoints: 10,
  maximumRedemptionPerOrder: 500,
  minimumOrderAmountPaise: 10000,
  redemptionValuePerPointPaise: 100,
  allowWithCoupons: false,
  allowForShipping: true,
};

describe("loyalty checkout calculations", () => {
  it("enforces coupon compatibility and configured limits", () => {
    expect(
      calculateRedemption({
        requestedPoints: 20,
        availablePoints: 30,
        orderAmountPaise: 20000,
        hasCoupon: true,
        config,
      }),
    ).toMatchObject({ valid: false });
    expect(
      calculateRedemption({
        requestedPoints: 5,
        availablePoints: 30,
        orderAmountPaise: 20000,
        hasCoupon: false,
        config,
      }),
    ).toMatchObject({ valid: false });
  });

  it("caps a redemption at the remaining order amount and awards whole points per ₹100", () => {
    expect(
      calculateRedemption({
        requestedPoints: 50,
        availablePoints: 50,
        orderAmountPaise: 2500,
        hasCoupon: false,
        config: { ...config, minimumOrderAmountPaise: 0 },
      }),
    ).toMatchObject({ valid: true, points: 25, discountPaise: 2500 });
    expect(pointsForEligibleSpend(29_999, 3)).toBe(6);
  });
});
