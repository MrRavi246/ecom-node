import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getLoyaltyTiers } from "@/lib/storefront";

export async function GET() {
  const session = await auth();
  if (session?.user.accountType !== "customer" || !session.user.id) {
    return Response.json(
      { loggedIn: false },
      { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } },
    );
  }

  const customerId = Number(session.user.id);
  if (!Number.isSafeInteger(customerId) || customerId <= 0) {
    return Response.json(
      { loggedIn: false },
      { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } },
    );
  }

  const [customer, orderStats, tiers, settings] = await Promise.all([
    prisma.customer_loyalty.findUnique({
      where: { customer_id: customerId },
      select: {
        tier_id: true,
        points_balance: true,
        qualifying_spend: true,
      },
    }),
    prisma.orders.aggregate({
      where: {
        user_id: customerId,
        payment_status: "Paid",
        status: { not: "Cancelled" },
      },
      _count: { _all: true },
      _sum: { total_amount: true },
    }),
    getLoyaltyTiers(),
    prisma.loyalty_settings.findMany({
      where: {
        setting_key: {
          in: ["program_enabled", "elite_points_per_100"],
        },
      },
      select: { setting_key: true, setting_value: true },
    }),
  ]);
  const settingMap = new Map(
    settings.map((setting) => [setting.setting_key, setting.setting_value]),
  );
  const enabled = settingMap.get("program_enabled") !== "0";
  const completedOrders = orderStats._count._all;
  const orderSpend = Number(orderStats._sum.total_amount ?? 0);
  const qualifyingSpend = Number(customer?.qualifying_spend ?? orderSpend);

  let tierIndex = customer?.tier_id
    ? tiers.findIndex((tier) => tier.id === customer.tier_id)
    : -1;
  if (tierIndex < 0 && completedOrders > 0) {
    tierIndex = tiers.findIndex(
      (tier, index) => {
        const nextTier = tiers[index + 1];
        return (
          qualifyingSpend >= tier.minimumSpend &&
          (!nextTier || qualifyingSpend < nextTier.minimumSpend)
        );
      },
    );
  }

  const tier = tierIndex >= 0 ? tiers[tierIndex] : null;
  const nextTier = tierIndex >= 0 ? (tiers[tierIndex + 1] ?? null) : null;
  const pointsRate = tier?.pointsPer100 ?? Number(settingMap.get("elite_points_per_100") ?? 7);
  const pointsBalance =
    customer?.points_balance ??
    (tier ? Math.floor(qualifyingSpend / 100) * pointsRate : 0);
  const progressPercent = nextTier
    ? Math.min(100, Math.round((qualifyingSpend / nextTier.minimumSpend) * 100))
    : tier
      ? 100
      : 0;
  const gap = nextTier ? Math.max(0, nextTier.minimumSpend - qualifyingSpend) : 0;
  const progressMessage = nextTier
    ? `You need ₹${Math.round(gap).toLocaleString("en-IN")} more to unlock ${nextTier.name.toUpperCase()}`
    : tier
      ? "Congratulations! You have reached the highest membership level."
      : "Make your first purchase to unlock Pure Explorer.";

  return Response.json(
    {
      loggedIn: true,
      enabled,
      tierName: tier?.name ?? "Pure Explorer",
      pointsBalance,
      qualifyingSpend,
      progressPercent,
      progressMessage,
      nextTierName: nextTier?.name ?? null,
    },
    { headers: { "Cache-Control": "private, no-store", Vary: "Cookie" } },
  );
}
