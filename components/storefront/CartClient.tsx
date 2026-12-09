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

  async function mutateCart(body: unknown) {
    setBusy(true);
    setError(null);
    try {
      const result = await requestJson("/api/cart", "POST", body);
      setSummary(result);
      setCouponCode(result.couponCode ?? "");
      setPoints(String(result.loyaltyPoints || ""));
    } catch (requestError) {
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
        <div className="cart-main-container" style={{ alignItems: "start", gridTemplateColumns: "1.55fr 1fr" }}>
          <div className="cart-items-col">
            {error && <p role="alert" className="coupon-alert-banner alert-error">{error}</p>}
            <div className="free-shipping-card">
              <div className="fs-text">
                <div className="fs-info-wrap">
                  <span aria-hidden="true">🚚</span>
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
                            <div className="cprod-img-box" style={{ backgroundColor: "#FAF2E8" }}>
                              <Image
                                src={storefrontImagePath(item.imagePath)}
                                alt={item.name}
                                width={80}
                                height={80}
                                loading="lazy"
                              />
                            </div>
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
                            title="Remove item"
                            aria-label={`Remove ${item.name}`}
                            disabled={busy}
                            onClick={() => mutateCart({ action: "remove", productId: item.productId, variantId: item.variantId })}
                          >×</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div style={{ textAlign: "center", padding: "30px 20px" }}>
                  <h3 style={{ fontFamily: "var(--font-heading)", fontSize: 22, color: "#1A241E", marginBottom: 6 }}>
                    {initialError ? "Cart unavailable" : "Your Shopping Cart is Empty"}
                  </h3>
                  <p style={{ color: "#64748B", fontSize: 14, marginBottom: 20 }}>
                    {initialError ?? "Looks like you haven't added any spices yet. Check out our recommendations below!"}
                  </p>
                  <Link href="/shop" className="btn-continue-shop">Browse All Spices →</Link>
                  {initialError && (
                    <button
                      type="button"
                      className="btn-continue-shop"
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
                      <Image
                        src={storefrontImagePath(product.image)}
                        alt={product.name}
                        width={180}
                        height={180}
                        loading="lazy"
                        className="cart-rec-img"
                      />
                      <div className="cart-rec-info">
                        <h4 className="cart-rec-name">{product.name}</h4>
                        <div className="cart-rec-price">{product.price}</div>
                      </div>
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
              {!loggedIn && <p><Link href="/login?next=%2Fcart">Sign in</Link> to apply coupons or Pure Points.</p>}
              {summary.couponCode && summary.couponDiscountPaise > 0 && (
                <div className="applied-coupon-box">
                  Coupon <strong>{summary.couponCode}</strong> applied — save {formatRupees(summary.couponDiscountPaise)}
                  <button type="button" onClick={() => adjust({ action: "clear-coupon" })} disabled={busy}>Remove Coupon</button>
                </div>
              )}
              {summary.couponError && <p role="status">{summary.couponError}</p>}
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
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                    <strong style={{ color: "#9A3412" }}>Pure Era Circle</strong>
                    <span>{summary.loyaltyBalance.toLocaleString("en-IN")} Pure Points</span>
                  </div>
                  {summary.loyaltyPoints > 0 ? (
                    <div>
                      <p>Redeemed {summary.loyaltyPoints} pts (−{formatRupees(summary.loyaltyDiscountPaise)})</p>
                      <button type="button" onClick={() => adjust({ action: "clear-points" })} disabled={busy}>Remove</button>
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
                      />
                      <button
                        type="button"
                        disabled={busy || !Number(points)}
                        onClick={() => adjust({ action: "points", points: Number(points) })}
                      >Use Points</button>
                    </div>
                  ) : <p>Earn Pure Points on completed orders.</p>}
                  {summary.loyaltyError && <p role="status">{summary.loyaltyError}</p>}
                </div>
              )}
              {summary.items.length > 0 && (
                <Link href="/checkout" className="btn-place-order">Proceed to Checkout →</Link>
              )}
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
