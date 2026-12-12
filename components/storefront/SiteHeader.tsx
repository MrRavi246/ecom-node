"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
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
  const [scrolled, setScrolled] = useState(false);
  const [announcement, setAnnouncement] = useState<{
    index: number;
    exitIndex: number | null;
    exitDir: "prev" | "next";
  }>({ index: 0, exitIndex: null, exitDir: "prev" });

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
          <details className="mobile-nav-menu">
            <summary aria-label="Open navigation menu">☰</summary>
            <ul className="mobile-drawer-menu">
              <li>
                <Link href="/">Home</Link>
              </li>
              <li>
                <Link href="/shop">Shop Spices</Link>
              </li>
              <li>
                <Link href="/about">About Pure Era</Link>
              </li>
              <li>
                <Link href="/PureEra-CookBook/">Cook Book &amp; Recipes</Link>
              </li>
              <li>
                <Link href="/blog">Recipes &amp; Blog</Link>
              </li>
              <li>
                <Link href="/loyalty">Reward</Link>
              </li>
              <li>
                <Link href="/login">Sign In / Register</Link>
              </li>
              <li>
                <Link href="/cart">Cart</Link>
              </li>
            </ul>
          </details>
        </div>
      </nav>
    </>
  );
}
