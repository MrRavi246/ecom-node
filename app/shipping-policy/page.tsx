import type { Metadata } from "next";
import { PolicyPage, getPolicyMetadata } from "@/components/storefront/PolicyPage";
import { SiteFrame } from "@/components/storefront/SiteFrame";

const policy = getPolicyMetadata("shipping");
export const metadata: Metadata = {
  title: { absolute: policy.title },
  description:
    "Pure Era Shipping Policy - Learn about pan-India shipping, free delivery thresholds (₹249+), courier partners, and order tracking.",
  alternates: { canonical: "https://pureera.co.in/shipping-policy" },
};

export default function ShippingPolicyPage() {
  return (
    <SiteFrame>
      <PolicyPage policy="shipping" />
    </SiteFrame>
  );
}

