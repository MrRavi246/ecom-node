import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/storefront/JsonLd";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import { organizationSchema } from "@/lib/structured-data";

const description =
  "Discover our story, our mission, and the chemical engineering team behind Pure Era - bringing 100% natural, farm-fresh spices and clean-label seasonings to Indian kitchens.";

export const metadata: Metadata = {
  title: { absolute: "About Us | Pure Era Spices" },
  description,
  alternates: { canonical: "https://pureera.co.in/about" },
  openGraph: {
    title: "About Us | Pure Era Spices",
    description,
    url: "https://pureera.co.in/about",
    type: "website",
    images: ["/assets/images/hero%20img/1.webp"],
  },
};

const founders = [
  {
    name: "Zenithbhai Radadiya",
    role: "CEO",
    image: "assets/images/about us/zenith-radadiya.webp",
  },
  {
    name: "Diveyesh Borad",
    role: "CMO",
    image: "assets/images/about us/diveyesh-borad.webp",
  },
  {
    name: "Harshil Siroya",
    role: "COO",
    image: "assets/images/about us/harshil-shiroya.webp",
  },
];

export default function AboutPage() {
  return (
    <SiteFrame>
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "AboutPage",
          "@id": "https://pureera.co.in/about#aboutpage",
          name: "About Us | Pure Era Spices",
          description:
            "Discover the story, mission, and chemical engineering founders behind Pure Era - bringing 100% natural, farm-fresh spices and clean-label seasonings to Indian kitchens.",
          url: "https://pureera.co.in/about",
          mainEntity: organizationSchema,
        }}
      />
      <main className="about-page">
        <section className="about-hero-banner" id="aboutHeroBanner">
          <div className="about-banner-container">
            <picture className="about-banner-picture">
              <Image
                src="/assets/images/hero_img/team.webp"
                alt="Pure Era Founders, Chemical Engineers, and Passionate Team"
                className="about-banner-img"
                width={2560}
                height={1440}
                priority
                sizes="100vw"
              />
            </picture>
          </div>
        </section>
        <section className="about-story-section" id="our-story">
          <div className="about-story-container">
            <div className="astory-col astory-text">
              <span className="astory-subtitle">Our Story</span>
              <h1 className="astory-title">From an Idea to Every Kitchen.</h1>
              <p className="astory-paragraph">
                PureEra was founded by three chemical engineers who shared a
                simple belief: great cooking deserves pure ingredients. Driven
                by a passion for quality and transparency, we set out to create
                a brand that makes clean-label herbs, spices, seasonings, and
                dehydrated foods accessible to every kitchen. What began as a
                simple idea has grown into a brand committed to bringing purity,
                authenticity, and confidence to every meal.
              </p>
              <Link href="/shop" className="btn-story-action">
                Explore Our Products
              </Link>
            </div>
            <div className="astory-col astory-media">
              <div className="astory-image-card">
                <Image
                  src="/assets/images/about%20us/from-an-idea-to-every-kitchen.webp"
                  alt="Pure Era story: from an idea to every kitchen"
                  width={600}
                  height={600}
                  loading="lazy"
                />
              </div>
            </div>
          </div>
        </section>
        <section className="about-mission-section">
          <div className="about-mission-container">
            <div className="amission-col amission-media">
              <div className="amission-image-card">
                <Image
                  src="/assets/images/about%20us/bringing-purity-to-every-kitchen.webp"
                  alt="Pure Era mission: bringing purity to every kitchen"
                  width={600}
                  height={600}
                  loading="lazy"
                />
              </div>
            </div>
            <div className="amission-col amission-text">
              <span className="amission-subtitle">Our Mission</span>
              <h2 className="amission-title">Bringing Purity to Every Kitchen.</h2>
              <p className="amission-paragraph">
                Our mission is to make everyday cooking easier, healthier, and
                more enjoyable by providing clean-label herbs, spices,
                dehydrated vegetables, and seasonings without compromise. We
                are committed to delivering authentic flavor, premium quality,
                and natural freshness through carefully selected ingredients
                and thoughtful processing—empowering every home cook, food
                enthusiast, and professional chef to create exceptional meals
                with confidence.
              </p>
              <Link href="/shop" className="btn-mission-action">
                View Products
              </Link>
            </div>
          </div>
        </section>
        <section className="about-makers-section">
          <div className="makers-container">
            <div className="makers-header">
              <span className="makers-subtitle">Leadership &amp; Founders</span>
              <h2 className="makers-title">The Minds Behind Pure Era</h2>
            </div>
            <div className="makers-grid">
              {founders.map((founder) => (
                <article className="maker-card" key={founder.name}>
                  <div className="maker-image-box">
                    <Image
                      src={`/${founder.image
                        .split("/")
                        .map((segment) => encodeURIComponent(segment))
                        .join("/")}`}
                      alt={`${founder.name} - ${founder.role} of Pure Era`}
                      width={400}
                      height={400}
                      loading="lazy"
                    />
                    <div className="maker-info-overlay">
                      <h3 className="maker-name">{founder.name}</h3>
                      <span className="maker-role">{founder.role}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
        <section className="shop-cta-section">
          <div className="shop-cta-card">
            <span className="cta-subtitle">Ready to Season?</span>
            <h2 className="cta-title">Experience Pure Era</h2>
            <p className="cta-desc">
              Discover natural spices and seasonings for every kitchen.
            </p>
            <Link href="/shop" className="btn-cta-action">
              View Products
            </Link>
          </div>
        </section>
      </main>
    </SiteFrame>
  );
}

