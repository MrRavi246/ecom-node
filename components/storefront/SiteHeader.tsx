"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { AccountCartStatus } from "./AccountCartStatus";

const ANNOUNCEMENTS = [
  { icon: "🌱", bold: "100% Organic & Natural", rest: "Seasonings & Spices" },
  { icon: "🚚", bold: "Free Shipping", rest: "on all orders above ₹249 across India" },
  { icon: "✨", bold: "100% Artificial color", rest: "& Preservative Free" },
] as const;

const categories = [
  [
    "Signature Seasonings",
    "Flavourful blends & gourmet seasoning mixes",
    "/assets/images/icons/cat_signature_seasonings_card.svg",
  ],
  [
    "Culinary Spices",
    "Pure single-origin powders & whole spices",
    "/assets/images/icons/culinary_spices.svg",
  ],
  [
    "Cooking Ingredients",
    "Garlic, onion powders, salts & kitchen staples",
    "/assets/images/icons/cat_cooking_ingredients_card.svg",
  ],
  [
    "Premium Herbs",
    "Aromatic oregano, basil, chilli flakes & herbs",
    "/assets/images/icons/cat_premium_herbs_card.svg",
  ],
  [
    "Gift Box",
    "Curated spice boxes & luxury gift hampers",
    "/assets/images/icons/cat_gift_box_card.svg",
  ],
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [mobileShopOpen, setMobileShopOpen] = useState(false);
  const [mobileQuery, setMobileQuery] = useState("");
  const [announcement, setAnnouncement] = useState<{
    index: number;
    exitIndex: number | null;
    exitDir: "prev" | "next";
  }>({ index: 0, exitIndex: null, exitDir: "prev" });

  function handleMobileSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const q = mobileQuery.trim();
    setMobileMenuOpen(false);
    router.push(q ? `/shop?search=${encodeURIComponent(q)}` : "/shop");
  }

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setAnnouncement((prev) => ({
        index: (prev.index + 1) % ANNOUNCEMENTS.length,
        exitIndex: prev.index,
        exitDir: "prev",
      }));
    }, 4500);
    return () => window.clearInterval(timer);
  }, []);

  const stepAnnouncement = (dir: -1 | 1) => {
    setAnnouncement((prev) => ({
      index: (prev.index + dir + ANNOUNCEMENTS.length) % ANNOUNCEMENTS.length,
      exitIndex: prev.index,
      exitDir: dir > 0 ? "prev" : "next",
    }));
  };

  const isTransparentHero = pathname === "/" || pathname === "/about";

  return (
    <>
      <div id="top" />
      <div
        className={`top-announcement-bar${scrolled ? " is-hidden" : ""}`}
        id="topAnnouncementBar"
      >
        <div className="announcement-wrapper">
          <button
            type="button"
            className="announcement-nav-btn"
            aria-label="Previous announcement"
            onClick={() => stepAnnouncement(-1)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <div className="announcement-text-slider" aria-live="polite">
            {ANNOUNCEMENTS.map((item, idx) => {
              const isActive = idx === announcement.index;
              const isExiting = idx === announcement.exitIndex && !isActive;
              const cls = isActive
                ? "announcement-item active"
                : isExiting
                  ? `announcement-item exit-${announcement.exitDir}`
                  : "announcement-item";
              return (
                <div className={cls} key={item.bold}>
                  <span className="announcement-icon" aria-hidden="true">
                    {item.icon}
                  </span>
                  <span>
                    <strong>{item.bold}</strong> {item.rest}
                  </span>
                </div>
              );
            })}
          </div>
          <button
            type="button"
            className="announcement-nav-btn"
            aria-label="Next announcement"
            onClick={() => stepAnnouncement(1)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
        </div>
      </div>
      <nav
        className={`navbar${!isTransparentHero ? " navbar-solid" : ""}${scrolled ? " scrolled" : ""}`}
        id="navbar"
        aria-label="Main navigation"
      >
        <Link href="/" className="nav-logo" aria-label="Pure Era home">
          <Image
            src="/assets/images/logo/Pure%20Era.webp"
            alt="Pure Era"
            width={180}
            height={48}
            priority
          />
        </Link>
        <ul className="nav-menu">
          <li>
            <Link href="/" className={pathname === "/" ? "nav-link-active" : undefined}>
              Home
            </Link>
          </li>
          <li className="nav-item-dropdown">
            <Link
              href="/shop"
              className={pathname.startsWith("/shop") ? "nav-link-active" : undefined}
            >
              Shop <span className="dropdown-arrow">▾</span>
            </Link>
            <ul className="nav-dropdown-menu">
              <li>
                <Link href="/shop">
                  <span className="dropdown-icon">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/assets/images/icons/all_products.svg"
                      alt="All Products"
                      width={38}
                      height={38}
                      loading="lazy"
                    />
                  </span>
                  <span className="dropdown-text">
                    <span className="dropdown-title">All Products</span>
                    <span className="dropdown-desc">
                      Explore full range of spices &amp; seasonings
                    </span>
                  </span>
                </Link>
              </li>
              {categories.map(([category, detail, iconSrc]) => (
                <li key={category}>
                  <Link href={`/shop?category=${encodeURIComponent(category)}`}>
                    <span className="dropdown-icon">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={iconSrc}
                        alt={category}
                        width={38}
                        height={38}
                        loading="lazy"
                      />
                    </span>
                    <span className="dropdown-text">
                      <span className="dropdown-title">{category}</span>
                      <span className="dropdown-desc">{detail}</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </li>
          <li>
            <Link href="/about" className={pathname === "/about" ? "nav-link-active" : undefined}>
              About
            </Link>
          </li>
          <li>
            <Link href="/PureEra-CookBook/">Cook Book</Link>
          </li>
          <li>
            <Link href="/blog" className={pathname.startsWith("/blog") ? "nav-link-active" : undefined}>
              Blog
            </Link>
          </li>
          <li>
            <Link href="/loyalty" className={pathname === "/loyalty" ? "nav-link-active" : undefined}>
              Reward
            </Link>
          </li>
        </ul>
        <div className="nav-icons">
          <Link href="/shop" className="nav-icon-btn" aria-label="Search">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
          </Link>
          <AccountCartStatus />
          <button
            type="button"
            className="mobile-menu-trigger"
            aria-label="Open navigation menu"
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen(true)}
          >
            ☰
          </button>
        </div>
      </nav>

      {mobileMenuOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="mobile-drawer-overlay" role="dialog" aria-modal="true" aria-label="Mobile navigation">
            <div className="mobile-drawer-backdrop" onClick={() => setMobileMenuOpen(false)} />
            <aside className="mobile-drawer-panel">
              <div className="mobile-drawer-header">
                <Link href="/" onClick={() => setMobileMenuOpen(false)}>
                  <Image
                    src="/assets/images/logo/Pure%20Era.webp"
                    alt="Pure Era"
                    width={132}
                    height={36}
                  />
                </Link>
                <button
                  type="button"
                  className="mobile-drawer-close"
                  aria-label="Close navigation menu"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  ✕
                </button>
              </div>

              <form className="mobile-drawer-search" onSubmit={handleMobileSearch}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <circle cx="11" cy="11" r="8" />
                  <path d="m21 21-4.35-4.35" />
                </svg>
                <input
                  type="search"
                  placeholder="Search spices..."
                  value={mobileQuery}
                  onChange={(e) => setMobileQuery(e.currentTarget.value)}
                  aria-label="Search spices"
                />
                <button type="submit">Go</button>
              </form>

              <nav className="mobile-drawer-nav" aria-label="Mobile links">
                <Link
                  href="/"
                  className={`mobile-drawer-link${pathname === "/" ? " is-active" : ""}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                    <polyline points="9 22 9 12 15 12 15 22" />
                  </svg>
                  <span>Home</span>
                </Link>

                <div className="mobile-drawer-group">
                  <button
                    type="button"
                    className={`mobile-drawer-link${pathname.startsWith("/shop") ? " is-active" : ""}`}
                    onClick={() => setMobileShopOpen((prev) => !prev)}
                  >
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                      <line x1="3" y1="6" x2="21" y2="6" />
                      <path d="M16 10a4 4 0 0 1-8 0" />
                    </svg>
                    <span>Shop Spices</span>
                    <span className="mobile-drawer-caret">{mobileShopOpen ? "▴" : "▾"}</span>
                  </button>
                  {mobileShopOpen && (
                    <div className="mobile-drawer-sublinks">
                      <Link href="/shop" onClick={() => setMobileMenuOpen(false)}>
                        All Products
                      </Link>
                      {categories.map(([category]) => (
                        <Link
                          key={category}
                          href={`/shop?category=${encodeURIComponent(category)}`}
                          onClick={() => setMobileMenuOpen(false)}
                        >
                          {category}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  href="/about"
                  className={`mobile-drawer-link${pathname === "/about" ? " is-active" : ""}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                  </svg>
                  <span>About Pure Era</span>
                </Link>

                <Link
                  href="/PureEra-CookBook/"
                  className="mobile-drawer-link"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
                    <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
                  </svg>
                  <span>Cook Book &amp; Recipes</span>
                </Link>

                <Link
                  href="/blog"
                  className={`mobile-drawer-link${pathname.startsWith("/blog") ? " is-active" : ""}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                  <span>Recipes &amp; Blog</span>
                </Link>

                <Link
                  href="/loyalty"
                  className={`mobile-drawer-link${pathname === "/loyalty" ? " is-active" : ""}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                  <span>Reward</span>
                </Link>

                <Link
                  href="/login"
                  className={`mobile-drawer-link${pathname === "/login" ? " is-active" : ""}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                  <span>Sign In / Register</span>
                </Link>

                <Link
                  href="/cart"
                  className={`mobile-drawer-link${pathname === "/cart" ? " is-active" : ""}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <circle cx="9" cy="21" r="1" />
                    <circle cx="20" cy="21" r="1" />
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                  </svg>
                  <span>Cart</span>
                </Link>
              </nav>

              <div className="mobile-drawer-footer">
                <div className="mobile-drawer-trust">
                  <span>✓ 100% Pure &amp; Natural</span>
                  <span>🚚 Free Shipping &gt; ₹249</span>
                </div>
                <Link
                  href="/shop"
                  className="mobile-drawer-cta"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Explore Spices Catalog →
                </Link>
              </div>
            </aside>
          </div>,
          document.body,
        )}
    </>
  );
}
