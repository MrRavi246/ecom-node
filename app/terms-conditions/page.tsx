import type { Metadata } from "next";
import { PolicyPage, getPolicyMetadata } from "@/components/storefront/PolicyPage";
import { SiteFrame } from "@/components/storefront/SiteFrame";

const policy = getPolicyMetadata("terms");
export const metadata: Metadata = {
  title: { absolute: policy.title },
  description: policy.description,
  alternates: { canonical: "https://pureera.co.in/terms-conditions" },
};

export default function TermsConditionsPage() {
  return (
    <SiteFrame>
      <PolicyPage policy="terms" />
    </SiteFrame>
  );
}

