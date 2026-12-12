import { cacheLife } from "next/cache";
import Link from "next/link";

const policyLinks = [
  ["Shipping Policy", "/shipping-policy"],
  ["Return & Refund Policy", "/refund-policy"],
  ["Privacy Policy", "/privacy-policy"],
  ["Terms & Conditions", "/terms-conditions"],
] as const;

const trustItems = [
  {
    title: "100% Pure & Natural",
    desc: "Zero artificial colors, preservatives, or MSG",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <path d="m9 12 2 2 4-4" />
      </svg>
    ),
  },
  {
    title: "Airtight",
    desc: "Sealed in moisture-lock jar & ziplock",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
        <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
        <line x1="12" y1="22.08" x2="12" y2="12" />
      </svg>
    ),
  },
  {
    title: "Express Delivery",
    desc: "Fast doorstep delivery across India",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="1" y="3" width="15" height="13" rx="2" />
        <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
        <circle cx="5.5" cy="18.5" r="2.5" />
        <circle cx="18.5" cy="18.5" r="2.5" />
      </svg>
    ),
  },
  {
    title: "50,000+ Happy Homes",
    desc: "Loved by families for authentic taste & everyday convenience",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M7 10v12" />
        <path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z" />
      </svg>
    ),
  },
] as const;

async function getCopyrightYear() {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 172800 });
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const year = await getCopyrightYear();
  return (
    <div className="site-footer-wrapper">
      <footer className="site-footer" id="footer">
        <div className="footer-wave-top" aria-hidden="true">
          <svg viewBox="0 0 1440 80" preserveAspectRatio="none">
            <path
              d="M0,24 L110,36 L205,46 L290,34 L420,30 L550,32 L665,24 L760,30 L855,40 L965,24 L1110,6 L1240,4 L1360,14 L1440,22 L1440,80 L0,80 Z"
              fill="currentColor"
            />
          </svg>
        </div>
        <div className="footer-content">
          <div className="footer-grid">
            <div className="footer-col">
              <h2 className="footer-heading">Quick Links</h2>
              <ul className="footer-links">
                <li>
                  <Link href="/about">About Us</Link>
                </li>
                <li>
                  <Link href="/PureEra-CookBook/">Cook Book &amp; Recipes</Link>
                </li>
                <li>
                  <Link href="/blog">Blog List</Link>
                </li>
                <li>
                  <Link href="/loyalty">Pure Era Circle Rewards</Link>
                </li>
                {policyLinks.map(([label, href]) => (
                  <li key={href}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="footer-col">
              <h2 className="footer-heading">Our Company</h2>
              <ul className="footer-links">
                <li>
                  <Link href="/profile">My Account</Link>
                </li>
                <li>
                  <Link href="/cart">Cart</Link>
                </li>
                <li>
                  <Link href="/checkout">Checkout</Link>
                </li>
                <li>
                  <Link href="/profile#tab-orders">Orders</Link>
                </li>
                <li>
                  <Link href="/shop">Search</Link>
                </li>
                <li>
                  <Link href="/profile#tab-settings">Settings</Link>
                </li>
              </ul>
            </div>
            <div className="footer-col footer-contact-info">
              <h2 className="footer-heading">Customer Service</h2>
              <p>
                <strong>Address:</strong> Pure Era Natural Products LLP,
                New Shubhash B, Kothariya Main Road, Rajkot - 360002
              </p>
              <p>
                <strong>Call:</strong> <a href="tel:+919484888828">+91 94848 88828</a>
              </p>
              <p>
                <strong>Email:</strong>{" "}
                <a href="mailto:support@pureera.co.in">support@pureera.co.in</a>
              </p>
            </div>
            <div className="footer-col footer-distributor-col">
              <div className="distributor-card-highlight">
                <div className="distributor-badge">
                  <span className="distributor-badge-dot" aria-hidden="true" />
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                  </svg>
                  <span>BUSINESS OPPORTUNITY</span>
                </div>
                <h2 className="distributor-heading">Become a Distributor</h2>
                <p className="distributor-text">
                  Partner with Pure Era! Join our rapidly growing network of
                  stockists &amp; distributors across India.
                </p>
                <Link href="/distributors" className="btn-distributor-apply">
                  Become a Partner →
                </Link>
              </div>
            </div>
          </div>
          <div className="footer-bottom">
            <p className="footer-copyright">© {year} Pure Era - For You. All Rights Reserved.</p>
            <div className="footer-payments" aria-label="Accepted payment methods">
              <span className="footer-payment-badge pay-visa">VISA</span>
              <span className="footer-payment-badge pay-mc">MC</span>
              <span className="footer-payment-badge pay-amex">AMEX</span>
              <span className="footer-payment-badge pay-paypal">PAYPAL</span>
              <span className="footer-payment-badge pay-diners">DINERS</span>
              <span className="footer-payment-badge pay-discover">DISCOVER</span>
            </div>
            <div className="footer-bottom-right">
              <div className="footer-socials" aria-label="Social media">
                <a href="https://facebook.com" target="_blank" rel="noreferrer" aria-label="Facebook">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
                  </svg>
                </a>
                <a href="https://instagram.com" target="_blank" rel="noreferrer" aria-label="Instagram">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                  </svg>
                </a>
                <a href="https://x.com" target="_blank" rel="noreferrer" aria-label="X">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                  </svg>
                </a>
              </div>
              <a href="#top" className="footer-back-to-top" aria-label="Back to top">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="18 15 12 9 6 15" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
