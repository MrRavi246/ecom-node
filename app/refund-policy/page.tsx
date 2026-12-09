import type { Metadata } from "next";
import { PolicyPage, getPolicyMetadata } from "@/components/storefront/PolicyPage";
import { SiteFrame } from "@/components/storefront/SiteFrame";

const policy = getPolicyMetadata("refund");
export const metadata: Metadata = {
  title: { absolute: policy.title },
  description: policy.description,
  alternates: { canonical: "https://pureera.co.in/refund-policy" },
};

export default function RefundPolicyPage() {
  return (
    <SiteFrame>
      <PolicyPage policy="refund" />
    </SiteFrame>
  );
}

