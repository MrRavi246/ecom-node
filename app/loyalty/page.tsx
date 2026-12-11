import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { JsonLd } from "@/components/storefront/JsonLd";
import { LoyaltyStatus } from "@/components/storefront/LoyaltyStatus";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import { getLoyaltyTiers } from "@/lib/storefront";

const description =
  "Join Pure Era Circle Rewards - Earn points on every spice purchase, unlock exclusive member discounts, free anniversary gifts, and VIP perks.";

export const metadata: Metadata = {
  title: { absolute: "Pure Era Circle Loyalty & Rewards | Pure Era" },
  description,
  alternates: { canonical: "https://pureera.co.in/loyalty" },
  openGraph: {
    title: "Pure Era Circle Loyalty & Rewards | Pure Era",
    description,
    url: "https://pureera.co.in/loyalty",
    type: "website",
    images: ["/assets/images/hero%20img/1.webp"],
  },
};

function LeafIcon({ flipped = false }: { flipped?: boolean }) {
  return (
    <svg
      className="pe-leaf-icon"
      viewBox="0 0 28 36"
      fill="none"
      style={flipped ? { transform: "scaleX(-1)" } : undefined}
      aria-hidden="true"
    >
      <path
        d="M 13.5 27 C 6.5 24.5 3.5 16.5 7 9.5 C 9.5 5.5 13.5 3 16 3 C 18.5 3.5 22 7 24 11.5 C 26.5 18 22.5 25 13.5 27 Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 13 35 L 13.5 27 C 14 18 14.8 9 16 3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M 13.7 22 C 10 20 7 16.5 6.5 12.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M 14.3 15 C 11.5 12 10 8.5 9.5 6"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M 14 18 C 17.5 17 21 14 22.5 11"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M 14.8 11 C 18 9 20 6.5 20.5 4.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function LoyaltyPage() {
  return (
    <Suspense fallback={<SiteFrame><main className="loyalty-page" /></SiteFrame>}>
      <LoyaltyContent />
    </Suspense>
  );
}

async function LoyaltyContent() {
  await connection();
  const tiers = await getLoyaltyTiers();

  return (
    <SiteFrame>
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          "@id": "https://pureera.co.in/loyalty#webpage",
          name: "Pure Era Circle Loyalty & Rewards",
          description,
          url: "https://pureera.co.in/loyalty",
          publisher: { "@id": "https://pureera.co.in/#organization" },
        }}
      />
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://pureera.co.in/" },
            {
              "@type": "ListItem",
              position: 2,
              name: "Circle Rewards",
              item: "https://pureera.co.in/loyalty",
            },
          ],
        }}
      />
      <main className="loyalty-page">
        <section className="pe-hero">
          <div className="pe-container">
            <div className="pe-hero-grid">
              <div className="pe-hero-left">
                <h1 className="pe-hero-title">
                  Pure Era Circle<span>Rewards That Feel Good.</span>
                </h1>
                <p className="pe-hero-sub">
                  Shop. Earn. Redeem. Become a part of our loyalty program and enjoy exclusive
                  rewards.
                </p>
                <LoyaltyStatus />
                <div className="pe-hero-ctas" style={{ marginTop: "20px" }}>
                  <Link href="/shop" className="pe-btn-main">
                    Shop &amp; Earn Points →
                  </Link>
                  <Link href="/register" className="pe-btn-outline">
                    Join Pure Era Circle
                  </Link>
                </div>
              </div>

              <div className="pe-hero-right">
                <div className="pe-hero-graphic-wrap">
                  <svg
                    className="pe-hero-illustration-svg"
                    viewBox="0 0 540 440"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                    style={{
                      width: "100%",
                      height: "auto",
                      maxWidth: "540px",
                      display: "block",
                      filter: "drop-shadow(0 15px 35px rgba(23, 63, 48, 0.08))",
                    }}
                  >
                    <defs>
                      <radialGradient id="heroAura" cx="50%" cy="50%" r="50%">
                        <stop offset="0%" stopColor="#FCF2DB" stopOpacity="0.9" />
                        <stop offset="60%" stopColor="#E8F1E9" stopOpacity="0.5" />
                        <stop offset="100%" stopColor="#FAF6F0" stopOpacity="0" />
                      </radialGradient>
                      <linearGradient id="cardGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#1F4E3C" />
                        <stop offset="100%" stopColor="#0E2B1F" />
                      </linearGradient>
                      <linearGradient id="goldCoinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#FCE6A4" />
                        <stop offset="50%" stopColor="#DDA93C" />
                        <stop offset="100%" stopColor="#A2751B" />
                      </linearGradient>
                      <linearGradient id="goldCoinEdge" x1="0%" y1="0%" x2="0%" y2="100%">
                        <stop offset="0%" stopColor="#FFEBB3" />
                        <stop offset="100%" stopColor="#B8861E" />
                      </linearGradient>
                      <linearGradient id="boxFront" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#F8F2EA" />
                        <stop offset="100%" stopColor="#E7DDD0" />
                      </linearGradient>
                      <linearGradient id="boxSide" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#E2D6C6" />
                        <stop offset="100%" stopColor="#CFBFAC" />
                      </linearGradient>
                      <linearGradient id="ribbonGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#245A45" />
                        <stop offset="100%" stopColor="#143A2B" />
                      </linearGradient>
                      <filter id="softShadow" x="-20%" y="-20%" width="140%" height="140%">
                        <feDropShadow
                          dx="0"
                          dy="12"
                          stdDeviation="16"
                          floodColor="#173F30"
                          floodOpacity="0.12"
                        />
                      </filter>
                    </defs>

                    <circle cx="270" cy="220" r="200" fill="url(#heroAura)" />

                    <g opacity="0.9">
                      <path
                        d="M 330 125 C 375 85 425 68 475 58"
                        stroke="#1D4A37"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        fill="none"
                      />
                      <path
                        d="M 378 100 C 362 80 376 64 398 72 C 404 90 392 104 378 100 Z"
                        fill="#24543F"
                      />
                      <path
                        d="M 422 80 C 414 58 434 46 450 56 C 452 76 434 86 422 80 Z"
                        fill="#35755A"
                      />
                      <path
                        d="M 462 63 C 462 43 484 45 490 56 C 484 71 468 72 462 63 Z"
                        fill="#2A624A"
                      />
                    </g>

                    <g opacity="0.85">
                      <path
                        d="M 175 180 C 125 140 85 130 45 135"
                        stroke="#1D4A37"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        fill="none"
                      />
                      <path
                        d="M 132 154 C 144 134 130 118 110 124 C 104 144 118 158 132 154 Z"
                        fill="#35755A"
                      />
                      <path
                        d="M 94 140 C 100 118 84 108 68 116 C 66 136 82 146 94 140 Z"
                        fill="#24543F"
                      />
                      <path
                        d="M 58 137 C 58 116 38 120 34 130 C 40 144 54 144 58 137 Z"
                        fill="#1D4A37"
                      />
                    </g>

                    <path
                      d="M 310,50 Q 310,60 320,60 Q 310,60 310,70 Q 310,60 300,60 Q 310,60 310,50 Z"
                      fill="#DDA93C"
                    />
                    <path
                      d="M 140,80 Q 140,87 147,87 Q 140,87 140,94 Q 140,87 133,87 Q 140,87 140,80 Z"
                      fill="#FCE6A4"
                    />
                    <path
                      d="M 460,180 Q 460,186 466,186 Q 460,186 460,192 Q 460,186 454,186 Q 460,186 460,180 Z"
                      fill="#DDA93C"
                    />
                    <path
                      d="M 495,100 Q 495,105 500,105 Q 495,105 495,110 Q 495,105 490,105 Q 495,105 495,100 Z"
                      fill="#E5C578"
                    />

                    <g filter="url(#softShadow)">
                      <ellipse cx="270" cy="360" rx="140" ry="24" fill="#173F30" opacity="0.1" />
                      <path d="M 190,210 L 320,210 L 320,340 L 190,340 Z" fill="url(#boxFront)" />
                      <path d="M 320,210 L 385,175 L 385,305 L 320,340 Z" fill="url(#boxSide)" />
                      <path
                        d="M 242,210 L 268,210 L 268,340 L 242,340 Z"
                        fill="url(#ribbonGrad)"
                      />
                      <path
                        d="M 346,196 L 359,189 L 359,319 L 346,326 Z"
                        fill="url(#ribbonGrad)"
                      />
                      <path d="M 184,195 L 326,195 L 326,215 L 184,215 Z" fill="#FAF4EC" />
                      <path d="M 326,195 L 391,160 L 391,180 L 326,215 Z" fill="#DCD0C0" />
                      <path d="M 184,195 L 249,160 L 391,160 L 326,195 Z" fill="#FFFFFF" />
                      <path
                        d="M 242,195 L 307,160 L 320,160 L 255,195 Z"
                        fill="url(#ribbonGrad)"
                      />
                      <path
                        d="M 216,177 L 358,177 L 366,173 L 224,173 Z"
                        fill="url(#ribbonGrad)"
                      />
                      <g transform="translate(285, 160)">
                        <path
                          d="M 0,0 C -25,-25 -45,-10 -25,10 C -10,20 0,0 0,0 Z"
                          fill="url(#ribbonGrad)"
                        />
                        <path
                          d="M 0,0 C -20,-20 -35,-8 -20,8 Z"
                          fill="#2E6F56"
                          opacity="0.6"
                        />
                        <path
                          d="M 0,0 C 25,-25 45,-10 25,10 C 10,20 0,0 0,0 Z"
                          fill="url(#ribbonGrad)"
                        />
                        <path
                          d="M 0,0 C 20,-20 35,-8 20,8 Z"
                          fill="#2E6F56"
                          opacity="0.6"
                        />
                        <path d="M 0,0 C -15,-30 10,-35 0,0 Z" fill="#1C4B39" />
                        <ellipse cx="0" cy="2" rx="7" ry="6" fill="#FCE6A4" />
                        <ellipse cx="0" cy="2" rx="5" ry="4" fill="#DDA93C" />
                      </g>
                    </g>

                    <g filter="url(#softShadow)" transform="translate(230, 245) rotate(-10)">
                      <rect
                        x="0"
                        y="0"
                        width="190"
                        height="116"
                        rx="12"
                        fill="url(#cardGrad)"
                        stroke="#E5C578"
                        strokeWidth="1.2"
                      />
                      <rect
                        x="6"
                        y="6"
                        width="178"
                        height="104"
                        rx="8"
                        fill="none"
                        stroke="#E5C578"
                        strokeWidth="0.6"
                        strokeOpacity="0.4"
                      />
                      <text
                        x="18"
                        y="32"
                        fontFamily="'Playfair Display', serif"
                        fontSize="13"
                        fontStyle="italic"
                        fontWeight="700"
                        fill="#E5C578"
                        letterSpacing="0.5"
                      >
                        pure era
                      </text>
                      <text
                        x="18"
                        y="44"
                        fontFamily="'Plus Jakarta Sans', sans-serif"
                        fontSize="6.5"
                        fontWeight="600"
                        fill="#E5C578"
                        opacity="0.7"
                        letterSpacing="1.5"
                      >
                        FOR YOU ❤️
                      </text>
                      <rect
                        x="18"
                        y="74"
                        width="86"
                        height="22"
                        rx="11"
                        fill="rgba(229, 197, 120, 0.15)"
                        stroke="rgba(229, 197, 120, 0.3)"
                        strokeWidth="0.8"
                      />
                      <text
                        x="28"
                        y="88"
                        fontFamily="'Plus Jakarta Sans', sans-serif"
                        fontSize="8.5"
                        fontWeight="700"
                        fill="#FCE6A4"
                        letterSpacing="0.8"
                      >
                        Loyalty Club
                      </text>
                      <rect
                        x="146"
                        y="24"
                        width="24"
                        height="18"
                        rx="3"
                        fill="#DDA93C"
                        opacity="0.85"
                      />
                      <line x1="146" y1="33" x2="170" y2="33" stroke="#1A4736" strokeWidth="0.8" />
                      <line x1="158" y1="24" x2="158" y2="42" stroke="#1A4736" strokeWidth="0.8" />
                    </g>

                    <g filter="url(#softShadow)" transform="translate(130, 310)">
                      <circle cx="24" cy="24" r="24" fill="url(#goldCoinEdge)" />
                      <circle cx="24" cy="24" r="21" fill="url(#goldCoinGrad)" />
                      <circle cx="24" cy="24" r="17" fill="none" stroke="#FFEBB3" strokeWidth="1" />
                      <text
                        x="24"
                        y="31"
                        fontFamily="'Playfair Display', serif"
                        fontSize="20"
                        fontWeight="800"
                        fill="#684A0A"
                        textAnchor="middle"
                      >
                        P
                      </text>
                    </g>

                    <g filter="url(#softShadow)" transform="translate(390, 315) rotate(15)">
                      <circle cx="22" cy="22" r="22" fill="url(#goldCoinEdge)" />
                      <circle cx="22" cy="22" r="19" fill="url(#goldCoinGrad)" />
                      <circle cx="22" cy="22" r="15" fill="none" stroke="#FFEBB3" strokeWidth="1" />
                      <text
                        x="22"
                        y="28"
                        fontFamily="'Playfair Display', serif"
                        fontSize="18"
                        fontWeight="800"
                        fill="#684A0A"
                        textAnchor="middle"
                      >
                        P
                      </text>
                    </g>

                    <g filter="url(#softShadow)" transform="translate(435, 275) rotate(-20)">
                      <circle cx="18" cy="18" r="18" fill="url(#goldCoinEdge)" />
                      <circle cx="18" cy="18" r="15" fill="url(#goldCoinGrad)" />
                      <circle
                        cx="18"
                        cy="18"
                        r="12"
                        fill="none"
                        stroke="#FFEBB3"
                        strokeWidth="0.8"
                      />
                      <text
                        x="18"
                        y="23"
                        fontFamily="'Playfair Display', serif"
                        fontSize="14"
                        fontWeight="800"
                        fill="#684A0A"
                        textAnchor="middle"
                      >
                        P
                      </text>
                    </g>

                    <g filter="url(#softShadow)" opacity="0.95">
                      <path
                        d="M 370 395 C 415 340 455 315 495 295"
                        stroke="#1D4A37"
                        strokeWidth="2.8"
                        strokeLinecap="round"
                        fill="none"
                      />
                      <path
                        d="M 412 360 C 394 340 412 322 432 330 C 435 352 422 366 412 360 Z"
                        fill="#24543F"
                      />
                      <path
                        d="M 448 335 C 438 312 458 298 474 308 C 473 328 458 340 448 335 Z"
                        fill="#35755A"
                      />
                      <path
                        d="M 480 308 C 476 286 498 278 506 292 C 502 310 488 316 480 308 Z"
                        fill="#1D4A37"
                      />
                    </g>
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="pe-section-outer">
          <div className="pe-container">
            <div className="pe-section-card-container">
              <div className="pe-section-header">
                <LeafIcon />
                <h2>How it works</h2>
                <LeafIcon flipped />
              </div>

              <div className="pe-how-grid">
                <div className="pe-how-card">
                  <div className="pe-card-icon-circle icon-green">
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="8.5" cy="7" r="4" />
                      <line x1="20" y1="8" x2="20" y2="14" />
                      <line x1="17" y1="11" x2="23" y2="11" />
                    </svg>
                  </div>
                  <h3>Join</h3>
                  <p>
                    Make your first completed purchase and automatically become a Pure Explorer.
                  </p>
                  <span className="pe-step-watermark">01</span>
                </div>

                <div className="pe-how-card">
                  <div className="pe-card-icon-circle icon-gold">
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="M10 8h3.5a2.5 2.5 0 0 1 0 5H10V8z" />
                      <path d="M10 13v3" />
                    </svg>
                  </div>
                  <h3>Earn</h3>
                  <p>Collect Pure Points on eligible spending as your tier increases.</p>
                  <span className="pe-step-watermark">02</span>
                </div>

                <div className="pe-how-card">
                  <div className="pe-card-icon-circle icon-pink">
                    <svg
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="20 12 20 22 4 22 4 12" />
                      <rect x="2" y="7" width="20" height="5" />
                      <line x1="12" y1="22" x2="12" y2="7" />
                      <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                      <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
                    </svg>
                  </div>
                  <h3>Redeem</h3>
                  <p>Use your points for future savings at checkout.</p>
                  <span className="pe-step-watermark">03</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="pe-section-outer">
          <div className="pe-container">
            <div className="pe-section-card-container">
              <div className="pe-section-header">
                <LeafIcon />
                <h2>Membership levels</h2>
                <LeafIcon flipped />
              </div>

              <div className="pe-tiers-grid">
                {tiers.map((tier, index) => {
                  const themeClass =
                    index === 0 ? "icon-green" : index === 1 ? "icon-gold" : "icon-pink";
                  const btnClass =
                    index === 0
                      ? "btn-green-tier"
                      : index === 1
                        ? "btn-gold-tier"
                        : "btn-pink-tier";
                  const defaultLabel =
                    index === 0
                      ? "Your Current Tier"
                      : index === 1
                        ? "Next Tier"
                        : "Exclusive Benefits";

                  return (
                    <div className="pe-tier-card" key={tier.id}>
                      <div className="pe-tier-card-top">
                        <div
                          className={`pe-card-icon-circle ${themeClass}`}
                          style={{ marginBottom: 0 }}
                        >
                          {index === 0 ? (
                            <svg
                              width="22"
                              height="22"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M12 2L15 8L22 9L17 14L18.5 21L12 17.5L5.5 21L7 14L2 9L9 8L12 2Z" />
                              <path d="M12 22V17.5" />
                            </svg>
                          ) : index === 1 ? (
                            <svg
                              width="22"
                              height="22"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <circle cx="12" cy="8" r="6" />
                              <path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11" />
                            </svg>
                          ) : (
                            <svg
                              width="22"
                              height="22"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            >
                              <path d="M2 4l3 12h14l3-12-6 7-4-5-4 5-6-7z" />
                              <path d="M4 20h16" />
                            </svg>
                          )}
                        </div>
                        <div className="pe-tier-title-wrap">
                          <h3>{tier.name}</h3>
                          <p className="pe-tier-subtitle">
                            {tier.description ||
                              `Unlock at ₹${tier.minimumSpend.toLocaleString("en-IN")} eligible spend.`}
                          </p>
                        </div>
                      </div>

                      <hr className="pe-tier-divider" />

                      <div className="pe-tier-rate-box">
                        <span className="pe-tier-rate-text">
                          Earn: {tier.pointsPer100 ?? 7} Pure Points / ₹100
                        </span>
                      </div>

                      <Link href="/shop" className={`pe-tier-action-btn ${btnClass}`}>
                        {defaultLabel}
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      </main>
    </SiteFrame>
  );
}
