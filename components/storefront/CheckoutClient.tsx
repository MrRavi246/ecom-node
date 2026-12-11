"use client";

import Image from "next/image";
import Link from "next/link";
import Script from "next/script";
import { useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { formatRupees } from "@/services/checkout/money";
import { storefrontImagePath } from "@/lib/storefront-images";
import { canRedirectLocally } from "@/lib/auth/redirects";
import type { CheckoutAdjustments } from "@/services/checkout/cart-state";
import type { CartItemView } from "./CartClient";

type CheckoutQuote = {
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
  hasFreeGift: boolean;
};

type SavedAddress = {
  id: number;
  address_title: string | null;
  full_name: string;
  address_line1: string;
  address_line2: string | null;
  city: string;
  state: string;
  pincode: string;
  phone: string;
  is_default: boolean | null;
};

type ShippingForm = {
  fullName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  pincode: string;
  phone: string;
};

type ApiResult = {
  error?: string;
  redirectTo?: string | null;
  status?: string;
  orderNumber?: string;
  providerOrderId?: string;
  amountPaise?: number;
  currency?: string;
  publicKeyId?: string;
  items?: CartItemView[];
  subtotalPaise?: number;
  shippingPaise?: number;
  couponDiscountPaise?: number;
  couponCode?: string | null;
  couponError?: string | null;
  loyaltyDiscountPaise?: number;
  loyaltyPoints?: number;
  loyaltyBalance?: number;
  loyaltyError?: string | null;
  totalPaise?: number;
  hasFreeGift?: boolean;
};

type RazorpayCallback = {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
};

type RazorpayOptions = {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill: { name: string; email: string; contact: string };
  notes: { order_number: string };
  theme: { color: string };
  handler: (response: RazorpayCallback) => void | Promise<void>;
  modal: { ondismiss: () => void };
};

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => { open: () => void };
  }
}

async function postJson(url: string, body: unknown): Promise<ApiResult> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
    body: JSON.stringify(body),
  });
  const result = (await response.json()) as ApiResult;
  if (!response.ok) throw new Error(result.error ?? "Request could not be completed");
  return result;
}

export function CheckoutClient({
  nonce,
  email,
  initialName,
  initialPhone,
  initialAddress,
  savedAddresses,
  initialAdjustments,
  initialQuote,
}: {
  nonce: string;
  email: string;
  initialName: string;
  initialPhone: string;
  initialAddress: SavedAddress | null;
  savedAddresses: SavedAddress[];
  initialAdjustments: CheckoutAdjustments;
  initialQuote: CheckoutQuote;
}) {
  const router = useRouter();
  const [quote, setQuote] = useState(initialQuote);
  const [shipping, setShipping] = useState<ShippingForm>({
    fullName: initialAddress?.full_name ?? initialName,
    addressLine1: initialAddress?.address_line1 ?? "",
    addressLine2: initialAddress?.address_line2 ?? "",
    city: initialAddress?.city ?? "",
    state: initialAddress?.state ?? "",
    pincode: initialAddress?.pincode ?? "",
    phone: initialAddress?.phone ?? initialPhone,
  });
  const [paymentMethod, setPaymentMethod] = useState<"ONLINE" | "COD">("ONLINE");
  const [saveAddress, setSaveAddress] = useState(savedAddresses.length === 0);
  const [couponCode, setCouponCode] = useState(initialAdjustments.couponCode ?? "");
  const [points, setPoints] = useState(String(initialAdjustments.loyaltyPoints || ""));
  const [usePoints, setUsePoints] = useState(initialAdjustments.loyaltyPoints > 0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const attemptKey = useRef<string | null>(null);

  function navigateLocally(target: string) {
    router.push(canRedirectLocally(target, window.location.origin, "/order-success"));
  }

  function updateShipping(field: keyof ShippingForm, value: string) {
    attemptKey.current = null;
    setShipping((current) => ({ ...current, [field]: value }));
  }

  async function refreshQuote(method = paymentMethod) {
    const result = await postJson("/api/checkout/quote", { paymentMethod: method });
    if (
      result.items &&
      typeof result.subtotalPaise === "number" &&
      typeof result.shippingPaise === "number" &&
      typeof result.totalPaise === "number"
    ) {
      setQuote({
        items: result.items,
        subtotalPaise: result.subtotalPaise,
        shippingPaise: result.shippingPaise,
        couponDiscountPaise: result.couponDiscountPaise ?? 0,
        couponCode: result.couponCode ?? null,
        couponError: result.couponError ?? null,
        loyaltyDiscountPaise: result.loyaltyDiscountPaise ?? 0,
        loyaltyPoints: result.loyaltyPoints ?? 0,
        loyaltyBalance: result.loyaltyBalance ?? 0,
        loyaltyError: result.loyaltyError ?? null,
        totalPaise: result.totalPaise,
        hasFreeGift: result.hasFreeGift ?? false,
      });
    }
  }

  async function applyAdjustment(body: unknown) {
    setBusy(true);
    setError(null);
    try {
      await postJson("/api/cart/adjustments", body);
      await refreshQuote();
      attemptKey.current = null;
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The adjustment could not be applied");
    } finally {
      setBusy(false);
    }
  }

  async function selectAddress(address: SavedAddress | null) {
    attemptKey.current = null;
    if (!address) {
      setShipping({
        fullName: initialName,
        addressLine1: "",
        addressLine2: "",
        city: "",
        state: "",
        pincode: "",
        phone: initialPhone,
      });
      return;
    }
    setShipping({
      fullName: address.full_name,
      addressLine1: address.address_line1,
      addressLine2: address.address_line2 ?? "",
      city: address.city,
      state: address.state,
      pincode: address.pincode,
      phone: address.phone,
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    attemptKey.current ??= crypto.randomUUID();
    try {
      const result = await postJson("/api/checkout", {
        shipping,
        paymentMethod,
        idempotencyKey: attemptKey.current,
        saveAddress,
      });
      if (result.status === "placed" || result.status === "paid") {
        if (result.redirectTo) navigateLocally(result.redirectTo);
        else throw new Error("Order confirmation could not be opened");
        return;
      }
      if (
        result.status !== "payment_required" ||
        !result.publicKeyId ||
        !result.providerOrderId ||
        typeof result.amountPaise !== "number" ||
        !result.currency ||
        !result.orderNumber
      ) {
        throw new Error("Online payment details are incomplete");
      }
      if (!window.Razorpay) {
        throw new Error("Secure payment checkout is still loading. Please try again.");
      }

      const checkout = new window.Razorpay({
        key: result.publicKeyId,
        amount: result.amountPaise,
        currency: result.currency,
        name: "Pure Era",
        description: `Order ${result.orderNumber}`,
        order_id: result.providerOrderId,
        prefill: { name: shipping.fullName, email, contact: shipping.phone },
        notes: { order_number: result.orderNumber },
        theme: { color: "#00703C" },
        handler: async (callback) => {
          setBusy(true);
          try {
            const verified = await postJson("/api/payments/verify", callback);
            if (verified.redirectTo) navigateLocally(verified.redirectTo);
            else throw new Error("Payment confirmation could not be opened");
          } catch (verificationError) {
            setBusy(false);
            setError(
              verificationError instanceof Error
                ? verificationError.message
                : "Payment verification failed",
            );
          }
        },
        modal: {
          ondismiss: () => {
            setBusy(false);
            setError("Payment window closed. You can retry this payment.");
          },
        },
      });
      checkout.open();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Checkout could not be completed");
      setBusy(false);
    }
  }

  async function changePaymentMethod(method: "ONLINE" | "COD") {
    attemptKey.current = null;
    setPaymentMethod(method);
    setBusy(true);
    setError(null);
    try {
      await refreshQuote(method);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The order total could not be updated");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        nonce={nonce}
      />
      <main className="checkout-page">
        <section className="checkout-hero-section">
          <div className="checkout-hero-container">
            <div className="cart-breadcrumb">
              <Link href="/">Home</Link> <span className="sep">›</span>{" "}
              <Link href="/cart">Cart</Link> <span className="sep">›</span>{" "}
              <span className="current">Secure Checkout</span>
            </div>
            <h1 className="checkout-page-title">Fast &amp; Secure Checkout</h1>
          </div>
        </section>

        <section className="checkout-main-section">
          <div className="checkout-main-container">
            <div className="checkout-form-col">
              <form id="checkoutForm" className="checkout-form" onSubmit={submit}>
                {error && <p role="alert" className="coupon-alert-banner alert-error">{error}</p>}
                <div className="chk-card">
                  <div className="chk-card-header"><span className="step-num">1</span><h2>Contact Information</h2></div>
                  <div className="chk-card-body">
                    <div className="form-group">
                      <label htmlFor="chkEmail">Email Address * (For Order Invoice &amp; Tracking)</label>
                      <input id="chkEmail" type="email" value={email} readOnly />
                    </div>
                  </div>
                </div>

                <div className="chk-card">
                  <div className="chk-card-header"><span className="step-num">2</span><h2>Shipping Address</h2></div>
                  <div className="chk-card-body">
                    {savedAddresses.length > 0 && (
                      <div className="saved-address-selector-grid" style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 20 }}>
                        {savedAddresses.map((address) => (
                          <label className="saved-addr-radio-label" key={address.id} style={{ display: "flex", gap: 12, padding: 16, border: "1px solid #CBD5E1", borderRadius: 16, cursor: "pointer" }}>
                            <input
                              type="radio"
                              name="savedAddress"
                              checked={shipping.addressLine1 === address.address_line1 && shipping.pincode === address.pincode}
                              onChange={() => void selectAddress(address)}
                            />
                            <span>
                              <strong>{address.address_title || "Address"}: {address.full_name}</strong>
                              <br />
                              {address.address_line1}{address.address_line2 ? `, ${address.address_line2}` : ""}, {address.city}, {address.state} - {address.pincode}
                              <br />
                              {address.phone}
                            </span>
                          </label>
                        ))}
                        <label className="saved-addr-radio-label">
                          <input type="radio" name="savedAddress" checked={shipping.addressLine1 === ""} onChange={() => void selectAddress(null)} />
                          <strong>+ Add New Delivery Address</strong>
                        </label>
                      </div>
                    )}
                    <div className="form-group">
                      <label htmlFor="chkFullName">Full Name *</label>
                      <input id="chkFullName" required maxLength={150} value={shipping.fullName} onChange={(event) => updateShipping("fullName", event.target.value)} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="chkAddress1">Flat, House No., Building, Apartment *</label>
                      <input id="chkAddress1" required maxLength={255} value={shipping.addressLine1} onChange={(event) => updateShipping("addressLine1", event.target.value)} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="chkAddress2">Area, Street, Sector, Village</label>
                      <input id="chkAddress2" maxLength={255} value={shipping.addressLine2} onChange={(event) => updateShipping("addressLine2", event.target.value)} />
                    </div>
                    <div className="form-row-3">
                      <div className="form-group"><label htmlFor="chkCity">City *</label><input id="chkCity" required maxLength={100} value={shipping.city} onChange={(event) => updateShipping("city", event.target.value)} /></div>
                      <div className="form-group"><label htmlFor="chkState">State *</label><input id="chkState" required maxLength={100} value={shipping.state} onChange={(event) => updateShipping("state", event.target.value)} /></div>
                      <div className="form-group"><label htmlFor="chkPincode">Pincode *</label><input id="chkPincode" required maxLength={20} value={shipping.pincode} onChange={(event) => updateShipping("pincode", event.target.value)} /></div>
                    </div>
                    <div className="form-group">
                      <label htmlFor="chkPhone">Mobile Phone Number * (For WhatsApp Order Updates)</label>
                      <input id="chkPhone" type="tel" required maxLength={20} value={shipping.phone} onChange={(event) => updateShipping("phone", event.target.value)} />
                    </div>
                    <label style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 14 }}>
                      <input type="checkbox" checked={saveAddress} onChange={(event) => { setSaveAddress(event.target.checked); attemptKey.current = null; }} />
                      Save this address to my profile
                    </label>
                  </div>
                </div>

                <div className="chk-card">
                  <div className="chk-card-header"><span className="step-num">3</span><h2>Payment Option</h2></div>
                  <div className="chk-card-body">
                    <div className="payment-methods-list">
                      <label className={`payment-method-item${paymentMethod === "ONLINE" ? " active" : ""}`}>
                        <input type="radio" name="paymentMethod" value="ONLINE" checked={paymentMethod === "ONLINE"} disabled={busy} onChange={() => void changePaymentMethod("ONLINE")} />
                        <span className="pm-text"><strong>Online Payment via Razorpay (UPI, GPay, Cards, Net Banking, Wallets)</strong><span>Secure payment through Razorpay</span></span>
                        <span className="pm-badge">RECOMMENDED</span>
                      </label>
                      <label className={`payment-method-item${paymentMethod === "COD" ? " active" : ""}`}>
                        <input type="radio" name="paymentMethod" value="COD" checked={paymentMethod === "COD"} disabled={busy} onChange={() => void changePaymentMethod("COD")} />
                        <span className="pm-text"><strong>Cash on Delivery (COD)</strong><span>Pay with cash or UPI at your doorstep upon arrival</span></span>
                        <span className="pm-badge">+ ₹50 COD FEE</span>
                      </label>
                    </div>
                    <div style={{ marginTop: 18, padding: 16, border: "1px solid #E2E8F0", borderRadius: 16, background: "#F8FAFC" }}>
                      <label style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                        <input type="checkbox" checked={usePoints} disabled={busy || quote.loyaltyBalance === 0} onChange={(event) => { attemptKey.current = null; setUsePoints(event.target.checked); if (!event.target.checked) void applyAdjustment({ action: "clear-points" }); }} />
                        <span><strong>Use Pure Points</strong><br />You have {quote.loyaltyBalance.toLocaleString("en-IN")} points available.</span>
                      </label>
                      {usePoints && quote.loyaltyBalance > 0 && (
                        <div className="chk-points-input-row">
                          <input type="number" min={1} max={quote.loyaltyBalance} value={points} onChange={(event) => { attemptKey.current = null; setPoints(event.target.value); }} aria-label="Points to redeem" />
                          <button type="button" className="btn-apply-coupon" disabled={busy || !Number(points)} onClick={() => void applyAdjustment({ action: "points", points: Number(points) })}>Apply Points</button>
                        </div>
                      )}
                      {quote.loyaltyError && <p role="status" className="loyalty-alert-banner alert-error" style={{ marginTop: 12, marginBottom: 0 }}>{quote.loyaltyError}</p>}
                    </div>
                  </div>
                </div>

                <button type="submit" id="btnPlaceOrder" className="btn-place-order" disabled={busy || quote.items.length === 0}>
                  {busy ? "Processing…" : `Place Order${paymentMethod === "ONLINE" ? " & Pay" : ""} ${formatRupees(quote.totalPaise)} →`}
                </button>
              </form>
            </div>

            <aside className="checkout-review-col">
              <div className="order-summary-card">
                <h2 className="summary-title">Order Items ({quote.items.reduce((total, item) => total + item.quantity, 0)})</h2>
                <div className="chk-items-scroll">
                  {quote.hasFreeGift && (
                    <div className="chk-item-row" style={{ background: "#F0FDF4", border: "1px solid #BBF7D0", borderRadius: 14, padding: 12, marginBottom: 12 }}>
                      <div className="chk-item-img"><span aria-hidden="true">🎁</span></div>
                      <div className="chk-item-info"><strong>FREE First Order Gift Included</strong><span>1 × Random Organic Spice Jar — FREE</span></div>
                      <div className="chk-item-price">FREE</div>
                    </div>
                  )}
                  {quote.items.map((item) => (
                    <div className="chk-item-row" key={`${item.productId}:${item.variantId ?? "base"}`}>
                      <div className="chk-item-img">
                        <Image src={storefrontImagePath(item.imagePath)} alt={item.name} width={56} height={56} loading="lazy" />
                        <span className="chk-qty-badge">{item.quantity}</span>
                      </div>
                      <div className="chk-item-info"><strong>{item.name}</strong><span>Size: {item.unitSize}</span></div>
                      <div className="chk-item-price">{formatRupees(item.lineTotalPaise)}</div>
                    </div>
                  ))}
                </div>
                <div className="summary-divider" />
                <div className="cart-coupon-box" style={{ display: "flex", gap: 8, marginBottom: 14 }}>
                  <input type="text" value={couponCode} onChange={(event) => { attemptKey.current = null; setCouponCode(event.target.value); }} placeholder="Have a coupon?" aria-label="Promo code" disabled={busy} />
                  <button type="button" className="btn-apply-coupon" disabled={busy || !couponCode.trim()} onClick={() => void applyAdjustment({ action: "coupon", code: couponCode })}>Apply</button>
                </div>
                {quote.couponError && <p role="status" className="coupon-alert-banner alert-error">{quote.couponError}</p>}
                {quote.couponCode && quote.couponDiscountPaise > 0 && (
                  <div className="applied-coupon-box">
                    <div className="applied-coupon-info">
                      <span className="applied-coupon-check" aria-hidden="true">✓</span>
                      <span><strong>{quote.couponCode}</strong> (−{formatRupees(quote.couponDiscountPaise)})</span>
                    </div>
                    <button
                      type="button"
                      className="btn-remove-coupon"
                      disabled={busy}
                      onClick={() => { attemptKey.current = null; setCouponCode(""); void applyAdjustment({ action: "clear-coupon" }); }}
                    >
                      Remove
                    </button>
                  </div>
                )}
                <div className="summary-line"><span>Subtotal</span><strong>{formatRupees(quote.subtotalPaise)}</strong></div>
                <div className="summary-line"><span>Shipping Fee</span><strong>{quote.shippingPaise ? formatRupees(quote.shippingPaise) : "FREE"}</strong></div>
                {quote.couponDiscountPaise > 0 && <div className="summary-line discount-line"><span>Coupon Discount</span><strong>−{formatRupees(quote.couponDiscountPaise)}</strong></div>}
                {quote.loyaltyDiscountPaise > 0 && <div className="summary-line discount-line"><span>Pure Points</span><strong>−{formatRupees(quote.loyaltyDiscountPaise)}</strong></div>}
                <div className="summary-total-line"><span>Grand Total</span><strong className="total-price">{formatRupees(quote.totalPaise)}</strong></div>
                <p style={{ fontSize: 11, color: "#64748B" }}>Free shipping above ₹249. Additional ₹50 fee applies if COD is chosen.</p>
                <div className="checkout-trust-badges">
                  <span>100% Secure Razorpay Payment</span>
                  <span>Safe Airtight Packaging</span>
                </div>
              </div>
            </aside>
          </div>
        </section>
      </main>
    </>
  );
}
