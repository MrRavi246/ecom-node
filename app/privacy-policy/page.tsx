import type { Metadata } from "next";
import { PolicyPage, getPolicyMetadata } from "@/components/storefront/PolicyPage";
import { SiteFrame } from "@/components/storefront/SiteFrame";

const policy = getPolicyMetadata("privacy");
export const metadata: Metadata = {
  title: { absolute: policy.title },
  description: policy.description,
  alternates: { canonical: "https://pureera.co.in/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <SiteFrame>
      <PolicyPage policy="privacy" />
    </SiteFrame>
  );
}

