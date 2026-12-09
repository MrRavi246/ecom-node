import "server-only";

import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { fromPaise, toPaise } from "./money";
import { pointsForEligibleSpend } from "./loyalty";

type CheckoutDb = typeof prisma | Prisma.TransactionClient;

type OrderLoyaltySnapshot = {
  id: number;
  user_id: number;
  order_number: string;
  subtotal_amount: unknown;
  shipping_amount: unknown;
  coupon_discount_amount: unknown;
};

async function loadSettings(db: CheckoutDb): Promise<Map<string, string | null>> {
  const rows = await db.loyalty_settings.findMany({
    select: { setting_key: true, setting_value: true },
  });
  return new Map(rows.map((row) => [row.setting_key, row.setting_value]));
}

async function loadTiers(db: CheckoutDb) {
  const tiers = await db.loyalty_tiers.findMany({
    where: { status: "active" },
    orderBy: [{ level: "asc" }, { sort_order: "asc" }, { id: "asc" }],
    select: { id: true, level: true, minimum_spend: true, points_per_100: true },
  });
  return tiers.length > 0
    ? tiers
    : [
        { id: 0, level: 1, minimum_spend: "0.00", points_per_100: "3.00" },
        { id: 0, level: 2, minimum_spend: "2500.00", points_per_100: "5.00" },
        { id: 0, level: 3, minimum_spend: "5000.00", points_per_100: null },
      ];
}

async function resolveCustomerBalance(
  db: CheckoutDb,
  userId: number,
  excludeOrderId?: number,
) {
  const customer = await db.customer_loyalty.findUnique({
    where: { customer_id: userId },
  });
  if (customer) return customer;

  const [settings, tiers, stats] = await Promise.all([
    loadSettings(db),
    loadTiers(db),
    db.orders.aggregate({
      where: {
        user_id: userId,
        payment_status: "Paid",
        status: { not: "Cancelled" },
        ...(excludeOrderId ? { id: { not: excludeOrderId } } : {}),
      },
      _sum: { total_amount: true },
    }),
  ]);
  const qualifyingSpend = stats._sum.total_amount
    ? toPaise(stats._sum.total_amount)
    : 0;
  let tierId: number | null = null;
  let rate = 0;
  for (const tier of tiers) {
    if (toPaise(tier.minimum_spend) <= qualifyingSpend) {
      tierId = tier.id > 0 ? tier.id : null;
      rate = tier.points_per_100 === null ? 0 : Number(tier.points_per_100);
    }
  }
  if (rate === 0 && qualifyingSpend >= 500_000) {
    rate = Number(settings.get("elite_points_per_100") ?? 0);
  }
  const pointsBalance = pointsForEligibleSpend(qualifyingSpend, rate);

  return db.customer_loyalty.create({
    data: {
      customer_id: userId,
      tier_id: tierId,
      points_balance: pointsBalance,
      lifetime_points_earned: pointsBalance,
      lifetime_points_redeemed: 0,
      qualifying_spend: fromPaise(qualifyingSpend),
    },
  });
}

export async function redeemLoyaltyForOrder(
  db: CheckoutDb,
  userId: number,
  orderId: number,
  orderNumber: string,
  requestedPoints: number,
): Promise<void> {
  if (requestedPoints <= 0) return;
  await db.$queryRaw`SELECT customer_id FROM customer_loyalty WHERE customer_id = ${userId} FOR UPDATE`;
  const customer = await resolveCustomerBalance(db, userId);
  if (customer.points_balance < requestedPoints) {
    throw new Error("Your Pure Points balance changed. Refresh checkout and try again.");
  }

  const nextBalance = customer.points_balance - requestedPoints;
  await db.customer_loyalty.update({
    where: { customer_id: userId },
    data: {
      points_balance: nextBalance,
      lifetime_points_redeemed: { increment: requestedPoints },
    },
  });
  await db.loyalty_transactions.create({
    data: {
      customer_id: userId,
      order_id: orderId,
      type: "REDEEM",
      points: -requestedPoints,
      balance_before: customer.points_balance,
      balance_after: nextBalance,
      qualifying_spend_before: customer.qualifying_spend,
      qualifying_spend_after: customer.qualifying_spend,
      description: `Redeemed Pure Points on order ${orderNumber}`,
      reference: `redeem:${orderId}`,
    },
  });
}

export async function awardLoyaltyForPaidOrder(
  db: CheckoutDb,
  order: OrderLoyaltySnapshot,
): Promise<void> {
  const existing = await db.loyalty_transactions.findFirst({
    where: { order_id: order.id, type: "EARN" },
    select: { id: true },
  });
  if (existing) return;

  await db.$queryRaw`SELECT customer_id FROM customer_loyalty WHERE customer_id = ${order.user_id} FOR UPDATE`;
  const customer = await resolveCustomerBalance(db, order.user_id, order.id);
  const [settings, tiers] = await Promise.all([loadSettings(db), loadTiers(db)]);
  const settingsObject = Object.fromEntries(settings);
  const enabled = settings.get("program_enabled");
  if (enabled !== null && enabled !== undefined && enabled !== "1") {
    await db.loyalty_transactions.create({
      data: {
        customer_id: order.user_id,
        order_id: order.id,
        type: "EARN",
        points: 0,
        balance_before: customer.points_balance,
        balance_after: customer.points_balance,
        qualifying_spend_before: customer.qualifying_spend,
        qualifying_spend_after: customer.qualifying_spend,
        description: `Loyalty earning skipped for order ${order.order_number}`,
        reference: `earn:${order.id}`,
      },
    });
    return;
  }

  let currentRate = 0;
  const qualifyingBeforePaise = toPaise(customer.qualifying_spend);
  for (const tier of tiers) {
    if (toPaise(tier.minimum_spend) <= qualifyingBeforePaise) {
      currentRate = tier.points_per_100 === null ? 0 : Number(tier.points_per_100);
      if (tier.level === 3 && settings.get("elite_points_per_100")) {
        currentRate = Number(settings.get("elite_points_per_100"));
      }
    }
  }

  const subtotalPaise = toPaise(String(order.subtotal_amount ?? "0"));
  const shippingPaise = toPaise(String(order.shipping_amount ?? "0"));
  const couponDiscountPaise = toPaise(String(order.coupon_discount_amount ?? "0"));
  let eligibleSpendPaise = Math.max(0, subtotalPaise - couponDiscountPaise);
  if (settingsObject.allow_for_shipping === "0") {
    eligibleSpendPaise = Math.max(0, eligibleSpendPaise - shippingPaise);
  }

  const points = pointsForEligibleSpend(eligibleSpendPaise, currentRate);
  const qualifyingAfterPaise = qualifyingBeforePaise + eligibleSpendPaise;
  const balanceAfter = customer.points_balance + points;
  const nextTier = [...tiers]
    .reverse()
    .find((tier) => toPaise(tier.minimum_spend) <= qualifyingAfterPaise);

  await db.customer_loyalty.update({
    where: { customer_id: order.user_id },
    data: {
      points_balance: balanceAfter,
      lifetime_points_earned: { increment: points },
      qualifying_spend: fromPaise(qualifyingAfterPaise),
      tier_id: nextTier?.id && nextTier.id > 0 ? nextTier.id : null,
    },
  });
  await db.loyalty_transactions.create({
    data: {
      customer_id: order.user_id,
      order_id: order.id,
      type: "EARN",
      points,
      balance_before: customer.points_balance,
      balance_after: balanceAfter,
      qualifying_spend_before: customer.qualifying_spend,
      qualifying_spend_after: fromPaise(qualifyingAfterPaise),
      description: `Earned Pure Points from order ${order.order_number}`,
      reference: `earn:${order.id}`,
    },
  });
}

export async function reverseLoyaltyRedemptionForOrder(
  db: CheckoutDb,
  orderId: number,
  userId: number,
  orderNumber: string,
): Promise<void> {
  const redemption = await db.loyalty_transactions.findFirst({
    where: { order_id: orderId, type: "REDEEM" },
    select: { points: true },
  });
  if (!redemption) return;
  const reversed = await db.loyalty_transactions.findFirst({
    where: { order_id: orderId, type: "REVERSAL" },
    select: { id: true },
  });
  if (reversed) return;

  await db.$queryRaw`SELECT customer_id FROM customer_loyalty WHERE customer_id = ${userId} FOR UPDATE`;
  const customer = await resolveCustomerBalance(db, userId);
  const pointsToReturn = Math.abs(redemption.points);
  const nextBalance = customer.points_balance + pointsToReturn;
  await db.customer_loyalty.update({
    where: { customer_id: userId },
    data: {
      points_balance: nextBalance,
      lifetime_points_redeemed: { decrement: pointsToReturn },
    },
  });
  await db.loyalty_transactions.create({
    data: {
      customer_id: userId,
      order_id: orderId,
      type: "REVERSAL",
      points: pointsToReturn,
      balance_before: customer.points_balance,
      balance_after: nextBalance,
      qualifying_spend_before: customer.qualifying_spend,
      qualifying_spend_after: customer.qualifying_spend,
      description: `Returned redeemed Pure Points for order ${orderNumber}`,
      reference: `redeem-reversal:${orderId}`,
    },
  });
}
