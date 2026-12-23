import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CustomerReels } from "@/components/storefront/CustomerReels";
import { DealTimerBar } from "@/components/storefront/DealTimerBar";
import { JsonLd } from "@/components/storefront/JsonLd";
import { ProductGallery } from "@/components/storefront/ProductGallery";
import { ReviewSubmission } from "@/components/storefront/ReviewSubmission";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import {
  getCatalogProducts,
  getProductDetails,
  getProductReviews,
  getRelatedProducts,
  getSchemaPriceValidUntil,
} from "@/lib/storefront";
import { matchProductByHint } from "@/lib/product-matching";
import {
  absoluteStorefrontImageUrl,
  storefrontImagePath,
} from "@/lib/storefront-images";
import { z } from "zod";

type RouteProps = { params: Promise<{ id: string }> };
const idSchema = z.coerce.number().int().positive().safe();
const siteUrl = "https://pureera.co.in";

async function productFromParams(params: RouteProps["params"]) {
  const { id } = await params;
  const parsed = idSchema.safeParse(id);
  return parsed.success ? getProductDetails(parsed.data) : null;
}

function descriptionFor(name: string, shortDescription: string | null): string {
  const base = `Buy 100% natural ${name} online at Pure Era. ${
    shortDescription?.replace(/<[^>]*>/g, "").trim() ||
    "Zero preservatives, authentic aroma, pure taste and farm freshness."
  }`;
  const codepoints = [...base];
  return codepoints.length > 160 ? `${codepoints.slice(0, 157).join("")}...` : base;
}

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const product = await productFromParams(params);
  if (!product) {
    return {
      title: { absolute: "Product Not Found | Pure Era Spices" },
      robots: { index: false, follow: false },
    };
  }
  const title = `${product.name} | Pure Era Spices`;
  const description = descriptionFor(product.name, product.shortDescription);
  const canonical = `${siteUrl}/product/${product.id}`;
  const image = storefrontImagePath(product.image);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: "website", images: [image] },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default function ProductPage({ params }: RouteProps) {
  return (
    <Suspense fallback={<SiteFrame><main className="product-detail-page" /></SiteFrame>}>
      <ProductPageContent params={params} />
    </Suspense>
  );
}

async function ProductPageContent({ params }: RouteProps) {
  await connection();
  const product = await productFromParams(params);
  if (!product) notFound();

  const [reviews, related, catalogProducts, priceValidUntil] = await Promise.all([
    getProductReviews(product.id),
    getRelatedProducts(product.id),
    getCatalogProducts(),
    getSchemaPriceValidUntil(),
  ]);
  const spotlightJars = [
    {
      label: "Peri Peri Seasoning",
      image: "/assets/images/hero%20img/5.webp",
      fallbackId: 7,
      className: "jar-link",
      alt: "Pure Era Peri Peri",
    },
    {
      label: "Sab Ka Baap Masala",
      image: "/assets/images/hero%20img/7.webp",
      fallbackId: 4,
      className: "jar-link jar-2-link",
      alt: "Pure Era Sab Ka Baap Masala",
    },
    {
      label: "Garlic Powder",
      image: "/assets/images/hero%20img/9.webp",
      fallbackId: 6,
      className: "jar-link",
      alt: "Pure Era Garlic Powder",
    },
  ].map((jar) => ({
    ...jar,
    id: matchProductByHint(catalogProducts, jar.label, jar.image)?.id ?? jar.fallbackId,
  }));
  const productUrl = `${siteUrl}/product/${product.id}`;
  const inStock = !product.stockStatus.toLowerCase().includes("out");
  const offers = product.variants.length
    ? product.variants.map((variant) => ({
        "@type": "Offer",
        name: `${product.name} - ${variant.unitSize}`,
        price: variant.price.toFixed(2),
        priceCurrency: "INR",
        priceValidUntil,
        availability: inStock
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
        url: productUrl,
        seller: { "@type": "Organization", name: "Pure Era" },
      }))
    : {
        "@type": "Offer",
        price: product.price.toFixed(2),
        priceCurrency: "INR",
        priceValidUntil,
        availability: inStock
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
        itemCondition: "https://schema.org/NewCondition",
        url: productUrl,
        seller: { "@type": "Organization", name: "Pure Era" },
      };
  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${productUrl}#product`,
    name: product.name,
    image: [absoluteStorefrontImageUrl(product.image)],
    description: (product.shortDescription ?? product.fullDescription ?? product.name).replace(
      /<[^>]*>/g,
      "",
    ),
    sku: `PE-SPICE-${String(product.id).padStart(4, "0")}`,
    mpn: `PUREERA-${product.id}`,
    brand: { "@type": "Brand", name: "Pure Era" },
    category: product.category || "Spices & Seasonings",
    offers,
    ...(product.reviewCount > 0 && product.rating > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating.toFixed(1),
            reviewCount: product.reviewCount,
            bestRating: "5",
            worstRating: "1",
          },
        }
      : {}),
    ...(reviews.length
      ? {
          review: reviews.slice(0, 5).map((review) => ({
            "@type": "Review",
            author: { "@type": "Person", name: review.userName },
            datePublished: review.createdAt?.slice(0, 10),
            reviewBody: review.comment,
            reviewRating: {
              "@type": "Rating",
              ratingValue: String(review.rating),
              bestRating: "5",
              worstRating: "1",
            },
          })),
        }
      : {}),
  };

  return (
    <SiteFrame>
      <JsonLd value={productSchema} />
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
            {
              "@type": "ListItem",
              position: 2,
              name: product.category,
              item: `${siteUrl}/shop?category=${encodeURIComponent(product.category)}`,
            },
            { "@type": "ListItem", position: 3, name: product.name, item: productUrl },
          ],
        }}
      />
      <main className="product-page">
        <div className="product-details-wrapper">
          <div className="product-breadcrumb-bar">
            <nav className="breadcrumb" aria-label="Breadcrumb">
              <Link href="/">Home</Link> <span className="sep">›</span>{" "}
              <Link href={`/shop?category=${encodeURIComponent(product.category)}`}>
                {product.category}
              </Link>{" "}
              <span className="sep">›</span> <span className="current">{product.name}</span>
            </nav>
          </div>
          <ProductGallery product={product} />
        </div>

        <section className="product-story-section">
          <div className="story-container">
            <div className="spotlight-feature-card">
              <div className="spotlight-media">
                <div className="media-inner-card">
                  <Image
                    src="/assets/images/hero_ingredients/oregano_2.webp"
                    alt="Pure Era Natural Herbs & Spices"
                    width={190}
                    height={160}
                    className="spotlight-main-img"
                  />
                  <div className="circle-tag tag-weight">
                    100%
                    <br />
                    Natural
                  </div>
                  <div className="circle-tag tag-purity">
                    Premium
                    <br />
                    Quality
                  </div>
                  <div className="circle-tag tag-price">
                    Freshness
                    <br />
                    Locked
                  </div>
                </div>
              </div>
              <div className="spotlight-content">
                <h2 className="spotlight-heading">
                  Naturally Better
                  <br />
                  Ingredients
                </h2>
                <p className="spotlight-body-text">
                  At PureEra, quality begins at the source. We carefully select premium ingredients
                  and use gentle processing techniques to retain their natural taste, aroma, and
                  essential goodness—without unnecessary additives.
                </p>
              </div>
            </div>

            <div className="spotlight-feature-card reverse-layout">
              <div className="spotlight-content">
                <h2 className="spotlight-heading">Pure Flavor in Every Sprinkle</h2>
                <p className="spotlight-body-text">
                  Whether you&apos;re seasoning pizza, enriching curries, preparing marinades, or
                  adding finishing touches to your favorite recipes, PureEra products deliver rich
                  flavor, consistent quality, and effortless convenience in every sprinkle.
                </p>
              </div>
              <div className="spotlight-media">
                <div className="multi-jar-display">
                  {spotlightJars.map((jar) => (
                    <Link
                      key={jar.label}
                      href={`/product/${jar.id}`}
                      className={jar.className}
                      aria-label={jar.label}
                    >
                      <Image
                        src={jar.image}
                        alt={jar.alt}
                        width={140}
                        height={190}
                      />
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="color-spec-tiles-section">
          <div className="tiles-container">
            <div className="spec-tile tile-lime">
              <h3 className="tile-title">Authentic Flavor</h3>
              <p className="tile-desc">
                Rich, authentic taste that enhances every recipe with natural goodness.
              </p>
            </div>
            <div className="spec-tile tile-green-medium">
              <h3 className="tile-title">Natural Aroma</h3>
              <p className="tile-desc">
                Carefully processed to preserve the natural aroma and freshness of every
                ingredient.
              </p>
            </div>
            <div className="spec-tile tile-green-dark">
              <h3 className="tile-title">Premium Quality</h3>
              <p className="tile-desc">
                Made from carefully selected ingredients that meet PureEra&apos;s quality
                standards.
              </p>
            </div>
            <div className="spec-tile tile-lime">
              <h3 className="tile-title">Clean Ingredients</h3>
              <p className="tile-desc">
                No artificial colors, preservatives, or unnecessary additives—just pure ingredients.
              </p>
            </div>
            <div className="spec-tile tile-green-medium">
              <h3 className="tile-title">Freshness Locked</h3>
              <p className="tile-desc">
                Airtight packaging helps preserve flavor, aroma, and freshness for longer.
              </p>
            </div>
            <div className="spec-tile tile-green-dark">
              <h3 className="tile-title">Everyday Convenience</h3>
              <p className="tile-desc">
                Ready-to-use products that save preparation time without compromising taste.
              </p>
            </div>
          </div>
        </section>

        <section className="pdetail-reviews-section" id="reviews-section">
          <div className="pdetail-reviews-container">
            <h2 className="pdetail-reviews-title">Customer Reviews &amp; Ratings</h2>
            <ReviewSubmission
              productId={product.id}
              averageRating={product.rating}
              reviews={reviews}
              totalReviews={product.reviewCount}
            />
          </div>
        </section>

        {related.length > 0 && (
          <section className="discover-more-section">
            <div className="discover-container">
              <div className="discover-header">
                <span className="discover-subtitle">DON&apos;T MISS OUT</span>
                <h2 className="discover-title">Discover More Flavors You&apos;ll Love</h2>
              </div>
              <div className="discover-grid">
                {related.slice(0, 4).map((item, idx) => {
                  const bgPalette = ["#FAF5EB", "#F7F8F0", "#FFF3F3", "#FFF5EE"];
                  const discountPct =
                    item.originalPrice && item.originalPrice > item.price
                      ? Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100)
                      : 0;
                  const swatchProducts = [
                    item,
                    related[(idx + 1) % related.length] ?? item,
                    related[(idx + 2) % related.length] ?? item,
                  ];
                  return (
                    <div className="discover-card" key={item.id}>
                      <Link
                        href={`/product/${item.id}`}
                        className="disc-image-box"
                        style={{ backgroundColor: bgPalette[idx % bgPalette.length] }}
                      >
                        {discountPct > 0 && <span className="disc-badge">-{discountPct}%</span>}
                        <Image
                          src={storefrontImagePath(item.image)}
                          alt={item.name}
                          width={240}
                          height={280}
                        />
                        {idx === 0 && <DealTimerBar />}
                      </Link>
                      <div className="disc-info">
                        <div className="star-rating" aria-label={`${item.rating.toFixed(1)} out of 5 stars`}>
                          ★★★★★
                        </div>
                        <h3 className="disc-name">
                          <Link href={`/product/${item.id}`}>
                            {item.name.replace(/\s*\([^)]*\)\s*$/, "")}
                          </Link>
                        </h3>
                        <div className="disc-price">
                          <span className="curr-p">₹{item.price.toFixed(2)}</span>
                          {item.originalPrice !== null && item.originalPrice > item.price && (
                            <span className="orig-p">₹{item.originalPrice.toFixed(2)}</span>
                          )}
                        </div>
                        <div className="disc-swatches">
                          {swatchProducts.map((swatchProduct, sIdx) => (
                            <Link
                              href={`/product/${swatchProduct.id}`}
                              className="swatch"
                              key={`${item.id}-sw-${sIdx}`}
                              aria-label={`View ${swatchProduct.name}`}
                            >
                              <Image
                                src={storefrontImagePath(swatchProduct.image)}
                                alt={swatchProduct.name}
                                width={28}
                                height={28}
                              />
                            </Link>
                          ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="discover-wave-bottom" aria-hidden="true">
              <svg viewBox="0 0 1440 120" preserveAspectRatio="none">
                <path
                  fill="#F8F6F0"
                  d="M0,40 C240,110 480,0 720,60 C960,120 1200,20 1440,70 L1440,120 L0,120 Z"
                />
              </svg>
            </div>
          </section>
        )}

        <CustomerReels />

        {related.length > 0 && (
          <section className="recently-viewed-section">
            <div className="recent-container">
              <h2 className="recent-title">Recently Viewed</h2>
              <div className="recent-grid">
                {(related.length >= 8 ? related.slice(4, 8) : related.slice(0, 4)).map((item) => (
                  <Link href={`/product/${item.id}`} className="recent-card" key={`recent-${item.id}`}>
                    <div className="recent-image-box">
                      <Image
                        src={storefrontImagePath(item.image)}
                        alt={item.name}
                        width={220}
                        height={220}
                      />
                    </div>
                    <h3 className="recent-name">{item.name}</h3>
                    <div className="recent-price">
                      <span className="r-curr">₹{item.price.toFixed(2)}</span>
                      {item.originalPrice !== null && item.originalPrice > item.price && (
                        <span className="r-orig">₹{item.originalPrice.toFixed(2)}</span>
                      )}
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}

        <section className="shop-cta-section">
          <div className="shop-cta-card">
            <div className="cta-floating-svg svg-1" aria-hidden="true">
              <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
            </div>
            <div className="cta-floating-svg svg-2" aria-hidden="true">
              <svg width="84" height="84" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="1.5">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="16" />
                <line x1="8" y1="12" x2="16" y2="12" />
              </svg>
            </div>
            <span className="cta-subtitle">READY TO SEASON?</span>
            <h2 className="cta-title">Don&apos;t Wait – Purchase Now!</h2>
            <p className="cta-desc">
              Experience the perfect mix of bold spices and fresh aroma with every jar of Pure Era.
              Whether you&apos;re cooking at home or creating gourmet dishes, there&apos;s a flavor
              waiting to brighten your kitchen.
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

