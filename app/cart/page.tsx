import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import { prisma } from "@/lib/prisma";
import {
  CartCookieError,
  emptyCheckoutAdjustments,
  readCartState,
  readCheckoutAdjustments,
} from "@/services/checkout/cart-state";
import { buildCheckoutQuote, getQuotePricing } from "@/services/checkout/checkout-data";
import { formatRupees, toPaise } from "@/services/checkout/money";
import { serializePricedLine } from "@/services/checkout/pricing";
import { CartClient, type CartSummary } from "@/components/storefront/CartClient";

export const metadata: Metadata = {
  title: { absolute: "Your Shopping Cart | Pure Era Spices" },
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <Suspense fallback={<SiteFrame><main className="cart-main-section">Loading cart...</main></SiteFrame>}>
      <CartContent />
    </Suspense>
  );
}

async function CartContent() {
  await connection();
  const session = await auth();
  const userId =
    session?.user?.accountType === "customer" && session.user.id
      ? Number(session.user.id)
      : null;

  let initialError: string | null = null;
  let cart: Awaited<ReturnType<typeof readCartState>> = [];
  let adjustments = { ...emptyCheckoutAdjustments };
  let summary: CartSummary = {
    items: [],
    subtotalPaise: 0,
    shippingPaise: 0,
    couponDiscountPaise: 0,
    couponCode: null,
    couponError: null,
    loyaltyDiscountPaise: 0,
    loyaltyPoints: 0,
    loyaltyBalance: 0,
    loyaltyError: null,
    totalPaise: 0,
    quantity: 0,
  };

  try {
    [cart, adjustments] = await Promise.all([readCartState(), readCheckoutAdjustments()]);
    if (cart.length > 0 && userId && Number.isSafeInteger(userId) && userId > 0) {
      try {
        const quote = await buildCheckoutQuote(
          prisma,
          cart,
          adjustments,
          userId,
          "ONLINE",
        );
        summary = {
          items: quote.items.map(serializePricedLine),
          subtotalPaise: quote.subtotalPaise,
          shippingPaise: quote.shippingPaise,
          couponDiscountPaise: quote.couponDiscountPaise,
          couponCode: quote.couponCode ?? adjustments.couponCode,
          couponError: quote.couponError,
          loyaltyDiscountPaise: quote.loyaltyDiscountPaise,
          loyaltyPoints: quote.loyaltyPoints,
          loyaltyBalance: quote.loyaltyBalance,
          loyaltyError: quote.loyaltyError,
          totalPaise: quote.totalPaise,
          quantity: quote.items.reduce((total, item) => total + item.quantity, 0),
        };
      } catch (quoteError) {
        if (!(quoteError instanceof Error) || quoteError.message !== "Your cart is empty") {
          throw quoteError;
        }
      }
    } else if (cart.length > 0) {
      const quote = await getQuotePricing(prisma, cart);
      summary = {
        ...summary,
        items: quote.items.map(serializePricedLine),
        subtotalPaise: quote.subtotalPaise,
        shippingPaise:
          quote.subtotalPaise === 0 || quote.subtotalPaise >= 24_900 ? 0 : 5_000,
        totalPaise:
          quote.subtotalPaise +
          (quote.subtotalPaise === 0 || quote.subtotalPaise >= 24_900 ? 0 : 5_000),
        quantity: quote.items.reduce((total, item) => total + item.quantity, 0),
        couponCode: adjustments.couponCode,
      };
    } else {
      summary.couponCode = adjustments.couponCode;
    }
  } catch (error) {
    if (!(error instanceof CartCookieError)) throw error;
    initialError = error.message;
  }

  const excludedIds = summary.items.map((item) => item.productId);
  const recommendationWhere =
    excludedIds.length > 0 ? { id: { notIn: excludedIds } } : {};
  const recommendations = await prisma.products.findMany({
    where: recommendationWhere,
    orderBy: { id: "asc" },
    take: 4,
    select: {
      id: true,
      name: true,
      price: true,
      image_url: true,
      product_variants: {
        take: 1,
        orderBy: { id: "asc" },
        select: { id: true },
      },
    },
  });

  return (
    <SiteFrame>
      <CartClient
        initialSummary={summary}
        loggedIn={Boolean(userId)}
        initialError={initialError}
        recommendations={recommendations.map((product) => ({
          id: product.id,
          name: product.name,
          price: formatRupees(toPaise(product.price)),
          image: product.image_url,
          variantId: product.product_variants[0]?.id ?? null,
        }))}
      />
    </SiteFrame>
  );
}
