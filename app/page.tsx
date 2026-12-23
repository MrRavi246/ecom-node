import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { CustomerReels } from "@/components/storefront/CustomerReels";
import { FeaturedFlavorShowcase } from "@/components/storefront/FeaturedFlavorShowcase";
import { HeroSlider } from "@/components/storefront/HeroSlider";
import { JsonLd } from "@/components/storefront/JsonLd";
import { ProductCard } from "@/components/storefront/ProductCard";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import { getHomepageData } from "@/lib/storefront";
import { matchProductByHint } from "@/lib/product-matching";
import { organizationSchema } from "@/lib/structured-data";
import { assetPath, storefrontImagePath } from "@/lib/storefront-images";

const description =
  "Pure Era brings 100% natural, farm-fresh herbs, gourmet seasonings, dehydrated vegetables, and spices crafted with zero artificial colors, zero preservatives, and no MSG.";

export const metadata: Metadata = {
  title: { absolute: "Pure Era | Pure & Natural Seasonings, Herbs & Spices" },
  description,
  alternates: { canonical: "https://pureera.co.in/" },
  openGraph: {
    title: "Pure Era | Pure & Natural Seasonings, Herbs & Spices",
    description,
    url: "https://pureera.co.in/",
    type: "website",
    images: ["/assets/images/hero%20img/1.webp"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pure Era | Pure & Natural Seasonings, Herbs & Spices",
    description,
    images: ["/assets/images/hero%20img/1.webp"],
  },
};

const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": "https://pureera.co.in/#website",
  url: "https://pureera.co.in/",
  name: "Pure Era",
  alternateName: ["Pure Era Spices", "PureEra Online Store"],
  description:
    "Pure Era - Pure & Natural Seasonings, Herbs, and Spices with zero artificial colors, zero preservatives, and no MSG.",
  publisher: { "@id": "https://pureera.co.in/#organization" },
  potentialAction: {
    "@type": "SearchAction",
    target: {
      "@type": "EntryPoint",
      urlTemplate: "https://pureera.co.in/shop?search={search_term_string}",
    },
    "query-input": "required name=search_term_string",
  },
};

const FALLBACK_RECIPES = [
  {
    title: "Authentic Artisan Pizza with Pure Era Herbs",
    description:
      "Elevate your homemade pizza crust and pasta with pure oregano, chilli flakes, and pizza seasoning.",
    image: "/assets/images/hero%20img/4.webp",
    readTime: "15 min",
    href: "/PureEra-CookBook/#/library?cat=italian",
  },
  {
    title: "Gourmet Peri Peri Crispy Fries & Dip",
    description:
      "Crispy potato fries tossed in tangy & spicy Pure Era Peri Peri seasoning for a movie night snack.",
    image: "/assets/images/hero%20img/5.webp",
    readTime: "10 min",
    href: "/PureEra-CookBook/#/library?cat=street-food",
  },
  {
    title: "Street Style Spicy Masala Noodles",
    description:
      "One magical spoonful of Sab Ka Baap Masala turns noodles, veggies, and curries irresistible.",
    image: "/assets/images/hero%20img/7.webp",
    readTime: "8 min",
    href: "/PureEra-CookBook/#/library?cat=street-food",
  },
];

export default function Home() {
  return (
    <Suspense fallback={<SiteFrame><main className="home-page" /></SiteFrame>}>
      <HomeContent />
    </Suspense>
  );
}

async function HomeContent() {
  await connection();
  const { products, allProducts, recipes } = await getHomepageData();
  const showcaseItems = [
    {
      image: "assets/images/hero img/peri-peri.webp",
      name: "Peri Peri Seasoning",
      match: /peri[\s-]?peri/i,
      className: "jar-left",
      fallbackHref: "/shop?search=Peri%20Peri",
    },
    {
      image: "assets/images/hero img/sab-ka-bap.webp",
      name: "Sab Ka Baap Masala",
      match: /sab[\s-]*ka[\s-]*(baap|bap)/i,
      className: "jar-main",
      fallbackHref: "/shop?search=Sab%20Ka%20Baap",
    },
    {
      image: "assets/images/hero img/pizza-blend.webp",
      name: "Pizza Blend Seasoning",
      match: /pizza/i,
      className: "jar-right",
      fallbackHref: "/shop?search=Pizza",
    },
  ];

  return (
    <SiteFrame>
      <JsonLd value={organizationSchema} />
      <JsonLd value={website} />
      <main>
        <h1 className="sr-only">
          Pure Era — 100% Pure &amp; Natural Seasonings, Spices &amp; Gourmet Herbs
        </h1>

        <HeroSlider products={allProducts} />

        <section className="feature-showcase-section" id="features">
          <div className="showcase-container">
            <div className="showcase-col showcase-left">
              <h2 className="showcase-giant-title">Taste</h2>
              <div className="feature-block">
                <h3 className="feature-title">Real Taste</h3>
                <p className="feature-desc">
                  Made with carefully selected ingredients to bring authentic
                  flavor and rich aroma to every dish.
                </p>
              </div>
              <div className="feature-block">
                <h3 className="feature-title">100% Natural</h3>
                <p className="feature-desc">
                  Zero artificial colors, zero preservatives, and no MSG.
                </p>
              </div>
            </div>
            <div className="showcase-center-jars">
              {showcaseItems.map((item) => {
                const match =
                  matchProductByHint(allProducts, item.match, item.image) ??
                  matchProductByHint(allProducts, item.name, item.image);
                const href = match ? `/product/${match.id}` : item.fallbackHref;
                return (
                  <div className={`jar-wrapper ${item.className}`} key={item.image}>
                    <Link href={href} aria-label={`Pure Era ${item.name}`}>
                      <Image
                        src={assetPath(item.image)}
                        alt={`Pure Era ${item.name}`}
                        width={320}
                        height={440}
                        loading="lazy"
                      />
                    </Link>
                  </div>
                );
              })}
            </div>
            <div className="showcase-col showcase-right">
              <h2 className="showcase-giant-title">Best</h2>
              <div className="feature-block">
                <h3 className="feature-title">Rich Aroma</h3>
                <p className="feature-desc">
                  Farm-fresh spices sourced directly from trusted growers.
                </p>
              </div>
              <div className="feature-block">
                <h3 className="feature-title">India&apos;s Own Brand</h3>
                <p className="feature-desc">
                  Crafted with passion for everyday cooking and gourmet recipes.
                </p>
              </div>
            </div>
          </div>

          <div className="animated-wave-container">
            <div className="wave-layer wave-layer-back" />
            <div className="wave-layer wave-layer-middle" />
            <div className="wave-layer wave-layer-front" />
          </div>
        </section>

        <CustomerReels />

        <section className="trending-collections-section" id="collections">
          <div className="collections-container">
            <div className="collections-header">
              <span className="collections-subtitle">Best-Selling Authentic Spices</span>
              <h2 className="collections-title">Trending In Collections</h2>
            </div>
            <div className="products-grid trending-grid">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
            <p className="storefront-center-link">
              <Link href="/shop">View the complete range →</Link>
            </p>
          </div>
        </section>

        <FeaturedFlavorShowcase products={allProducts} />

        <section className="home-cookbook-section" id="cookbook-section">
          <div className="home-cookbook-container">
            <div className="home-cookbook-header">
              <div>
                <span>Culinary Creations</span>
                <h2>Explore Our Cook Book</h2>
              </div>
              <Link href="/PureEra-CookBook/#/library">View All Recipes →</Link>
            </div>
            <div className="home-cookbook-grid">
              {recipes.length > 0
                ? recipes.map((recipe) => (
                    <article className="home-cookbook-card" key={recipe.id}>
                      <div className="home-cookbook-image">
                        <Link href="/PureEra-CookBook/#/library">
                          <Image
                            src={storefrontImagePath(recipe.image)}
                            alt={recipe.title}
                            width={240}
                            height={240}
                            loading="lazy"
                          />
                        </Link>
                        <span>⏱ {recipe.readTime ?? "5 min read"}</span>
                      </div>
                      <div className="home-cookbook-card-body">
                        <span>Recipe &amp; Pairing</span>
                        <h3>
                          <Link href="/PureEra-CookBook/#/library">{recipe.title}</Link>
                        </h3>
                        <p>{recipe.excerpt ?? recipe.description}</p>
                        <Link href="/PureEra-CookBook/#/library" className="read-more-link">
                          Read Recipe →
                        </Link>
                      </div>
                    </article>
                  ))
                : FALLBACK_RECIPES.map((recipe) => (
                    <article className="home-cookbook-card" key={recipe.title}>
                      <div className="home-cookbook-image">
                        <Link href={recipe.href}>
                          <Image
                            src={recipe.image}
                            alt={recipe.title}
                            width={240}
                            height={240}
                            loading="lazy"
                          />
                        </Link>
                        <span>⏱ {recipe.readTime}</span>
                      </div>
                      <div className="home-cookbook-card-body">
                        <span>Recipe &amp; Pairing</span>
                        <h3>
                          <Link href={recipe.href}>{recipe.title}</Link>
                        </h3>
                        <p>{recipe.description}</p>
                        <Link href={recipe.href} className="read-more-link">
                          Read Recipe →
                        </Link>
                      </div>
                    </article>
                  ))}
            </div>
          </div>
        </section>

        <section className="brand-features-section" id="brand-features">
          <div className="features-container">
            <article className="feature-item-card">
              <div className="feature-icon" aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  <path d="M9 12l2 2 4-4" />
                </svg>
              </div>
              <div className="feature-text">
                <h4>100% Pure &amp; Natural</h4>
                <p>Zero artificial colors, preservatives, or MSG</p>
              </div>
            </article>

            <article className="feature-item-card">
              <div className="feature-icon" aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                  <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                  <line x1="12" y1="22.08" x2="12" y2="12" />
                </svg>
              </div>
              <div className="feature-text">
                <h4>Airtight</h4>
                <p>Sealed in moisture-lock jar &amp; ziplock</p>
              </div>
            </article>

            <article className="feature-item-card">
              <div className="feature-icon" aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="1" y="3" width="15" height="13" rx="2" />
                  <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                  <circle cx="5.5" cy="18.5" r="2.5" />
                  <circle cx="18.5" cy="18.5" r="2.5" />
                </svg>
              </div>
              <div className="feature-text">
                <h4>Express Delivery</h4>
                <p>Fast doorstep delivery across India</p>
              </div>
            </article>

            <article className="feature-item-card">
              <div className="feature-icon" aria-hidden="true">
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
                </svg>
              </div>
              <div className="feature-text">
                <h4>50,000+ Happy Homes</h4>
                <p>Loved for authentic taste and everyday convenience</p>
              </div>
            </article>
          </div>
        </section>
      </main>
    </SiteFrame>
  );
}
