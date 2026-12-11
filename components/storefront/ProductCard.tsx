import Image from "next/image";
import Link from "next/link";
import type { CatalogProduct } from "@/lib/storefront";
import { storefrontImagePath } from "@/lib/storefront-images";
import { AddToCartIconBtn } from "./AddToCartIconBtn";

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
        <Link href={`/product/${product.id}`} aria-label={product.name}>
          <Image
            src={storefrontImagePath(product.image)}
            alt={`Pure Era ${product.name}`}
            width={280}
            height={280}
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 280px"
          />
        </Link>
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
