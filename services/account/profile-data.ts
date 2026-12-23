import "server-only";

import { getLoyaltyTiers } from "@/lib/storefront";
import { matchProductByHint } from "@/lib/product-matching";
import { prisma } from "@/lib/prisma";

const ORDER_PAGE_SIZE = 10;
const WISHLIST_PAGE_SIZE = 12;

export async function getCustomerProfileData(
  userId: number,
  orderPage = 1,
  wishlistPage = 1,
) {
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new Error("Customer account is invalid");
  }

  const [user, orders, orderCount, orderTotals, activeOrderCount, addresses, wishlist,
    wishlistCount, loyalty, paidOrderStats, tiers, settings, transactions,
    earnedStats, redeemedStats] = await Promise.all([
    prisma.users.findUnique({
      where: { id: userId },
      select: {
        first_name: true,
        last_name: true,
        email: true,
        phone: true,
        vip_tier: true,
        is_admin: true,
        created_at: true,
        auth_provider: true,
      },
    }),
    prisma.orders.findMany({
      where: { user_id: userId },
      orderBy: { id: "desc" },
      take: ORDER_PAGE_SIZE,
      skip: (orderPage - 1) * ORDER_PAGE_SIZE,
      select: {
        id: true,
        order_number: true,
        total_amount: true,
        subtotal_amount: true,
        shipping_amount: true,
        coupon_code: true,
        coupon_discount_amount: true,
        status: true,
        payment_method: true,
        payment_status: true,
        has_free_jar: true,
        awb_number: true,
        created_at: true,
        order_items: {
          select: {
            product_name: true,
            quantity: true,
            price: true,
            unit_size: true,
            image_path: true,
          },
        },
        lorrigo_shipments: {
          orderBy: { created_at: "desc" },
          take: 1,
          select: {
            awb_number: true,
            courier_name: true,
            tracking_url: true,
            shipment_status: true,
          },
        },
      },
    }),
    prisma.orders.count({ where: { user_id: userId } }),
    prisma.orders.aggregate({
      where: { user_id: userId },
      _sum: { total_amount: true },
    }),
    prisma.orders.count({
      where: {
        user_id: userId,
        status: { in: ["Placed", "Packed", "In_Transit", "Out_for_Delivery"] },
      },
    }),
    prisma.user_addresses.findMany({
      where: { user_id: userId },
      orderBy: [{ is_default: "desc" }, { id: "desc" }],
      select: {
        id: true,
        address_title: true,
        full_name: true,
        address_line1: true,
        address_line2: true,
        city: true,
        state: true,
        pincode: true,
        phone: true,
        is_default: true,
      },
    }),
    prisma.wishlist.findMany({
      where: { user_id: userId },
      orderBy: { id: "desc" },
      take: WISHLIST_PAGE_SIZE,
      skip: (wishlistPage - 1) * WISHLIST_PAGE_SIZE,
      select: {
        id: true,
        product_id: true,
        product_name: true,
        price: true,
        image_path: true,
        created_at: true,
      },
    }),
    prisma.wishlist.count({ where: { user_id: userId } }),
    prisma.customer_loyalty.findUnique({
      where: { customer_id: userId },
      select: {
        tier_id: true,
        points_balance: true,
        lifetime_points_earned: true,
        lifetime_points_redeemed: true,
        qualifying_spend: true,
      },
    }),
    prisma.orders.aggregate({
      where: {
        user_id: userId,
        payment_status: "Paid",
        status: { not: "Cancelled" },
      },
      _count: { _all: true },
      _sum: { total_amount: true },
    }),
    getLoyaltyTiers(),
    prisma.loyalty_settings.findMany({
      where: {
        setting_key: { in: ["program_enabled", "elite_points_per_100"] },
      },
      select: { setting_key: true, setting_value: true },
    }),
    prisma.loyalty_transactions.findMany({
      where: { customer_id: userId },
      orderBy: [{ created_at: "desc" }, { id: "desc" }],
      take: 20,
      select: {
        id: true,
        type: true,
        points: true,
        balance_after: true,
        description: true,
        created_at: true,
      },
    }),
    prisma.loyalty_transactions.aggregate({
      where: { customer_id: userId, type: "EARN" },
      _sum: { points: true },
    }),
    prisma.loyalty_transactions.aggregate({
      where: { customer_id: userId, type: "REDEEM" },
      _sum: { points: true },
    }),
  ]);

  if (!user) throw new Error("Customer account was not found");

  const shouldLoadProducts = wishlist.length > 0 || orders.length > 0;
  const products = shouldLoadProducts
    ? await prisma.products.findMany({
        select: { id: true, name: true, price: true, image_url: true },
      })
    : [];
  const productsById = new Map(products.map((product) => [product.id, product]));
  const matchableProducts = products.map((product) => ({
    id: product.id,
    name: product.name,
    image: product.image_url,
  }));

  const settingsByKey = new Map(
    settings.map((setting) => [setting.setting_key, setting.setting_value]),
  );
  const qualifyingSpend = Number(
    loyalty?.qualifying_spend ?? paidOrderStats._sum.total_amount ?? 0,
  );
  let tierIndex = loyalty?.tier_id
    ? tiers.findIndex((tier) => tier.id === loyalty.tier_id)
    : -1;
  if (tierIndex < 0 && paidOrderStats._count._all > 0) {
    tierIndex = tiers.findIndex((tier, index) => {
      const next = tiers[index + 1];
      return (
        qualifyingSpend >= tier.minimumSpend &&
        (!next || qualifyingSpend < next.minimumSpend)
      );
    });
  }
  const tier = tierIndex >= 0 ? tiers[tierIndex] : null;
  const nextTier = tierIndex >= 0 ? tiers[tierIndex + 1] ?? null : tiers[0] ?? null;
  const pointsRate = tier?.pointsPer100 ??
    Number(settingsByKey.get("elite_points_per_100") ?? tiers[0]?.pointsPer100 ?? 3);
  const pointsBalance = loyalty?.points_balance ??
    (tier ? Math.floor(qualifyingSpend / 100) * pointsRate : 0);
  const progressPercent = nextTier
    ? nextTier.minimumSpend <= 0
      ? 0
      : Math.min(100, Math.round((qualifyingSpend / nextTier.minimumSpend) * 100))
    : tier ? 100 : 0;
  const progressGap = nextTier ? Math.max(0, nextTier.minimumSpend - qualifyingSpend) : 0;
  const serializableTiers = tiers.map((item) => ({
    id: item.id,
    name: item.name,
    level: item.level,
    minimumSpend: item.minimumSpend,
    pointsPer100: item.pointsPer100,
    description: item.description,
  }));

  return {
    user: {
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      phone: user.phone,
      is_admin: Boolean(user.is_admin),
      auth_provider: user.auth_provider,
      created_at: user.created_at?.toISOString() ?? null,
    },
    orders: orders.map((order) => ({
      ...order,
      total_amount: Number(order.total_amount),
      subtotal_amount: Number(order.subtotal_amount ?? 0),
      shipping_amount: Number(order.shipping_amount ?? 0),
      coupon_discount_amount: Number(order.coupon_discount_amount ?? 0),
      created_at: order.created_at?.toISOString() ?? null,
      order_items: order.order_items.map((item) => ({
        ...item,
        price: Number(item.price),
        productId:
          matchProductByHint(matchableProducts, item.product_name, item.image_path)?.id ?? null,
      })),
      shipment: order.lorrigo_shipments[0] ?? null,
    })),
    orderCount,
    orderPage,
    orderPageCount: Math.max(1, Math.ceil(orderCount / ORDER_PAGE_SIZE)),
    totalSpent: Number(orderTotals._sum.total_amount ?? 0),
    activeOrderCount,
    addresses,
    wishlist: wishlist.map((item) => {
      const product = item.product_id === null ? null : productsById.get(item.product_id) ?? null;
      return {
        id: item.id,
        productId: item.product_id,
        name: product?.name ?? item.product_name,
        price: Number(product?.price ?? item.price),
        image: product?.image_url ?? item.image_path,
        createdAt: item.created_at?.toISOString() ?? null,
      };
    }),
    wishlistCount,
    wishlistPage,
    wishlistPageCount: Math.max(1, Math.ceil(wishlistCount / WISHLIST_PAGE_SIZE)),
    loyalty: {
      enabled: settingsByKey.get("program_enabled") !== "0",
      tierName: tier?.name ?? "Pure Explorer",
      pointsBalance,
      qualifyingSpend,
      progressPercent,
      progressMessage: nextTier
        ? `You need ₹${Math.round(progressGap).toLocaleString("en-IN")} more to unlock ${nextTier.name.toUpperCase()}`
        : tier
          ? "Congratulations! You have reached the highest membership level."
          : "Make your first purchase to unlock Pure Explorer.",
      lifetimePointsEarned:
        loyalty?.lifetime_points_earned ?? Math.max(0, earnedStats._sum.points ?? 0),
      lifetimePointsRedeemed:
        loyalty?.lifetime_points_redeemed ?? Math.abs(redeemedStats._sum.points ?? 0),
      completedOrders: paidOrderStats._count._all,
      tiers: serializableTiers,
      transactions: transactions.map((transaction) => ({
        ...transaction,
        created_at: transaction.created_at?.toISOString() ?? null,
      })),
    },
    joinedAt: user.created_at?.toISOString() ?? null,
    vipTier: user.vip_tier ?? "Gold",
  };
}
