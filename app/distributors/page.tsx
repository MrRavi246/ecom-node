import type { Metadata } from "next";
import { DistributorForm } from "@/components/storefront/DistributorForm";
import { SiteFrame } from "@/components/storefront/SiteFrame";

export const metadata: Metadata = {
  title: { absolute: "Become a Distributor | Pure Era" },
  description:
    "Apply to join Pure Era's growing network of stockists and distributors across India.",
  alternates: { canonical: "https://pureera.co.in/distributors" },
};

export default function DistributorsPage() {
  return (
    <SiteFrame>
      <main className="distributor-page-main">
        <span className="distributor-badge">BUSINESS OPPORTUNITY</span>
        <h1 className="distributor-heading">Become a Pure Era Distributor</h1>
        <p className="distributor-text">
          Fill out the application below to join our dealership network and grow
          your business with Pure Era.
        </p>
        <DistributorForm />
      </main>
    </SiteFrame>
  );
}

