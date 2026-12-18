import Link from "next/link";
import type { CatalogProduct } from "@/lib/storefront";
import { AddToCartIconBtn } from "./AddToCartIconBtn";
import { ProductCardImage } from "./ProductCardImage";

export function ProductCard({ product }: { product: CatalogProduct }) {
  const hasDiscount = product.originalPrice > product.price;
  return (
    <article
      className="product-card amazon-style-card"
      data-category={product.category}
      data-name={product.name}
      data-price={product.price}
    >
      <div className="card-image-box" style={{ backgroundColor: "#FFFFFF" }}>
        <span className="badge-discount">
          {hasDiscount
            ? `-${Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%`
            : product.badge ?? "100% PURE"}
        </span>
        <ProductCardImage
          href={`/product/${product.id}`}
          name={product.name}
          mainImage={product.image}
          galleryImages={product.galleryImages ?? []}
        />
      </div>
      <div className="card-info">
        <div className="star-rating" aria-label={`${product.rating} out of 5 stars`}>
          {"★".repeat(Math.max(0, Math.min(5, Math.round(product.rating))))}
          <span className="rating-count">({product.reviewCount})</span>
        </div>
        <h3 className="product-name">
          <Link href={`/product/${product.id}`} style={{ color: "inherit", textDecoration: "none" }}>
            {product.name}
          </Link>
        </h3>
        <div className="product-price">
          <span className="current-price">₹{product.price.toFixed(2)}</span>
          {hasDiscount && (
            <span className="original-price">₹{product.originalPrice.toFixed(2)}</span>
          )}
        </div>
        <div className="card-actions-row">
          <Link href={`/product/${product.id}`} className="btn-card-buy">
            Buy Now
          </Link>
          <AddToCartIconBtn productId={product.id} />
        </div>
      </div>
    </article>
  );
}
