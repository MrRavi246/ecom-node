import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import { ProfileDashboard } from "@/components/account/ProfileDashboard";
import { getCustomerProfileData } from "@/services/account/profile-data";

export const metadata: Metadata = {
  title: { absolute: "My Profile & Orders | Pure Era Spices" },
  description:
    "Manage your Pure Era account, orders, delivery addresses, wishlist, and rewards.",
  robots: { index: false, follow: false },
};

function pageNumber(value: string | undefined): number {
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 ? Math.min(parsed, 1_000) : 1;
}

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{
    ordersPage?: string;
    wishlistPage?: string;
    tab?: string;
  }>;
}) {
  const session = await auth();
  const userId = Number(session?.user.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    redirect("/login");
  }

  const params = await searchParams;
  const data = await getCustomerProfileData(
    userId,
    pageNumber(params.ordersPage),
    pageNumber(params.wishlistPage),
  );
  const tabs = [
    "overview",
    "orders",
    "loyalty",
    "wishlist",
    "addresses",
    "settings",
  ] as const;
  const initialTab = tabs.find((tab) => tab === params.tab) ?? "overview";

  return (
    <SiteFrame>
      <ProfileDashboard data={data} initialTab={initialTab} />
    </SiteFrame>
  );
}
