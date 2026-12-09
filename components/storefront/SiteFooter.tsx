import { cacheLife } from "next/cache";
import Image from "next/image";
import Link from "next/link";

const policyLinks = [
  ["Shipping Policy", "/shipping-policy"],
  ["Return & Refund Policy", "/refund-policy"],
  ["Privacy Policy", "/privacy-policy"],
  ["Terms & Conditions", "/terms-conditions"],
] as const;

async function getCopyrightYear() {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 86400, expire: 172800 });
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const year = await getCopyrightYear();
  return (
    <footer className="site-footer" id="footer">
      <div className="footer-wave-top">
        <Image
          src="/assets/images/animation/1.webp"
          alt=""
          width={1440}
          height={120}
          loading="lazy"
          decoding="async"
        />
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
            </ul>
          </div>
          <div className="footer-col footer-contact-info">
            <h2 className="footer-heading">Customer Service</h2>
            <p>
              <strong>Address:</strong> Pure Era Natural Products LLP,
              Kothariya Main Road, Rajkot - 360002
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
              <div className="distributor-badge">BUSINESS OPPORTUNITY</div>
              <h2 className="distributor-heading">Become a Distributor</h2>
              <p className="distributor-text">
                Partner with Pure Era and join our growing network of stockists
                and distributors across India.
              </p>
              <Link href="/distributors" className="btn-distributor-apply">
                Become a Partner →
              </Link>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>© {year} Pure Era - For You. All Rights Reserved.</p>
          <div className="footer-payments" aria-label="Accepted payment methods">
            VISA · MC · AMEX · PayPal · Diners · Discover
          </div>
          <a href="#top" className="footer-back-to-top">
            Back to top ↑
          </a>
        </div>
      </div>
    </footer>
  );
}

