import type { ReactNode } from "react";
import { JsonLd } from "./JsonLd";

export type PolicyKey =
  | "privacy"
  | "terms"
  | "shipping"
  | "refund";

type PolicySection = {
  heading?: string;
  paragraphs?: string[];
  bullets?: string[];
  callout?: { title: string; text: string };
};

type PolicyDetails = {
  title: string;
  description: string;
  label: string;
  date: string;
  helpTitle: string;
  helpText: string;
  helpLink: string;
  helpLinkText: string;
  acknowledgement: { title: string; text: string };
  sections: PolicySection[];
};

const policies: Record<PolicyKey, PolicyDetails> = {
  privacy: {
    title: "Privacy Policy | Pure Era Spices",
    description:
      "Pure Era Privacy Policy - Learn how Pure Era Natural Products LLP collects, protects, and handles customer data with complete transparency.",
    label: "Legal Compliance",
    date: "Effective Date: July 24, 2026 • Owned & Operated by PureEra Natural Products LLP",
    helpTitle: "Have Questions?",
    helpText: "Our support team is here to assist with any privacy or data requests.",
    helpLink: "/profile#tab-settings",
    helpLinkText: "Contact Support",
    acknowledgement: {
      title: "Thank You For Trusting PureEra",
      text: "We remain committed to protecting your privacy and handling your personal information responsibly, transparently, and securely.",
    },
    sections: [
      {
        paragraphs: [
          'Welcome to www.pureera.co.in ("Website"), owned and operated by PureEra Natural Products LLP ("PureEra", "Company", "we", "our", or "us").',
          "At PureEra, we value your trust and respect your privacy. We are committed to protecting your personal information and handling it responsibly, transparently, and in accordance with applicable laws. This Privacy Policy explains how we collect, use, store, disclose, and safeguard your personal information when you visit our Website, create an account, place an order, subscribe to our communications, or interact with us.",
        ],
        callout: {
          title: "Consent Acknowledgement",
          text: "By accessing or using our Website, you acknowledge that you have read, understood, and agreed to this Privacy Policy.",
        },
      },
      {
        heading: "1. Scope of this Privacy Policy",
        paragraphs: ["This Privacy Policy applies to personal information collected through:"],
        bullets: [
          "Official Website: www.pureera.co.in",
          "Official PureEra customer support channels",
          "Official email & WhatsApp communications",
          "Marketing campaigns operated by PureEra",
          "Other official online services operated by PureEra",
        ],
      },
      {
        heading: "2. Information We Collect",
        paragraphs: [
          "Depending on how you interact with us, we may collect the following categories of information:",
          "Personal Information: Full Name, Mobile Number, Email Address, Billing Address, and Shipping Address that you voluntarily provide.",
          "Order Information: Order Number, Products Purchased, Quantity, Order Value, Payment & Delivery Status, and Purchase History.",
          "Technical Information: IP Address, Browser Type, Device Type, Operating System, Date & Time of Visit, Pages Visited, and Referral Source collected automatically for analytics.",
        ],
      },
      {
        heading: "3. Payment Information",
        paragraphs: [
          "Online payments made through our Website are processed by trusted third-party payment service providers.",
        ],
        callout: {
          title: "No Card/Banking Data Stored",
          text: "PureEra does NOT collect, store, or have access to your Credit/Debit Card numbers, CVV, Card PINs, or Net Banking passwords.",
        },
      },
      {
        heading: "4. How We Use Your Information",
        bullets: [
          "Order fulfilment: Processing purchases, confirming orders, and shipping packages.",
          "Customer support: Responding to enquiries, resolving complaints, and providing assistance.",
          "User experience: Improving Website functionality, performance, and usability.",
          "Security & fraud prevention: Detecting fraudulent transactions and protecting user accounts.",
          "Legal compliance: Complying with applicable statutory laws and regulations in India.",
        ],
      },
      {
        heading: "5. Cookies & Similar Technologies",
        paragraphs: [
          "Our Website uses cookies to keep your shopping cart active, remember user preferences, and analyze visitor traffic patterns. You can manage or disable cookies in your browser settings, though some store features may be limited.",
        ],
      },
      {
        heading: "6. Information Sharing & Third Parties",
        paragraphs: [
          "PureEra respects your privacy. We do not sell, rent, or trade your personal information. We only share limited data with delivery partners, payment gateways, and IT infrastructure service providers strictly required to fulfill services.",
        ],
      },
      {
        heading: "7. Data Security & Retention",
        paragraphs: [
          "We implement administrative, technical, and physical security controls (including SSL encryption and restricted system access) to safeguard your data. We retain personal information only for as long as necessary for order fulfillment, tax compliance, and business records.",
        ],
      },
      {
        heading: "8. Your Rights & Contact",
        paragraphs: [
          "You have the right to access, correct, or request deletion of your personal account data or opt out of promotional communications at any time.",
          "For any privacy-related requests or questions, please reach out to:",
        ],
        callout: {
          title: "PureEra Natural Products LLP",
          text: "Spark Tower, Andheri West, Mumbai, MH 400053\nEmail: support@pureera.co.in | Call: +91 98765 43210",
        },
      },
    ],
  },
  terms: {
    title: "Terms & Conditions | Pure Era Spices",
    description:
      "Pure Era Terms & Conditions - Review terms governing online purchases, pricing, intellectual property, and service conditions on Pure Era.",
    label: "Legal Terms",
    date: "Effective Date: July 24, 2026 • Governing Rules for www.pureera.co.in",
    helpTitle: "Need Clarification?",
    helpText: "Our legal and operations team is available for any questions regarding our terms.",
    helpLink: "/profile#tab-settings",
    helpLinkText: "Contact Us",
    acknowledgement: {
      title: "Legal Binding Agreement",
      text: "By accessing or purchasing from www.pureera.co.in, you confirm that you have carefully read, understood, and agreed to abide by these Terms & Conditions.",
    },
    sections: [
      {
        paragraphs: [
          'Welcome to www.pureera.co.in ("Website"), owned and operated by PureEra Natural Products LLP ("PureEra", "Company", "we", "our", or "us").',
          'These Terms & Conditions ("Terms") govern your access to and use of our Website, as well as the purchase of products offered through the Website and any authorized online sales channels. By using our Website, you agree to be bound by these Terms.',
        ],
      },
      {
        heading: "1. About PureEra & User Eligibility",
        paragraphs: [
          "PureEra Natural Products LLP is an Indian company engaged in the manufacturing, marketing, and sale of 100% natural food products and spice blends.",
          "You represent that you are at least 18 years of age (or browsing under parental supervision) and possess legal capacity to enter into binding purchases under Indian law.",
        ],
      },
      {
        heading: "2. Product Claims & Natural Variations",
        paragraphs: [
          "Because our spices are sourced directly from natural crops without artificial food dyes, slight variations in color, particle size, or aroma between batches are completely normal and demonstrate product authenticity.",
        ],
        bullets: [
          "100% Vegetarian products.",
          "No added artificial synthetic colors.",
          "All ingredient declarations and nutritional facts are clearly printed on each package label.",
        ],
      },
      {
        heading: "3. Pricing, Taxes & Secure Payments",
        paragraphs: [
          "All product prices are quoted in Indian Rupees (INR). We accept UPI (Google Pay, PhonePe, Paytm), Credit/Debit Cards, Net Banking, and COD.",
        ],
      },
      {
        heading: "4. Intellectual Property & Copyright",
        paragraphs: [
          "All logos, brand names, product packaging artwork, photographs, recipes, and web designs on www.pureera.co.in are the exclusive intellectual property of PureEra Natural Products LLP. Unauthorized copying or redistribution is strictly prohibited.",
        ],
      },
      {
        heading: "5. Governing Law & Jurisdiction",
        paragraphs: [
          "These Terms & Conditions shall be governed by and interpreted in accordance with the laws of India. Any disputes shall be subject to the exclusive jurisdiction of the competent courts located in Rajkot, Gujarat, India.",
        ],
      },
    ],
  },
  shipping: {
    title: "Shipping Policy | Pure Era Spices",
    description:
      "Pure Era Shipping Policy - Learn about pan-India shipping, free delivery thresholds, courier partners, and order tracking.",
    label: "Nationwide Delivery",
    date: "Effective Date: July 24, 2026 • Fast, Reliable Shipping Across India",
    helpTitle: "Need Order Tracking?",
    helpText: "Track your active order and AWB details directly from your account dashboard.",
    helpLink: "/profile#tab-orders",
    helpLinkText: "Track My Order",
    acknowledgement: {
      title: "Delivered With Care & Freshness",
      text: "Thank you for choosing PureEra. We are committed to delivering every order with care, reliability, and the quality you expect from our brand.",
    },
    sections: [
      {
        paragraphs: [
          'Welcome to www.pureera.co.in ("Website"), owned and operated by PureEra Natural Products LLP.',
          "At PureEra, we are committed to delivering your order safely, efficiently, and in a timely manner. This Shipping Policy explains how we process, dispatch, ship, and deliver orders placed through our Website.",
        ],
      },
      {
        heading: "1. Service Availability",
        paragraphs: [
          "At present, PureEra delivers products only within India through our official Website. We do not currently offer international shipping.",
        ],
      },
      {
        heading: "2. Order Processing & Dispatch Timelines",
        paragraphs: ["Once your order is successfully placed and confirmed, our fulfillment team prepares it for dispatch."],
        bullets: [
          "Processing Time: Orders are generally processed and packed within 1–2 Business Days.",
          "Business Days: Monday to Friday (excluding public holidays observed by PureEra).",
          "During major festivals, promotional sales, or weather disruptions, dispatch may take slightly longer.",
        ],
      },
      {
        heading: "3. Estimated Delivery Timelines",
        paragraphs: [
          "After dispatch, most shipments across India are estimated to arrive within 7–8 Business Days.",
        ],
        callout: {
          title: "Express Dispatch & Free Shipping",
          text: "Orders above ₹249 qualify for FREE Standard Shipping. A nominal ₹50 delivery charge applies to orders under ₹249. Cash on Delivery (COD) orders incur an additional ₹50 COD fee.",
        },
      },
      {
        heading: "4. Shipping Partners & Live Tracking",
        paragraphs: [
          "PureEra collaborates with premier logistics partners (Bluedart, Delhivery, Shadowfax, India Post) to ensure safe transit of your spice jars.",
          "Upon dispatch, you will receive an AWB tracking number via Email, SMS, and WhatsApp. You can also view live tracking updates under your User Account Orders section.",
        ],
      },
      {
        heading: "5. Customer Responsibilities",
        paragraphs: ["To guarantee smooth delivery, please ensure:"],
        bullets: [
          "Complete & correct delivery address with landmark and valid pincode.",
          "Working mobile phone number for OTP verification / courier call.",
          "Availability at the destination address to receive the parcel.",
        ],
      },
      {
        heading: "6. Damaged or Lost Shipments",
        paragraphs: ["If a package arrives visibly damaged or tampered with:"],
        callout: {
          title: "Unboxing Verification",
          text: "Please take photographs of the outer box and record a continuous unboxing video prior to opening. Contact our support team within 48 hours of delivery.",
        },
      },
    ],
  },
  refund: {
    title: "Return, Refund & Cancellation Policy | Pure Era Spices",
    description:
      "Pure Era Return & Refund Policy - Understand order cancellation, transit replacement procedures, and transparent refund timelines.",
    label: "Fair & Transparent Protection",
    date: "Effective Date: July 24, 2026 • Food Safety & Customer Guarantee Guidelines",
    helpTitle: "Need Immediate Help?",
    helpText: "Report damaged or missing items within 48 hours for fast replacement.",
    helpLink: "/profile#tab-settings",
    helpLinkText: "Raise Claim",
    acknowledgement: {
      title: "Your Satisfaction Guaranteed",
      text: "Thank you for choosing PureEra. We appreciate your trust and remain committed to providing high-quality products along with fair, transparent support.",
    },
    sections: [
      {
        paragraphs: [
          'Welcome to www.pureera.co.in ("Website"), owned and operated by PureEra Natural Products LLP.',
          "At PureEra, we are committed to delivering high-quality food products and ensuring a fair, transparent, and customer-focused shopping experience. Due to the nature of food products, returns and cancellations are subject to specific safety guidelines detailed below.",
        ],
      },
      {
        heading: "1. Order Cancellation Rules",
        paragraphs: [
          "Before Dispatch: Customers may cancel their order free of charge before it has been dispatched by contacting Customer Support. Pre-paid orders cancelled before dispatch will receive a 100% refund.",
          "After Dispatch: Once an order has been picked up by the courier partner, it cannot be cancelled in transit.",
        ],
      },
      {
        heading: "2. Non-Returnable Food Items",
        paragraphs: [
          "For reasons of hygiene, food safety, and quality assurance, food items (spices, seasonings, herbs) that have been successfully delivered are non-returnable unless eligible for replacement due to damage or defect.",
        ],
        callout: {
          title: "Items Excluded From General Return",
          text: "Opened jars, used spices, improperly stored items, or items reported after 48 hours of delivery are not eligible for return.",
        },
      },
      {
        heading: "3. Replacement & Defect Coverage",
        paragraphs: ["PureEra will send a free replacement if your order arrives in any of the following conditions:"],
        bullets: [
          "Wrong product delivered.",
          "Package or seal received in a damaged / broken condition.",
          "Manufacturing defect or missing items from the package.",
          "Product significantly different from the confirmed order.",
        ],
      },
      {
        heading: "4. How to File a Claim (48-Hour Window)",
        paragraphs: ["Please report any damage or delivery defect within 48 hours of delivery with the following evidence:"],
        bullets: [
          "Order Number and Customer Name.",
          "Clear photographs of the damaged product and outer shipping box label.",
          "A continuous unboxing video showing the unopened parcel to verification.",
        ],
      },
      {
        heading: "5. Refund Processing Timelines",
        paragraphs: [
          "If a replacement cannot be fulfilled due to stock unavailability or an order is cancelled prior to dispatch, eligible refunds will be initiated within 24–48 hours.",
          "Refunds are credited back to your original payment method (UPI / Credit Card / Bank Account) and typically reflect within 5–7 working days depending on your financial institution.",
        ],
      },
    ],
  },
};

const linkData = [
  ["privacy", "Privacy Policy", "/privacy-policy"],
  ["shipping", "Shipping Policy", "/shipping-policy"],
  ["refund", "Return & Refund", "/refund-policy"],
  ["terms", "Terms & Conditions", "/terms-conditions"],
] as const;

function paragraph(text: string): ReactNode {
  return <p className="policy-text" key={text}>{text}</p>;
}

export function PolicyPage({ policy }: { policy: PolicyKey }) {
  const details = policies[policy];
  const canonical = `https://pureera.co.in/${policy === "terms" ? "terms-conditions" : policy === "privacy" ? "privacy-policy" : `${policy}-policy`}`;
  return (
    <>
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "WebPage",
          "@id": `${canonical}#webpage`,
          name: details.title,
          description: details.description,
          url: canonical,
          publisher: { "@id": "https://pureera.co.in/#organization" },
        }}
      />
      <section className="policy-hero-section">
        <div className="policy-hero-inner">
          <span className="policy-pill">{details.label}</span>
          <h1 className="policy-hero-title">
            {details.title.replace(" | Pure Era Spices", "")}
          </h1>
          <p className="policy-hero-desc">{details.date}</p>
          <nav className="policy-tabs-nav" aria-label="Legal policies">
            {linkData.map(([key, label, href]) => (
              <a
                className={`policy-tab-link${key === policy ? " active" : ""}`}
                href={href}
                key={key}
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </section>
      <main className="policy-main-section">
        <div className="policy-layout-grid">
          <aside className="policy-sidebar">
            <div className="policy-sidebar-card">
              <h2 className="policy-sidebar-title">Legal Documents</h2>
              <ul className="policy-menu-list">
                {linkData.map(([key, label, href]) => (
                  <li key={key}>
                    <a href={href} aria-current={key === policy ? "page" : undefined}>
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
              <div className="policy-quick-help">
                <h3>{details.helpTitle}</h3>
                <p>{details.helpText}</p>
                <a className="btn-policy-contact" href={details.helpLink}>
                  {details.helpLinkText}
                </a>
              </div>
            </div>
          </aside>
          <article className="policy-content-card">
            {details.sections.map((section, index) => (
              <section className="policy-section-block" key={section.heading ?? `intro-${index}`}>
                {section.heading && (
                  <h2 className="policy-sec-title">{section.heading}</h2>
                )}
                {section.paragraphs?.map(paragraph)}
                {section.bullets && (
                  <ul className="policy-bullets">
                    {section.bullets.map((item) => <li key={item}>{item}</li>)}
                  </ul>
                )}
                {section.callout && (
                  <div className="policy-callout">
                    <h3 className="policy-callout-title">{section.callout.title}</h3>
                    <p className="policy-callout-text">{section.callout.text}</p>
                  </div>
                )}
              </section>
            ))}
            <div className="policy-ack-box">
              <h2>{details.acknowledgement.title}</h2>
              <p>{details.acknowledgement.text}</p>
            </div>
          </article>
        </div>
      </main>
    </>
  );
}

export function getPolicyMetadata(policy: PolicyKey) {
  return policies[policy];
}

