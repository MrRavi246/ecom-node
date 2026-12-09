import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { evaluateCoupon, type CouponEvaluation, type CouponSnapshot } from "./coupons";
import type {
  CartItemInput,
  CartPricing,
  CatalogProduct,
} from "./pricing";
import { calculateCartPricing } from "./pricing";
import { toPaise } from "./money";
import {
  calculateRedemption,
  loyaltyConfigFromSettings,
  pointsForEligibleSpend,
} from "./loyalty";
import type { CheckoutAdjustments } from "./cart-state";

type CheckoutDb = typeof prisma | Prisma.TransactionClient;

export type PaymentMethod = "COD" | "ONLINE";

export type CheckoutQuote = {
  items: CartPricing["items"];
  subtotalPaise: number;
  shippingPaise: number;
  couponDiscountPaise: number;
  loyaltyDiscountPaise: number;
  totalPaise: number;
  couponId: number | null;
  couponCode: string | null;
  couponDiscountType: "percentage" | "fixed" | null;
  couponDiscountValue: string | null;
  couponError: string | null;
  eligibleCouponSubtotalPaise: number;
  loyaltyPoints: number;
  loyaltyBalance: number;
  loyaltyError: string | null;
  hasFreeGift: boolean;
};

async function loadCartProducts(
  db: CheckoutDb,
  items: CartItemInput[],
): Promise<CatalogProduct[]> {
  const productIds = [...new Set(items.map((item) => item.productId))];
  if (productIds.length === 0) return [];

  const rows = await db.products.findMany({
    where: { id: { in: productIds } },
    select: {
      id: true,
      name: true,
      category: true,
      price: true,
      image_url: true,
      stock_status: true,
      unit_sizes: true,
      product_variants: {
        select: {
          id: true,
          unit_size: true,
          price: true,
          image_url: true,
        },
      },
    },
  });

  return rows.map((product) => ({
    id: product.id,
    name: product.name,
    category: product.category,
    pricePaise: toPaise(product.price),
    imagePath: product.image_url,
    stockStatus: product.stock_status ?? "In_Stock",
    unitSizes: product.unit_sizes,
    variants: product.product_variants.map((variant) => ({
      id: variant.id,
      unitSize: variant.unit_size,
      pricePaise: toPaise(variant.price),
      imagePath: variant.image_url ?? "",
    })),
  }));
}

async function loadCouponEvaluation(
  db: CheckoutDb,
  code: string,
  userId: number,
  lines: CartPricing["items"],
  now: Date,
): Promise<CouponEvaluation> {
  const coupon = await db.coupons.findFirst({
    where: { code: code.trim().toUpperCase(), deleted_at: null },
    select: {
      id: true,
      code: true,
      discount_type: true,
      discount_value: true,
      max_discount_amount: true,
      min_order_amount: true,
      start_date: true,
      expiry_date: true,
      total_usage_limit: true,
      customer_usage_limit: true,
      first_order_only: true,
      customer_restriction_type: true,
      product_restriction_type: true,
      status: true,
    },
  });
  if (!coupon) {
    return evaluateCoupon({
      coupon: null,
      userId,
      lines,
      totalUses: 0,
      customerUses: 0,
      priorOrders: 0,
      now,
    });
  }

  const [
    totalUses,
    customerUses,
    priorOrders,
    includedProducts,
    includedCategories,
    excludedProducts,
    excludedCategories,
    allowedCustomers,
  ] = await Promise.all([
    db.coupon_usage.count({ where: { coupon_id: coupon.id } }),
    db.coupon_usage.count({ where: { coupon_id: coupon.id, user_id: userId } }),
    db.orders.count({ where: { user_id: userId, status: { not: "Cancelled" } } }),
    db.coupon_products.findMany({
      where: { coupon_id: coupon.id },
      select: { product_id: true },
    }),
    db.coupon_categories.findMany({
      where: { coupon_id: coupon.id },
      select: { category_name: true },
    }),
    db.coupon_excluded_products.findMany({
      where: { coupon_id: coupon.id },
      select: { product_id: true },
    }),
    db.coupon_excluded_categories.findMany({
      where: { coupon_id: coupon.id },
      select: { category_name: true },
    }),
    db.coupon_customers.findMany({
      where: { coupon_id: coupon.id },
      select: { user_id: true },
    }),
  ]);

  const snapshot: CouponSnapshot = {
    id: coupon.id,
    code: coupon.code,
    discountType: coupon.discount_type,
    discountValue: String(coupon.discount_value),
    maxDiscountAmount:
      coupon.max_discount_amount === null ? null : String(coupon.max_discount_amount),
    minOrderAmount: String(coupon.min_order_amount),
    startDate: coupon.start_date,
    expiryDate: coupon.expiry_date,
    totalUsageLimit: coupon.total_usage_limit,
    customerUsageLimit: coupon.customer_usage_limit,
    firstOrderOnly: coupon.first_order_only ?? false,
    customerRestrictionType: coupon.customer_restriction_type,
    productRestrictionType: coupon.product_restriction_type,
    status: coupon.status,
    includedProductIds: includedProducts.map((item) => item.product_id),
    includedCategories: includedCategories.map((item) => item.category_name),
    excludedProductIds: excludedProducts.map((item) => item.product_id),
    excludedCategories: excludedCategories.map((item) => item.category_name),
    allowedCustomerIds: allowedCustomers.map((item) => item.user_id),
  };

  return evaluateCoupon({
    coupon: snapshot,
    userId,
    lines,
    totalUses,
    customerUses,
    priorOrders,
    now,
  });
}

async function loadLoyaltyBalance(
  db: CheckoutDb,
  userId: number,
): Promise<{ balance: number; config: ReturnType<typeof loyaltyConfigFromSettings> }> {
  const [settings, row] = await Promise.all([
    db.loyalty_settings.findMany({
      where: {
        setting_key: {
          in: [
            "program_enabled",
            "minimum_redemption_points",
            "maximum_redemption_per_order",
            "minimum_order_amount_for_redeem",
            "redemption_value_per_point",
            "allow_with_coupons",
            "allow_for_shipping",
            "elite_points_per_100",
          ],
        },
      },
      select: { setting_key: true, setting_value: true },
    }),
    db.customer_loyalty.findUnique({
      where: { customer_id: userId },
      select: { points_balance: true },
    }),
  ]);

  const settingsMap = new Map(settings.map((setting) => [setting.setting_key, setting.setting_value]));
  const config = loyaltyConfigFromSettings(settingsMap);
  if (row) return { balance: Math.max(0, row.points_balance), config };

  const [orders, tiers] = await Promise.all([
    db.orders.aggregate({
      where: {
        user_id: userId,
        payment_status: "Paid",
        status: { not: "Cancelled" },
      },
      _count: { _all: true },
      _sum: { total_amount: true },
    }),
    db.loyalty_tiers.findMany({
      where: { status: "active" },
      orderBy: [{ level: "asc" }, { sort_order: "asc" }, { id: "asc" }],
      select: { minimum_spend: true, points_per_100: true },
    }),
  ]);
  if (orders._count._all === 0) return { balance: 0, config };

  const qualifyingSpendPaise = orders._sum.total_amount
    ? toPaise(orders._sum.total_amount)
    : 0;
  let pointsPer100 = 0;
  for (const tier of tiers) {
    if (toPaise(tier.minimum_spend) <= qualifyingSpendPaise) {
      pointsPer100 = tier.points_per_100 === null ? 0 : Number(tier.points_per_100);
    }
  }

  if (tiers.length === 0) {
    pointsPer100 =
      qualifyingSpendPaise >= 500_000
        ? Number(settingsMap.get("elite_points_per_100") ?? 0)
        : qualifyingSpendPaise >= 250_000
          ? 5
          : 3;
  }
  return {
    balance: pointsForEligibleSpend(qualifyingSpendPaise, pointsPer100),
    config,
  };
}

export async function buildCheckoutQuote(
  db: CheckoutDb,
  cartItems: CartItemInput[],
  adjustments: CheckoutAdjustments,
  userId: number,
  method: PaymentMethod,
  now = new Date(),
): Promise<CheckoutQuote> {
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new Error("A signed-in customer is required for checkout");
  }

  const products = await loadCartProducts(db, cartItems);
  const pricing = calculateCartPricing(cartItems, products);
  if (pricing.items.length === 0) {
    throw new Error("Your cart is empty");
  }

  let couponResult: CouponEvaluation | null = null;
  if (adjustments.couponCode) {
    couponResult = await loadCouponEvaluation(
      db,
      adjustments.couponCode,
      userId,
      pricing.items,
      now,
    );
  }
  const couponDiscountPaise =
    couponResult?.valid === true ? couponResult.discountPaise : 0;
  const eligibleCouponSubtotalPaise =
    couponResult?.valid === true ? couponResult.eligibleSubtotalPaise : 0;
  const subtotalPaise = pricing.subtotalPaise;
  const baseShippingPaise =
    subtotalPaise === 0 || subtotalPaise >= 24_900 ? 0 : 5_000;
  const codFeePaise = method === "COD" ? 5_000 : 0;
  const shippingPaise = baseShippingPaise + codFeePaise;
  const grossPaise = Math.max(0, subtotalPaise + shippingPaise - couponDiscountPaise);

  const loyalty = await loadLoyaltyBalance(db, userId);
  const redemption = calculateRedemption({
    requestedPoints: adjustments.loyaltyPoints,
    availablePoints: loyalty.balance,
    orderAmountPaise: subtotalPaise,
    hasCoupon: Boolean(adjustments.couponCode),
    config: loyalty.config,
  });
  const maxLoyaltyDiscountPaise = Math.max(
    0,
    grossPaise - (method === "ONLINE" ? 100 : 0),
  );
  const loyaltyDiscountPaise = redemption.valid
    ? Math.min(redemption.discountPaise, maxLoyaltyDiscountPaise)
    : 0;
  const loyaltyPoints =
    redemption.valid && loyaltyDiscountPaise < redemption.discountPaise
      ? Math.ceil(
          loyaltyDiscountPaise /
            Math.max(1, loyalty.config.redemptionValuePerPointPaise),
        )
      : redemption.valid
        ? redemption.points
        : 0;

  const user = await db.users.findUnique({
    where: { id: userId },
    select: { first_order_offer_eligible: true, first_order_offer_redeemed: true },
  });
  const nonCancelledOrders = await db.orders.count({
    where: { user_id: userId, status: { not: "Cancelled" } },
  });
  const hasFreeGift = Boolean(
    user &&
      user.first_order_offer_eligible !== false &&
      user.first_order_offer_redeemed !== true &&
      nonCancelledOrders === 0,
  );

  return {
    items: pricing.items,
    subtotalPaise,
    shippingPaise,
    couponDiscountPaise,
    loyaltyDiscountPaise,
    totalPaise: Math.max(0, grossPaise - loyaltyDiscountPaise),
    couponId: couponResult?.valid ? couponResult.coupon.id : null,
    couponCode: couponResult?.valid ? couponResult.coupon.code : null,
    couponDiscountType: couponResult?.valid ? couponResult.coupon.discountType : null,
    couponDiscountValue: couponResult?.valid ? couponResult.coupon.discountValue : null,
    couponError: couponResult && !couponResult.valid ? couponResult.message : null,
    eligibleCouponSubtotalPaise,
    loyaltyPoints,
    loyaltyBalance: loyalty.balance,
    loyaltyError: redemption.valid ? null : redemption.message,
    hasFreeGift,
  };
}

export function getCouponEvaluation(
  db: CheckoutDb,
  code: string,
  userId: number,
  lines: CartPricing["items"],
  now?: Date,
): Promise<CouponEvaluation> {
  return loadCouponEvaluation(db, code, userId, lines, now ?? new Date());
}

export function getQuotePricing(
  db: CheckoutDb,
  cartItems: CartItemInput[],
): Promise<CartPricing> {
  return loadCartProducts(db, cartItems).then((products) =>
    calculateCartPricing(cartItems, products),
  );
}

export { loyaltyConfigFromSettings };
