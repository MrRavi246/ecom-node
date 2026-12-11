import Image from "next/image";
import Link from "next/link";
import { AccountCartStatus } from "./AccountCartStatus";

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
  return (
    <>
      <div className="top-announcement-bar" id="top">
        <div className="announcement-wrapper">
          <span className="announcement-icon" aria-hidden="true">
            🌱
          </span>
          <span className="announcement-text">
            <strong>100% Organic &amp; Natural</strong> Seasonings &amp; Spices
          </span>
        </div>
      </div>
      <nav className="navbar" id="navbar" aria-label="Main navigation">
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
            <Link href="/">Home</Link>
          </li>
          <li className="nav-item-dropdown">
            <Link href="/shop">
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
            <Link href="/about">About</Link>
          </li>
          <li>
            <Link href="/PureEra-CookBook/">Cook Book</Link>
          </li>
          <li>
            <Link href="/blog">Blog</Link>
          </li>
          <li>
            <Link href="/loyalty">Reward</Link>
          </li>
        </ul>
        <div className="nav-icons">
          <form action="/shop" method="get" className="nav-search-form">
            <label className="sr-only" htmlFor="nav-search">
              Search products
            </label>
            <input id="nav-search" name="search" placeholder="Search" />
            <button type="submit" aria-label="Search">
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
            </button>
          </form>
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

