import Link from "next/link";
import type { ReactNode } from "react";
import { AuthKeyboardScroll } from "./AuthKeyboardScroll";

interface AuthShellProps {
  variant?: "login" | "register" | "recovery";
  children: ReactNode;
}

export function AuthShell({ variant = "login", children }: AuthShellProps) {
  const isRegister = variant === "register";

  return (
    <div className="auth-page" style={{ minHeight: "100vh" }}>
      <AuthKeyboardScroll />
      <header className="auth-header">
        <Link href="/" className="auth-logo">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/images/logo/Pure%20Era.webp"
            alt="Pure Era Logo"
            loading="lazy"
            decoding="async"
          />
        </Link>
        <Link href="/" className="auth-back-link">
          ← Back to Store
        </Link>
      </header>

      <main className="auth-main-container">
        <div className="auth-split-card">
          <div className={`auth-visual-col${isRegister ? " reg-visual-col" : ""}`}>
            <div className="auth-visual-inner">
              {isRegister ? (
                <>
                  <span className="auth-badge welcome-gift-badge">🎁 FIRST ORDER GIFT</span>
                  <h2 className="auth-hero-title">
                    Create an account &amp; get a complimentary Spice Jar!
                  </h2>
                  <p className="auth-hero-desc">
                    Sign up today and receive 1 complimentary spice jar absolutely FREE with your
                    first order.
                  </p>
                  <div
                    className="welcome-offer-box"
                    style={{
                      border: "1px dashed rgba(255,255,255,0.4)",
                      background: "rgba(255,255,255,0.12)",
                      padding: "18px",
                      borderRadius: "16px",
                      margin: "20px 0",
                    }}
                  >
                    <div
                      className="wo-header"
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "6px",
                      }}
                    >
                      <span
                        className="wo-code"
                        style={{
                          background: "#E2E870",
                          color: "#1A241E",
                          fontWeight: 800,
                          padding: "4px 10px",
                          borderRadius: "6px",
                          fontSize: "12px",
                        }}
                      >
                        NO COUPON REQUIRED
                      </span>
                      <span
                        className="wo-value"
                        style={{ fontWeight: 900, color: "#FFFFFF", fontSize: "16px" }}
                      >
                        ₹0 / FREE GIFT
                      </span>
                    </div>
                    <p
                      className="wo-subtext"
                      style={{
                        color: "rgba(255,255,255,0.9)",
                        fontSize: "13px",
                        margin: 0,
                        fontWeight: 600,
                      }}
                    >
                      ✨ Added automatically to your first order checkout!
                    </p>
                  </div>
                  <ul className="auth-perks-list">
                    <li>
                      <span className="perk-check">✓</span>
                      <span>
                        <strong>FREE</strong> • No Coupon Required • Added With Your First Order
                      </span>
                    </li>
                    <li>
                      <span className="perk-check">✓</span>
                      <span>Get 1 complimentary spice jar with your first order (Pure &amp; Natural)</span>
                    </li>
                    <li>
                      <span className="perk-check">✓</span>
                      <span>Track live order shipping &amp; dispatch stages</span>
                    </li>
                    <li>
                      <span className="perk-check">✓</span>
                      <span>Save multiple delivery addresses for 1-click checkout</span>
                    </li>
                  </ul>
                </>
              ) : (
                <>
                  <span className="auth-badge">✦ PURE ERA VIP CLUB</span>
                  <h2 className="auth-hero-title">Welcome Back to Pure Era</h2>
                  <p className="auth-hero-desc">
                    Sign in to track your orders in real-time, view saved delivery addresses, and
                    unlock exclusive 15% VIP member discounts on every purchase.
                  </p>
                  <div className="auth-jar-showcase">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/assets/images/hero%20img/1.webp"
                      alt="Pure Era Chilli Flakes"
                      className="ajar-left"
                      loading="lazy"
                      decoding="async"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/assets/images/hero%20img/2.webp"
                      alt="Pure Era Oregano"
                      className="ajar-center"
                      loading="lazy"
                      decoding="async"
                    />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/assets/images/hero%20img/4.webp"
                      alt="Pure Era Pizza Blend"
                      className="ajar-right"
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <ul className="auth-perks-list">
                    <li>
                      <span className="perk-check">✓</span>
                      <span>Real-time order tracking &amp; WhatsApp alerts</span>
                    </li>
                    <li>
                      <span className="perk-check">✓</span>
                      <span>1-Click express checkout with saved addresses</span>
                    </li>
                    <li>
                      <span className="perk-check">✓</span>
                      <span>Exclusive early access to limited edition spice drops</span>
                    </li>
                  </ul>
                </>
              )}
            </div>
          </div>

          <div className="auth-form-col">{children}</div>
        </div>
      </main>
    </div>
  );
}
