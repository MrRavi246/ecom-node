"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { ProductDetails } from "@/lib/storefront";
import { storefrontImagePath } from "@/lib/storefront-images";

function parseVariantImages(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return value
      .split(/[\r\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
}

export function ProductGallery({ product }: { product: ProductDetails }) {
  const router = useRouter();
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(
    product.variants[0]?.id ?? null,
  );
  const selectedVariant =
    product.variants.find((variant) => variant.id === selectedVariantId) ?? null;

  const images = useMemo(() => {
    const variantImages = parseVariantImages(selectedVariant?.images ?? null);
    const seen = new Set<string>();
    const result: string[] = [];
    for (const raw of [
      selectedVariant?.image,
      ...variantImages,
      ...product.galleryImages,
      product.image,
    ]) {
      if (!raw) continue;
      const normalized = storefrontImagePath(raw);
      if (seen.has(normalized)) continue;
      seen.add(normalized);
      result.push(raw);
    }
    return result;
  }, [product.galleryImages, product.image, selectedVariant]);

  const [activeImage, setActiveImage] = useState(images[0] ?? product.image);
  const currentImage = images.includes(activeImage) ? activeImage : (images[0] ?? product.image);
  const currentIndex = Math.max(0, images.indexOf(currentImage));

  const currentPrice = selectedVariant?.price ?? product.price;
  const originalPrice = selectedVariant?.originalPrice ?? product.originalPrice;
  const isOutOfStock = product.stockStatus.toLowerCase().includes("out");

  const [qty, setQty] = useState(1);
  const [adding, setAdding] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);

  useEffect(() => {
    const resetPending = () => {
      setAdding(false);
      setBuyingNow(false);
    };
    window.addEventListener("pageshow", resetPending);
    return () => window.removeEventListener("pageshow", resetPending);
  }, []);
  const [cartError, setCartError] = useState<string | null>(null);
  const [savingWishlist, setSavingWishlist] = useState(false);
  const [wishlistMessage, setWishlistMessage] = useState<string | null>(null);
  const [wishlistNeedsLogin, setWishlistNeedsLogin] = useState(false);
  const [openAccordions, setOpenAccordions] = useState<Record<number, boolean>>({ 0: true });

  const isGarlicFlakes = product.name.toLowerCase().includes("garlic");
  const bulkOffers = isGarlicFlakes
    ? [
        { qty: 2, pct: 15, text: "Buy 2 at 15% Off" },
        { qty: 3, pct: 20, text: "Buy 3 at 20% Off" },
      ]
    : [
        { qty: 2, pct: 15, text: "Buy 2 at 15% Off" },
        { qty: 3, pct: 25, text: "Buy 3 at 25% Off" },
        { qty: 5, pct: 30, text: "Buy 5 at 30% Off" },
      ];

  function stepImage(delta: number) {
    if (images.length <= 1) return;
    const nextIdx = (currentIndex + delta + images.length) % images.length;
    const nextImg = images[nextIdx];
    if (nextImg) setActiveImage(nextImg);
  }

  async function addToCart(quantityOverride?: number, goToCheckout = false) {
    if (goToCheckout) setBuyingNow(true);
    else setAdding(true);
    setCartError(null);
    try {
      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add",
          productId: product.id,
          variantId: selectedVariant?.id ?? null,
          quantity: quantityOverride ?? qty,
        }),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(result.error ?? "This product could not be added");
      router.push(goToCheckout ? "/checkout" : "/cart");
    } catch (error) {
      setCartError(error instanceof Error ? error.message : "This product could not be added");
    } finally {
      setAdding(false);
      setBuyingNow(false);
    }
  }

  async function addToWishlist() {
    setSavingWishlist(true);
    setWishlistMessage(null);
    setWishlistNeedsLogin(false);
    try {
      const response = await fetch("/api/profile/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "add", productId: product.id }),
      });
      const result = (await response.json()) as { message?: string; error?: string };
      if (response.status === 401) {
        setWishlistNeedsLogin(true);
        setWishlistMessage("Sign in to save this product to your wishlist.");
      } else if (!response.ok) {
        throw new Error(result.error ?? "This product could not be saved");
      } else {
        setWishlistMessage(result.message ?? "Product added to your wishlist.");
      }
    } catch (error) {
      setWishlistMessage(error instanceof Error ? error.message : "This product could not be saved");
    } finally {
      setSavingWishlist(false);
    }
  }

  const accordions = [
    {
      title: "Product Features & Overview",
      items: [
        product.shortDescription,
        product.fullDescription,
        "Sourced directly from authentic Indian farms and carefully processed to retain natural aroma and essential oils.",
        "Sealed in food-grade, airtight packaging with a fresh lock seal to preserve aroma and freshness.",
      ].filter((v): v is string => Boolean(v && v.trim())),
    },
    ...(product.ingredients
      ? [
          {
            title: "Ingredients",
            items: [
              ...product.ingredients
                .split(/[,;\n]+/)
                .map((s) => s.trim())
                .filter(Boolean),
              "Zero added salt, zero synthetic preservatives, zero MSG.",
            ],
          },
        ]
      : []),
    ...(product.usageInstructions || product.shelfLife
      ? [
          {
            title: "How to Use & Shelf Life",
            items: [
              ...(product.usageInstructions ? [product.usageInstructions] : []),
              ...(product.shelfLife ? [`Shelf Life: ${product.shelfLife}`] : []),
            ],
          },
        ]
      : []),
    {
      title: "Why You'll Love It",
      items: product.whyLoveIt
        ? product.whyLoveIt
            .split(/[\n,]+/)
            .map((s) => s.trim())
            .filter(Boolean)
        : [
            "Energizing flavor profile that brings restaurant-style authentic taste to everyday dishes.",
            "100% natural pure ingredients with zero adulteration or harmful additives.",
            "Packed in reusable, ergonomic packaging for easy sprinkling and cooking convenience.",
          ],
    },
  ];

  const isZiplockSelected = (selectedVariant?.unitSize ?? "")
    .toLowerCase()
    .match(/pouch|ziplock/);

  return (
    <div className="product-main-grid">
      <div className="product-gallery-col">
        <div className="product-gallery-card">
          {images.length > 1 && (
            <button
              type="button"
              className="gallery-nav-btn prev-img-btn"
              aria-label="Previous Image"
              onClick={() => stepImage(-1)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
          )}

          <div className="main-image-display">
            <Image
              src={storefrontImagePath(currentImage)}
              alt={`Pure Era ${product.name}`}
              width={560}
              height={560}
              priority
              sizes="(max-width: 760px) 100vw, 560px"
            />
          </div>

          {images.length > 1 && (
            <button
              type="button"
              className="gallery-nav-btn next-img-btn"
              aria-label="Next Image"
              onClick={() => stepImage(1)}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          )}

          <div className="gallery-spec-badge badge-top-left">
            <span className="badge-dot">●</span> 100% Organic
          </div>
          <div className="gallery-spec-badge badge-bottom-right">
            {selectedVariant?.unitSize ?? "Pure & Natural"}
          </div>
        </div>

        {images.length > 1 && (
          <div className="gallery-thumbnails-strip">
            {images.map((image) => (
              <button
                type="button"
                key={image}
                className={`thumb-item${currentImage === image ? " active" : ""}`}
                onClick={() => setActiveImage(image)}
                aria-label={`View another ${product.name} image`}
                aria-pressed={currentImage === image}
              >
                <Image
                  src={storefrontImagePath(image)}
                  alt=""
                  width={72}
                  height={72}
                  loading="lazy"
                />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="product-info-col">
        <h1 className="pdetail-title">{product.name}</h1>

        <div className="pdetail-rating-row">
          <div className="star-stars" aria-hidden="true">
            ★★★★★
          </div>
          <span className="rating-text">
            {product.rating.toFixed(1)} out of 5 ({product.reviewCount} reviews)
          </span>
        </div>

        <div className="pdetail-price-row">
          <span className="pdetail-current-price">₹{currentPrice.toFixed(2)}</span>
          {originalPrice !== null && originalPrice > currentPrice && (
            <span className="pdetail-original-price">₹{originalPrice.toFixed(2)}</span>
          )}
          <span className="pdetail-save-badge">{product.badge ?? "100% PURE"}</span>
        </div>

        {product.shortDescription && (
          <p className="pdetail-short-desc">{product.shortDescription}</p>
        )}

        {product.variants.length > 0 && (
          <div className="pdetail-option-group">
            <label className="option-label">Select Packaging &amp; Size:</label>
            <div className="option-pills" id="variantPillsGroup">
              {product.variants.map((variant) => (
                <button
                  type="button"
                  key={variant.id}
                  className={`unit-pill${selectedVariantId === variant.id ? " active" : ""}`}
                  onClick={() => {
                    setSelectedVariantId(variant.id);
                    setActiveImage(variant.image ?? product.image);
                  }}
                >
                  {variant.unitSize} — ₹{variant.price.toFixed(0)}
                </button>
              ))}
            </div>
            {isZiplockSelected && (
              <div
                style={{
                  display: "flex",
                  marginTop: "12px",
                  padding: "10px 16px",
                  background: "#FEF3C7",
                  border: "1.5px dashed #D97706",
                  borderRadius: "12px",
                  fontSize: "13px",
                  color: "#92400E",
                  alignItems: "center",
                  gap: "8px",
                }}
              >
                <span style={{ fontSize: "18px" }}>🎁</span>
                <span>
                  <strong>Special Ziplock Bonus:</strong> Selecting this Ziplock Pouch includes a
                  complimentary <strong>4g Trial Bottle Sample</strong>!
                </span>
              </div>
            )}
          </div>
        )}

        <div className="pdetail-stock-status">
          <span className="stock-dot" />{" "}
          {isOutOfStock ? "Currently out of stock" : "In stock (Ready to dispatch)"}
        </div>

        <div className="pdetail-actions-row">
          <div className="qty-stepper">
            <button
              type="button"
              className="qty-btn minus"
              aria-label="Decrease quantity"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
            >
              -
            </button>
            <input
              type="number"
              value={qty}
              min={1}
              max={99}
              aria-label="Quantity"
              onChange={(e) => setQty(Math.max(1, Math.min(99, Number(e.target.value) || 1)))}
            />
            <button
              type="button"
              className="qty-btn plus"
              aria-label="Increase quantity"
              onClick={() => setQty((q) => Math.min(99, q + 1))}
            >
              +
            </button>
          </div>
          <button
            type="button"
            className="btn-add-to-cart"
            disabled={adding || buyingNow || isOutOfStock}
            onClick={() => void addToCart(qty, false)}
          >
            {adding ? "Adding…" : "Add to cart"}
          </button>
        </div>

        <button
          type="button"
          className="btn-buy-now"
          disabled={adding || buyingNow || isOutOfStock}
          onClick={() => void addToCart(qty, true)}
        >
          {buyingNow ? "Redirecting…" : "Buy it now"}
        </button>

        {cartError && (
          <p role="alert" style={{ color: "#991B1B", fontWeight: 600, marginTop: "8px" }}>
            {cartError}
          </p>
        )}

        <div className="pdetail-meta-actions" style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <button
            type="button"
            className="meta-action-btn"
            onClick={() => void addToWishlist()}
            disabled={savingWishlist}
          >
            {savingWishlist ? "Saving…" : "♡ Add to Wishlist"}
          </button>
          <a className="meta-action-btn" href="#reviews-section" style={{ textDecoration: "none" }}>
            ★ Read Reviews
          </a>
        </div>

        {wishlistMessage && (
          <div className="pdetail-wishlist-notice" role="status">
            <span>{wishlistMessage}</span>
            {wishlistNeedsLogin && (
              <Link
                className="pdetail-wishlist-signin"
                href={`/login?next=${encodeURIComponent(`/product/${product.id}`)}`}
              >
                Sign in
              </Link>
            )}
          </div>
        )}

        <div className="pdetail-shipping-tracker">
          <div className="tracker-steps">
            <div className="tracker-step step-done">
              <div className="step-icon">🛒</div>
              <span className="step-date">Today</span>
              <span className="step-label">Order Placed</span>
            </div>
            <div className="tracker-line line-active" />
            <div className="tracker-step step-active">
              <div className="step-icon">🚚</div>
              <span className="step-date">Tomorrow</span>
              <span className="step-label">Order Shipped</span>
            </div>
            <div className="tracker-line" />
            <div className="tracker-step">
              <div className="step-icon">📦</div>
              <span className="step-date">2-3 Days</span>
              <span className="step-label">Estimated Delivery</span>
            </div>
          </div>
          <div className="tracker-notice">
            🕒 Fast dispatch across India. Expected delivery in 2–3 business days.
          </div>
        </div>

        <div className="pdetail-bulk-offers">
          <h3 className="offers-title">Buy More, Save More!</h3>
          <div className="bulk-pills-stack">
            {bulkOffers.map((bo) => (
              <button
                type="button"
                key={bo.qty}
                className="bulk-pill"
                disabled={adding || buyingNow || isOutOfStock}
                onClick={() => {
                  setQty(bo.qty);
                  void addToCart(bo.qty, false);
                }}
              >
                {bo.text}
              </button>
            ))}
          </div>
        </div>

        <div className="pdetail-accordions-group">
          {accordions.map((acc, idx) => {
            const isOpen = Boolean(openAccordions[idx]);
            return (
              <div className={`paccordion-item${isOpen ? " open" : ""}`} key={acc.title}>
                <button
                  type="button"
                  className="paccordion-header"
                  onClick={() =>
                    setOpenAccordions((prev) => ({ ...prev, [idx]: !prev[idx] }))
                  }
                >
                  <span>{acc.title}</span>
                  <span className="paccordion-icon">{isOpen ? "▴" : "▾"}</span>
                </button>
                {isOpen && (
                  <div className="paccordion-body">
                    <ul className="paccordion-list">
                      {acc.items.map((item, i) => (
                        <li key={i}>{item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
