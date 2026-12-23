import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { CatalogFilters } from "@/components/storefront/CatalogFilters";
import { JsonLd } from "@/components/storefront/JsonLd";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import { matchProductByHint } from "@/lib/product-matching";
import { getCatalogProducts } from "@/lib/storefront";
import { storefrontImagePath } from "@/lib/storefront-images";

const description =
  "Explore Pure Era's full range of 100% natural, farm-fresh spices, herbs, gourmet seasonings, and dehydrated vegetables crafted with zero artificial additives.";
const siteUrl = "https://pureera.co.in";

export const metadata: Metadata = {
  title: { absolute: "Shop All Spices & Seasonings | Pure Era" },
  description,
  alternates: { canonical: `${siteUrl}/shop` },
  openGraph: {
    title: "Shop All Spices & Seasonings | Pure Era",
    description,
    url: `${siteUrl}/shop`,
    type: "website",
    images: ["/assets/images/hero%20img/Sachet/sab-ka-bap.webp"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Shop All Spices & Seasonings | Pure Era",
    description,
    images: ["/assets/images/hero%20img/Sachet/sab-ka-bap.webp"],
  },
};

const FLOATING_INGREDIENTS = [
  { pos: 1, src: "/assets/images/hero_ingredients/red_chilli_1.webp", size: 130 },
  { pos: 2, src: "/assets/images/hero_ingredients/oregano_1.webp", size: 105 },
  { pos: 3, src: "/assets/images/hero_ingredients/sab_ka_baap_masala_1.webp", size: 85 },
  { pos: 4, src: "/assets/images/hero_ingredients/peri_peri_1.webp", size: 115 },
  { pos: 5, src: "/assets/images/hero_ingredients/mix_herbs_2.webp", size: 125 },
  { pos: 6, src: "/assets/images/hero_ingredients/red_chilli_2.webp", size: 85 },
  { pos: 7, src: "/assets/images/hero_ingredients/oregano_2.webp", size: 90 },
  { pos: 8, src: "/assets/images/hero_ingredients/garlic_flakes_1.webp", size: 95 },
  { pos: 9, src: "/assets/images/hero_ingredients/red_chilli_4.webp", size: 105 },
  { pos: 10, src: "/assets/images/hero_ingredients/cinnamon_powder_1.webp", size: 80 },
  { pos: 11, src: "/assets/images/hero_ingredients/onion_flakes_1.webp", size: 85 },
  { pos: 12, src: "/assets/images/hero_ingredients/peri_peri_2.webp", size: 95 },
  { pos: 13, src: "/assets/images/hero_ingredients/garlic_flakes_2.webp", size: 75 },
  { pos: 14, src: "/assets/images/hero_ingredients/pizza_blend%20(1).webp", size: 80 },
];

const SACHET_CARDS = [
  {
    pos: 1,
    src: "/assets/images/hero%20img/Sachet/chilli-flakes.webp",
    label: "Red Chilli Flakes",
    dot: "#cd0d02",
  },
  {
    pos: 2,
    src: "/assets/images/hero%20img/Sachet/oregano.webp",
    label: "Oregano Herbs",
    dot: "#2e6930",
  },
  {
    pos: 3,
    src: "/assets/images/hero%20img/Sachet/peri-peri.webp",
    label: "Peri Peri Seasoning",
    dot: "#e65100",
  },
  {
    pos: 4,
    src: "/assets/images/hero%20img/Sachet/sab-ka-bap.webp",
    label: "Sab Ka Baap Masala",
    dot: "#d48806",
  },
  {
    pos: 5,
    src: "/assets/images/hero%20img/Sachet/pizza-blend.webp",
    label: "Pizza Blend Seasoning",
    dot: "#c43818",
  },
  {
    pos: 6,
    src: "/assets/images/hero%20img/Sachet/mix-herbs.webp",
    label: "Mix Herbs Seasoning",
    dot: "#1e5a22",
  },
];

export default function ShopPage() {
  return (
    <Suspense fallback={<SiteFrame><main className="shop-page" /></SiteFrame>}>
      <ShopContent />
    </Suspense>
  );
}

async function ShopContent() {
  await connection();
  const products = await getCatalogProducts();
  const itemList = products.map((product, index) => {
    const image = storefrontImagePath(product.image);
    return {
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "Product",
        name: product.name,
        url: `${siteUrl}/product/${product.id}`,
        image: image.startsWith("http") ? image : `${siteUrl}${image}`,
        offers: {
          "@type": "Offer",
          price: product.price.toFixed(2),
          priceCurrency: "INR",
          availability: "https://schema.org/InStock",
        },
      },
    };
  });

  return (
    <SiteFrame>
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          "@id": `${siteUrl}/shop#collection`,
          name: "Shop All Spices & Seasonings | Pure Era",
          description,
          url: `${siteUrl}/shop`,
          publisher: { "@id": `${siteUrl}/#organization` },
          mainEntity: { "@type": "ItemList", itemListElement: itemList },
        }}
      />
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
            { "@type": "ListItem", position: 2, name: "Shop", item: `${siteUrl}/shop` },
          ],
        }}
      />
      <main className="shop-page">
        <section className="shop-hero-banner" id="shopHeroBanner">
          <div className="shop-hero-bg-title" aria-label="Sachet Collection">
            <span className="bg-title-line line-sachet">SACHET</span>
            <span className="bg-title-line line-collection">COLLECTION</span>
          </div>

          <div className="shop-floating-ingredients" aria-hidden="true">
            {FLOATING_INGREDIENTS.map((item) => (
              <div className={`float-ing ing-pos-${item.pos}`} key={item.pos}>
                <Image
                  src={item.src}
                  alt=""
                  width={item.size}
                  height={item.size}
                  sizes={`${item.size}px`}
                  loading="lazy"
                />
              </div>
            ))}
          </div>

          <div className="shop-sachets-stage">
            <div className="sachets-ground-shadow" />
            <div className="sachets-fan-cluster" id="sachetsCluster">
              {SACHET_CARDS.map((card) => {
                const matchedProduct = matchProductByHint(products, card.label);
                const href = matchedProduct
                  ? `/product/${matchedProduct.id}`
                  : `/shop?search=${encodeURIComponent(card.label)}`;
                return (
                  <Link
                    href={href}
                    className={`sachet-card sachet-pos-${card.pos}`}
                    style={{ textDecoration: "none" }}
                    aria-label={`View ${matchedProduct?.name ?? card.label}`}
                    key={card.pos}
                  >
                    <Image
                      src={card.src}
                      alt={`${card.label} Sachet`}
                      width={428}
                      height={588}
                      priority={card.pos <= 2}
                      fetchPriority={card.pos === 1 ? "high" : undefined}
                      sizes="(max-width: 768px) 45vw, 240px"
                    />
                    <div className="sachet-tag">
                      <span className="tag-dot" style={{ background: card.dot }} />
                      <span>{card.label}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="shop-hero-header">
            <h1 className="shop-hero-title">
              Pocket-Sized Purity, <span>Chef-Grade Taste</span>
            </h1>
            <p className="shop-hero-sub">
              Farm-fresh herbs &amp; slow-roasted signature seasonings, perfectly portioned for
              every kitchen and table.
            </p>
          </div>

          <a
            href="#shop-page-wrapper"
            className="hero-scroll-indicator"
            id="heroScrollIndicator"
            aria-label="Scroll down to view products"
          >
            <div className="scroll-indicator-content">
              <div className="scroll-mouse-icon">
                <span className="scroll-wheel-dot" />
              </div>
              <span className="scroll-text">Scroll Down To View Products</span>
              <div className="scroll-chevron-icon">
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </div>
            </div>
          </a>
        </section>

        <Suspense fallback={<p className="storefront-empty-state">Loading catalog…</p>}>
          <CatalogFilters products={products} />
        </Suspense>

        <section className="shop-cta-section">
          <div className="shop-cta-card">
            <span className="cta-subtitle">Ready to Spice Up?</span>
            <h2 className="cta-title">Don&apos;t Wait – Order Now!</h2>
            <p className="cta-desc">
              Experience the perfect mix of farm-fresh aroma and authentic flavor with every jar of
              Pure Era. Whether you&apos;re cooking everyday meals or gourmet feasts, there&apos;s
              a taste waiting to brighten your kitchen.
            </p>
            <a href="#shopProductsGrid" className="btn-cta-action">
              View All Products
            </a>
          </div>
        </section>
      </main>
    </SiteFrame>
  );
}
