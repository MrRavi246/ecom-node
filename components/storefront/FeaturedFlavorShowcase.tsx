"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { CatalogProduct } from "@/lib/storefront";
import { storefrontImagePath } from "@/lib/storefront-images";

export function FeaturedFlavorShowcase({
  products,
}: {
  products: CatalogProduct[];
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  if (!products.length) return null;

  const product = products[activeIndex % products.length];
  if (!product) return null;
  const step = (direction: number) =>
    setActiveIndex((current) => (current + direction + products.length) % products.length);

  return (
    <div className="flavor-showcase-wrapper">
      <section className="flavor-showcase-section" id="flavor-showcase">
        <div className="flavor-showcase-container">
          <div className="flavor-col flavor-left">
            <span className="flavor-badge">✦ PureEra Signature</span>
            <span className="flavor-tagline">Premium {product.category}</span>
            <h2 className="flavor-main-title">{product.name}</h2>
            <Link href={`/product/${product.id}`} className="btn-flavor-cta">
              Shop Now
            </Link>
          </div>
          <div className="flavor-col flavor-center">
            <button
              type="button"
              className="flavor-nav-btn flavor-prev-btn"
              aria-label="Previous product"
              onClick={() => step(-1)}
            >
              <span aria-hidden="true">‹</span>
            </button>
            <div className="flavor-jar-display">
              <Link href={`/product/${product.id}`} aria-label={`View ${product.name}`}>
                <Image
                  src={storefrontImagePath(product.image)}
                  alt={`Pure Era ${product.name}`}
                  width={460}
                  height={520}
                  loading="lazy"
                  sizes="(max-width: 760px) 80vw, 460px"
                />
              </Link>
            </div>
            <button
              type="button"
              className="flavor-nav-btn flavor-next-btn"
              aria-label="Next product"
              onClick={() => step(1)}
            >
              <span aria-hidden="true">›</span>
            </button>
            <div className="flavor-center-meta">
              <span className="flavor-counter">
                {String(activeIndex + 1).padStart(2, "0")} /{" "}
                {String(products.length).padStart(2, "0")}
              </span>
              <h3 className="flavor-subtitle">{product.name}</h3>
            </div>
          </div>
          <div className="flavor-col flavor-right">
            <div className="flavor-spec-item">
              <span className="spec-label">CATEGORY</span>
              <h4 className="spec-value">{product.category}</h4>
            </div>
            <div className="flavor-spec-item">
              <span className="spec-label">PURITY</span>
              <h4 className="spec-value">100% Natural</h4>
            </div>
            <div className="flavor-spec-item">
              <span className="spec-label">RATING</span>
              <h4 className="spec-value">
                {product.rating.toFixed(1)} / 5 ({product.reviewCount} reviews)
              </h4>
            </div>
            <div className="flavor-spec-item">
              <span className="spec-label">STOCK</span>
              <h4 className="spec-value">
                {product.stockStatus.toLowerCase().includes("out")
                  ? "Currently unavailable"
                  : "Available"}
              </h4>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

