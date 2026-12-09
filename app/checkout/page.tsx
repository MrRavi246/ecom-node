import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { auth } from "@/auth";
import { CheckoutClient } from "@/components/storefront/CheckoutClient";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import { prisma } from "@/lib/prisma";
import {
  CartCookieError,
  readCartState,
  readCheckoutAdjustments,
} from "@/services/checkout/cart-state";
import { buildCheckoutQuote } from "@/services/checkout/checkout-data";
import { serializePricedLine } from "@/services/checkout/pricing";

export const metadata: Metadata = {
  title: { absolute: "Secure Checkout | Pure Era Spices" },
  description: "Secure checkout for your Pure Era Spices order.",
  robots: { index: false, follow: false },
};

export default function CheckoutPage() {
  return (
    <Suspense fallback={<SiteFrame><main className="checkout-main-section">Loading checkout...</main></SiteFrame>}>
      <CheckoutContent />
    </Suspense>
  );
}

async function CheckoutContent() {
  await connection();
  const session = await auth();
  if (session?.user?.accountType !== "customer" || !session.user.id) {
    redirect("/login?next=%2Fcheckout");
  }
  const userId = Number(session.user.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    redirect("/login?next=%2Fcheckout");
  }

  const [user, addresses, cart, adjustments, nonce] = await Promise.all([
    prisma.users.findUnique({
      where: { id: userId },
      select: {
        first_name: true,
        last_name: true,
        email: true,
        phone: true,
        email_verified: true,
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
    readCartState().catch((error: unknown) => {
      if (error instanceof CartCookieError) return [];
      throw error;
    }),
    readCheckoutAdjustments(),
    headers().then((requestHeaders) => requestHeaders.get("x-nonce") ?? ""),
  ]);
  if (!user || !user.email_verified) {
    redirect("/verify-otp");
  }
  if (cart.length === 0) redirect("/cart");

  const quote = await buildCheckoutQuote(
    prisma,
    cart,
    adjustments,
    userId,
    "ONLINE",
  );
  const firstAddress = addresses.find((address) => address.is_default) ?? addresses[0] ?? null;

  return (
    <SiteFrame>
      <CheckoutClient
        nonce={nonce}
        email={user.email}
        initialName={`${user.first_name} ${user.last_name}`.trim()}
        initialPhone={user.phone}
        initialAddress={firstAddress}
        savedAddresses={addresses}
        initialAdjustments={adjustments}
        initialQuote={{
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
          hasFreeGift: quote.hasFreeGift,
        }}
      />
    </SiteFrame>
  );
}
