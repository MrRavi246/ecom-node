"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { formatRupees } from "@/services/checkout/money";
import { storefrontImagePath } from "@/lib/storefront-images";

export type CartItemView = {
  productId: number;
  variantId: number | null;
  name: string;
  category: string;
  unitSize: string;
  imagePath: string;
  quantity: number;
  unitPricePaise: number;
  originalUnitPricePaise: number;
  discountPercent: number;
  lineTotalPaise: number;
};

export type CartSummary = {
  items: CartItemView[];
  subtotalPaise: number;
  shippingPaise: number;
  couponDiscountPaise: number;
  couponCode: string | null;
  couponError: string | null;
  loyaltyDiscountPaise: number;
  loyaltyPoints: number;
  loyaltyBalance: number;
  loyaltyError: string | null;
  totalPaise: number;
  quantity: number;
};

type CartResponse = CartSummary & {
  error?: string;
  adjustments?: { couponCode: string | null; loyaltyPoints: number };
};

type Recommendation = {
  id: number;
  name: string;
  price: string;
  image: string;
  variantId: number | null;
};

async function requestJson(
  url: string,
  method: "GET" | "POST",
  body?: unknown,
): Promise<CartResponse> {
  const init: RequestInit = {
    method,
    cache: "no-store",
  };
  if (method === "POST") {
    init.headers = { "Content-Type": "application/json" };
    init.body = JSON.stringify(body);
  }
  const response = await fetch(url, init);
  const payload = (await response.json()) as CartResponse;
  if (!response.ok) throw new Error(payload.error ?? "The cart could not be updated");
  return payload;
}

export function CartClient({
  initialSummary,
  loggedIn,
  initialError,
  recommendations,
}: {
  initialSummary: CartSummary;
  loggedIn: boolean;
  initialError: string | null;
  recommendations: Recommendation[];
}) {
  const [summary, setSummary] = useState(initialSummary);
  const [couponCode, setCouponCode] = useState(initialSummary.couponCode ?? "");
  const [points, setPoints] = useState(String(initialSummary.loyaltyPoints || ""));
  const [error, setError] = useState(initialError);
  const [busy, setBusy] = useState(false);

  async function mutateCart(body: {
    action: string;
    productId?: number;
    variantId?: number | null;
    quantity?: number;
  }) {
    const previous = summary;
    setError(null);

    if (body.action === "update" && typeof body.productId === "number" && typeof body.quantity === "number") {
      const nextQty = Math.max(1, Math.min(99, body.quantity));
      setSummary((current) => {
        const items = current.items.map((item) => {
          if (item.productId !== body.productId || item.variantId !== (body.variantId ?? null)) {
            return item;
          }
          const lineTotalPaise = item.unitPricePaise * nextQty;
          return { ...item, quantity: nextQty, lineTotalPaise };
        });
        const subtotalPaise = items.reduce((sum, item) => sum + item.lineTotalPaise, 0);
        const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
        const shippingPaise = subtotalPaise > 0 && subtotalPaise < 24_900 ? current.shippingPaise : 0;
        const totalPaise = Math.max(
          0,
          subtotalPaise + shippingPaise - current.couponDiscountPaise - current.loyaltyDiscountPaise,
        );
        return { ...current, items, subtotalPaise, shippingPaise, totalPaise, quantity };
      });
    } else if (body.action === "remove" && typeof body.productId === "number") {
      setSummary((current) => {
        const items = current.items.filter(
          (item) => !(item.productId === body.productId && item.variantId === (body.variantId ?? null)),
        );
        const subtotalPaise = items.reduce((sum, item) => sum + item.lineTotalPaise, 0);
        const quantity = items.reduce((sum, item) => sum + item.quantity, 0);
        const totalPaise = Math.max(
          0,
          subtotalPaise + (items.length ? current.shippingPaise : 0) - current.couponDiscountPaise - current.loyaltyDiscountPaise,
        );
        return { ...current, items, subtotalPaise, totalPaise, quantity };
      });
    } else {
      setBusy(true);
    }

    try {
      const result = await requestJson("/api/cart", "POST", body);
      setSummary(result);
      setCouponCode(result.couponCode ?? "");
      setPoints(String(result.loyaltyPoints || ""));
    } catch (requestError) {
      setSummary(previous);
      setError(requestError instanceof Error ? requestError.message : "The cart could not be updated");
    } finally {
      setBusy(false);
    }
  }

  async function adjust(body: unknown) {
    setBusy(true);
    setError(null);
    try {
      await requestJson("/api/cart/adjustments", "POST", body);
      const refreshed = await requestJson("/api/cart", "GET");
      setSummary(refreshed);
      setCouponCode(refreshed.couponCode ?? "");
      setPoints(String(refreshed.loyaltyPoints || ""));
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The adjustment could not be applied");
    } finally {
      setBusy(false);
    }
  }

  const neededForShipping = Math.max(0, 24_900 - summary.subtotalPaise);
  const shippingProgress = Math.min(100, Math.round((summary.subtotalPaise / 24_900) * 100));

  return (
    <main className="cart-page">
      <section className="cart-hero-section">
        <div className="cart-hero-container">
          <div className="cart-breadcrumb">
            <Link href="/">Home</Link> <span className="sep">›</span>{" "}
            <span className="current">Shopping Cart</span>
          </div>
          <h1 className="cart-page-title">
            Your Shopping Cart{" "}
            <span className="cart-count-badge">{summary.quantity} Items</span>
          </h1>
        </div>
      </section>

      <section className="cart-main-section">
        <div className="cart-main-container" style={{ alignItems: "start" }}>
          <div className="cart-items-col">
            {error && <p role="alert" className="coupon-alert-banner alert-error">{error}</p>}
            <div className="free-shipping-card">
              <div className="fs-text">
                <div className="fs-info-wrap">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <rect x="1" y="3" width="15" height="13" />
                    <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                    <circle cx="5.5" cy="18.5" r="2.5" />
                    <circle cx="18.5" cy="18.5" r="2.5" />
                  </svg>
                  {neededForShipping > 0 ? (
                    <span>
                      Add <strong>{formatRupees(neededForShipping)}</strong> more to unlock{" "}
                      <strong>FREE Shipping!</strong>
                    </span>
                  ) : (
                    <span>Congratulations! You unlocked <strong>FREE Shipping!</strong></span>
                  )}
                </div>
                <span className="fs-percent">{shippingProgress}%</span>
              </div>
              <div className="fs-bar-track">
                <div className="fs-bar-fill" style={{ width: `${shippingProgress}%` }} />
              </div>
            </div>

            <div className="cart-table-wrapper">
              {summary.items.length > 0 ? (
                <table className="cart-table">
                  <thead>
                    <tr>
                      <th>Product</th><th>Price</th><th>Quantity</th><th>Subtotal</th><th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {summary.items.map((item) => (
                      <tr className="cart-item-row" key={`${item.productId}:${item.variantId ?? "base"}`}>
                        <td className="product-cell" data-label="Product">
                          <div className="cart-product-info">
                            <Link
                              href={`/product/${item.productId}`}
                              className="cprod-img-box"
                              style={{ backgroundColor: "#FAF2E8", textDecoration: "none" }}
                              aria-label={`View ${item.name}`}
                            >
                              <Image
                                src={storefrontImagePath(item.imagePath)}
                                alt={item.name}
                                width={80}
                                height={80}
                                loading="lazy"
                              />
                            </Link>
                            <div className="cprod-details">
                              <h3 className="cprod-name"><Link href={`/product/${item.productId}`}>{item.name}</Link></h3>
                              <span className="cprod-meta">Size: {item.unitSize}</span>
                              {item.discountPercent > 0 && (
                                <span style={{ display: "inline-block", background: "#DCFCE7", color: "#15803D", fontSize: 11, fontWeight: 800, padding: "2px 8px", borderRadius: 10, marginLeft: 6 }}>
                                  {item.discountPercent}% Bulk Off
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="price-cell" data-label="Price">
                          {item.discountPercent > 0 && (
                            <span style={{ textDecoration: "line-through", color: "#94A3B8", fontSize: 12, marginRight: 4 }}>
                              {formatRupees(item.originalUnitPricePaise)}
                            </span>
                          )}
                          <span style={{ color: "#00703C", fontWeight: 800 }}>{formatRupees(item.unitPricePaise)}</span>
                        </td>
                        <td className="qty-cell" data-label="Quantity">
                          <div className="cart-stepper" style={{ display: "inline-flex" }}>
                            <button
                              className="cart-step-btn minus-btn"
                              type="button"
                              aria-label={`Decrease ${item.name} quantity`}
                              disabled={busy}
                              onClick={() => mutateCart(
                                item.quantity === 1
                                  ? { action: "remove", productId: item.productId, variantId: item.variantId }
                                  : { action: "update", productId: item.productId, variantId: item.variantId, quantity: item.quantity - 1 },
                              )}
                            >−</button>
                            <input className="cart-qty-input" type="number" value={item.quantity} readOnly aria-label={`${item.name} quantity`} />
                            <button
                              className="cart-step-btn plus-btn"
                              type="button"
                              aria-label={`Increase ${item.name} quantity`}
                              disabled={busy || item.quantity >= 99}
                              onClick={() => mutateCart({ action: "update", productId: item.productId, variantId: item.variantId, quantity: item.quantity + 1 })}
                            >+</button>
                          </div>
                        </td>
                        <td className="subtotal-cell" data-label="Subtotal">{formatRupees(item.lineTotalPaise)}</td>
                        <td className="action-cell" data-label="Action">
                          <button
                            className="cart-remove-btn"
                            type="button"
                            title="Remove Item"
                            aria-label={`Remove ${item.name}`}
                            disabled={busy}
                            style={{ display: "inline-flex", alignItems: "center", color: "#DC2626" }}
                            onClick={() => mutateCart({ action: "remove", productId: item.productId, variantId: item.variantId })}
                          >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div style={{ textAlign: "center", padding: "30px 20px" }}>
                  <div style={{ width: 64, height: 64, background: "#F0FDF4", color: "#00703C", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                      <line x1="3" y1="6" x2="21" y2="6" />
                      <path d="M16 10a4 4 0 0 1-8 0" />
                    </svg>
                  </div>
                  <h3 style={{ fontFamily: "var(--font-heading)", fontSize: 22, color: "#1A241E", marginBottom: 6 }}>
                    {initialError ? "Cart unavailable" : "Your Shopping Cart is Empty"}
                  </h3>
                  <p style={{ color: "#64748B", fontSize: 14, marginBottom: 20 }}>
                    {initialError ?? "Looks like you haven't added any spices yet. Check out our recommendations below!"}
                  </p>
                  <Link href="/shop" style={{ display: "inline-block", background: "#00703C", color: "#FFFFFF", fontFamily: "var(--font-heading)", fontSize: 14, fontWeight: 800, padding: "12px 28px", borderRadius: 24, textDecoration: "none" }}>
                    Browse All Spices →
                  </Link>
                  {initialError && (
                    <button
                      type="button"
                      className="btn-continue-shop"
                      style={{ marginLeft: 10 }}
                      disabled={busy}
                      onClick={() => mutateCart({ action: "clear" })}
                    >Reset Cart</button>
                  )}
                </div>
              )}
            </div>

            {recommendations.length > 0 && (
              <div className="cart-rec-box">
                <h3 className="cart-rec-title">Recommended Spices for You</h3>
                <div className="cart-rec-grid">
                  {recommendations.map((product) => (
                    <div className="cart-rec-card" key={product.id}>
                      <Link
                        href={`/product/${product.id}`}
                        aria-label={`View ${product.name}`}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "inherit",
                          flex: 1,
                          minWidth: 0,
                          textDecoration: "none",
                          color: "inherit",
                        }}
                      >
                        <Image
                          src={storefrontImagePath(product.image)}
                          alt={product.name}
                          width={50}
                          height={50}
                          loading="lazy"
                          className="cart-rec-img"
                        />
                        <div className="cart-rec-info">
                          <h4 className="cart-rec-name">{product.name}</h4>
                          <div className="cart-rec-price">{product.price}</div>
                        </div>
                      </Link>
                      <button
                        className="btn-cart-rec-add"
                        type="button"
                        disabled={busy}
                        onClick={() => mutateCart({ action: "add", productId: product.id, variantId: product.variantId, quantity: 1 })}
                      >+ Add</button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="cart-actions-bar">
              <div className="cart-coupon-box">
                <input
                  type="text"
                  placeholder="Have a coupon? (e.g. WELCOME10)"
                  value={couponCode}
                  onChange={(event) => setCouponCode(event.target.value)}
                  aria-label="Promo code"
                  disabled={!loggedIn || busy}
                />
                <button
                  type="button"
                  className="btn-apply-coupon"
                  disabled={!loggedIn || busy || !couponCode.trim()}
                  onClick={() => adjust({ action: "coupon", code: couponCode })}
                >Apply</button>
              </div>
              {!loggedIn && (
                <p className="cart-signin-note">
                  <Link href="/login?next=%2Fcart">Sign in</Link> to apply coupons or Pure Points.
                </p>
              )}
              {summary.couponCode && summary.couponDiscountPaise > 0 && (
                <div className="applied-coupon-box" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: "100%", background: "#F0FDF4", border: "1px solid #BBF7D0", padding: "12px 18px", borderRadius: 14 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#166534", fontWeight: 800, fontSize: 14 }}>
                    <span style={{ background: "#00703C", color: "#FFF", width: 24, height: 24, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 12 }}>✓</span>
                    <span>Coupon <strong>{summary.couponCode}</strong> applied • You save {formatRupees(summary.couponDiscountPaise)}</span>
                  </div>
                  <button type="button" onClick={() => adjust({ action: "clear-coupon" })} disabled={busy} style={{ background: "#FEE2E2", color: "#991B1B", fontWeight: 800, fontSize: 12, padding: "6px 14px", borderRadius: 12, border: "none", cursor: "pointer" }}>Remove Coupon</button>
                </div>
              )}
              {summary.couponError && <p role="status" className="coupon-alert-banner alert-error" style={{ width: "100%", marginBottom: 0 }}>{summary.couponError}</p>}
              <div className="cart-action-btns">
                <Link href="/shop" className="btn-continue-shop">Continue Shopping</Link>
                {summary.items.length > 0 && (
                  <button type="button" className="btn-continue-shop" disabled={busy} onClick={() => mutateCart({ action: "clear" })}>
                    Clear Cart
                  </button>
                )}
              </div>
            </div>
          </div>

          <aside className="cart-summary-col">
            <div className="order-summary-card">
              <h2 className="summary-title">Order Summary</h2>
              <div className="summary-line"><span>Subtotal</span><strong>{formatRupees(summary.subtotalPaise)}</strong></div>
              {summary.couponDiscountPaise > 0 && (
                <div className="summary-line discount-line"><span>Coupon ({summary.couponCode})</span><strong>−{formatRupees(summary.couponDiscountPaise)}</strong></div>
              )}
              {summary.loyaltyDiscountPaise > 0 && (
                <div className="summary-line discount-line"><span>Pure Points ({summary.loyaltyPoints} pts)</span><strong>−{formatRupees(summary.loyaltyDiscountPaise)}</strong></div>
              )}
              <div className="summary-line"><span>Estimated Shipping</span><strong>{summary.shippingPaise ? formatRupees(summary.shippingPaise) : "FREE"}</strong></div>
              <div style={{ fontSize: 11, color: "#64748B", marginTop: -6, marginBottom: 8 }}>
                Free shipping above ₹249. Additional ₹50 fee applies for COD.
              </div>
              <div className="summary-total-line"><span>Grand Total</span><strong className="total-price">{formatRupees(summary.totalPaise)}</strong></div>
              {loggedIn && (
                <div style={{ background: "#FFF8EE", border: "1px solid #F8D7C2", borderRadius: 16, padding: 16, margin: "16px 0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <strong style={{ fontFamily: "var(--font-heading)", fontSize: 15, color: "#9A3412" }}>Pure Era Circle</strong>
                    <span style={{ fontSize: 12, fontWeight: 800, color: "#1A241E", background: "#FFF", border: "1px solid #F2C9B7", padding: "4px 10px", borderRadius: 999 }}>{summary.loyaltyBalance.toLocaleString("en-IN")} Pure Points</span>
                  </div>
                  {summary.loyaltyPoints > 0 ? (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "#F0FDF4", border: "1px solid #BBF7D0", padding: "10px 14px", borderRadius: 12, fontSize: 13, fontWeight: 700, color: "#166534" }}>
                      <span>Redeemed <strong>{summary.loyaltyPoints} pts</strong> (−{formatRupees(summary.loyaltyDiscountPaise)})</span>
                      <button type="button" onClick={() => adjust({ action: "clear-points" })} disabled={busy} style={{ background: "none", border: "none", color: "#DC2626", fontSize: 12, fontWeight: 700, cursor: "pointer" }}>Remove</button>
                    </div>
                  ) : summary.loyaltyBalance > 0 ? (
                    <div style={{ display: "flex", gap: 8 }}>
                      <input
                        type="number"
                        min="1"
                        max={summary.loyaltyBalance}
                        value={points}
                        onChange={(event) => setPoints(event.target.value)}
                        aria-label="Pure Points to redeem"
                        disabled={busy}
                        style={{ width: "100%", padding: "9px 12px", border: "1px solid #F2C9B7", borderRadius: 12, fontSize: 13 }}
                      />
                      <button
                        type="button"
                        disabled={busy || !Number(points)}
                        onClick={() => adjust({ action: "points", points: Number(points) })}
                        style={{ background: "#00703C", color: "#FFF", border: "none", padding: "9px 16px", borderRadius: 12, fontWeight: 800, fontSize: 13, cursor: "pointer", whiteSpace: "nowrap" }}
                      >Use Points</button>
                    </div>
                  ) : <p style={{ margin: 0, fontSize: 12, color: "#64748B" }}>Earn Pure Points on completed orders.</p>}
                  {summary.loyaltyError && <p role="status" style={{ margin: "6px 0 0", fontSize: 12, color: "#991B1B" }}>{summary.loyaltyError}</p>}
                </div>
              )}
              {summary.items.length > 0 && (
                loggedIn ? (
                  <Link href="/checkout" className="btn-checkout-proceed" style={{ textDecoration: "none", textAlign: "center", display: "block" }}>
                    🔒 Proceed to Secure Checkout →
                  </Link>
                ) : (
                  <>
                    <Link href="/login?callbackUrl=%2Fcheckout" className="btn-checkout-proceed" style={{ textDecoration: "none", textAlign: "center", display: "block" }}>
                      🔑 Sign In to Checkout →
                    </Link>
                    <p style={{ textAlign: "center", fontSize: 12, color: "#64748B", marginTop: 10 }}>
                      Your cart is saved! Sign in or create an account to complete your order.
                    </p>
                  </>
                )
              )}
              <div className="checkout-trust-badges">
                <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></svg>
                  256-Bit SSL Encrypted Checkout
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="1" y="3" width="15" height="13" /><polygon points="16 8 20 8 23 11 23 16 16 16 16 8" /><circle cx="5.5" cy="18.5" r="2.5" /><circle cx="18.5" cy="18.5" r="2.5" /></svg>
                  Express Dispatch within 24 Hours
                </span>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section className="shop-cta-section">
        <div className="shop-cta-card">
          <span className="cta-subtitle">Ready to Season?</span>
          <h2 className="cta-title">Don&apos;t Wait – Order Your Pure Era Jars Now!</h2>
          <p className="cta-desc">Experience authentic farm freshness and aromatic flavors with every dish.</p>
          <Link href="/shop" className="btn-cta-action">View All Products</Link>
        </div>
      </section>
    </main>
  );
}
