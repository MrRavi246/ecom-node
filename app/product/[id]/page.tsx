import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { JsonLd } from "@/components/storefront/JsonLd";
import { ProductCard } from "@/components/storefront/ProductCard";
import { ProductGallery } from "@/components/storefront/ProductGallery";
import { ReviewSubmission } from "@/components/storefront/ReviewSubmission";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import {
  getProductDetails,
  getProductReviews,
  getRelatedProducts,
  getSchemaPriceValidUntil,
} from "@/lib/storefront";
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

  const [reviews, related, priceValidUntil] = await Promise.all([
    getProductReviews(product.id),
    getRelatedProducts(product.id),
    getSchemaPriceValidUntil(),
  ]);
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
      <main className="product-details-wrapper product-page">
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
        <section className="pdetail-reviews-section" id="reviews-section">
          <h2 className="pdetail-reviews-title">Customer Reviews &amp; Ratings</h2>
          <ReviewSubmission
            productId={product.id}
            reviews={reviews}
            totalReviews={product.reviewCount}
          />
        </section>
        {related.length > 0 && (
          <section className="storefront-product-section">
            <h2 className="storefront-section-heading">Pairs well with</h2>
            <div className="products-grid">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </section>
        )}
      </main>
    </SiteFrame>
  );
}

