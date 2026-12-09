import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/storefront/JsonLd";
import { LoyaltyStatus } from "@/components/storefront/LoyaltyStatus";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import { getLoyaltyTiers } from "@/lib/storefront";

const description =
  "Join Pure Era Circle Rewards - Earn points on every spice purchase, unlock exclusive member discounts, free anniversary gifts, and VIP perks.";

export const metadata: Metadata = {
  title: { absolute: "Pure Era Circle Loyalty & Rewards | Pure Era" },
  description,
  alternates: { canonical: "https://pureera.co.in/loyalty" },
  openGraph: {
    title: "Pure Era Circle Loyalty & Rewards | Pure Era",
    description,
    url: "https://pureera.co.in/loyalty",
    type: "website",
    images: ["/assets/images/hero%20img/1.webp"],
  },
};

export default async function LoyaltyPage() {
  const tiers = await getLoyaltyTiers();
  return (
    <SiteFrame>
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          "@id": "https://pureera.co.in/loyalty#webpage",
          name: "Pure Era Circle Loyalty & Rewards",
          description,
          url: "https://pureera.co.in/loyalty",
          publisher: { "@id": "https://pureera.co.in/#organization" },
        }}
      />
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://pureera.co.in/" },
            { "@type": "ListItem", position: 2, name: "Circle Rewards", item: "https://pureera.co.in/loyalty" },
          ],
        }}
      />
      <main className="loyalty-page">
        <section className="pe-hero">
          <div className="pe-container">
            <div className="pe-hero-grid">
              <div className="pe-hero-left">
                <h1 className="pe-hero-title">
                  Pure Era Circle<span>Rewards That Feel Good.</span>
                </h1>
                <p className="pe-hero-sub">
                  Shop. Earn. Redeem. Become a part of our loyalty program and
                  enjoy exclusive rewards.
                </p>
                <LoyaltyStatus />
              </div>
              <div className="pe-hero-right">
                <div className="pe-hero-graphic-wrap">
                  <Image
                    className="pe-hero-img"
                    src="/assets/images/loyalty_hero.png"
                    alt="Pure Era Circle member rewards"
                    width={900}
                    height={700}
                    priority
                    sizes="(max-width: 760px) 90vw, 45vw"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>
        <section className="pe-steps-section">
          <div className="pe-container">
            <div className="pe-section-heading">
              <span className="pe-section-kicker">How it works</span>
              <h2>Simple steps. Delicious rewards.</h2>
            </div>
            <div className="pe-steps-grid">
              <article className="pe-step-card">
                <span>01</span>
                <h3>Shop</h3>
                <p>Choose your favorite Pure Era spices and seasonings.</p>
              </article>
              <article className="pe-step-card">
                <span>02</span>
                <h3>Earn</h3>
                <p>Collect Pure Points on eligible spending as your tier increases.</p>
              </article>
              <article className="pe-step-card">
                <span>03</span>
                <h3>Redeem</h3>
                <p>Use your points for future savings at checkout.</p>
              </article>
            </div>
          </div>
        </section>
        <section className="pe-tiers-section">
          <div className="pe-container">
            <div className="pe-section-heading">
              <span className="pe-section-kicker">Pure Era Circle</span>
              <h2>Choose your level of goodness.</h2>
            </div>
            <div className="pe-tiers-grid">
              {tiers.map((tier, index) => (
                <article className={`pe-tier-card pe-tier-${index + 1}`} key={tier.id}>
                  <div className="pe-tier-card-top">
                    <span className="pe-tier-level">LEVEL {tier.level}</span>
                    <h3>{tier.name}</h3>
                    <p className="pe-tier-subtitle">{tier.description}</p>
                  </div>
                  <div className="pe-tier-divider" />
                  <div className="pe-tier-rate-box">
                    <strong>
                      {tier.pointsPer100 ?? 7} points
                    </strong>
                    <span>for every ₹100 spent</span>
                  </div>
                  <p className="pe-tier-threshold">
                    Unlock after ₹{tier.minimumSpend.toLocaleString("en-IN")} in
                    qualifying orders.
                  </p>
                  <Link href="/shop" className="pe-tier-action-btn">
                    Start shopping
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
    </SiteFrame>
  );
}

