import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  metadataBase: new URL("https://pureera.co.in"),
  title: {
    default: "Pure Era | Pure & Natural Seasonings, Herbs & Spices",
    template: "%s | Pure Era Spices",
  },
  description:
    "Pure Era brings 100% natural, farm-fresh herbs, gourmet seasonings, dehydrated vegetables, and spices crafted with zero artificial colors, zero preservatives, and no MSG.",
  icons: {
    icon: [
      { url: "/assets/images/logo/favicon.webp", type: "image/webp" },
      { url: "/assets/images/logo/favicon.png", type: "image/png" },
    ],
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&family=Nunito:wght@600;700;800;900&family=Oswald:wght@600;700&family=Playfair+Display:ital,wght@0,400;0,700;0,900;1,400;1,700;1,900&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        {/* eslint-disable-next-line @next/next/no-css-tags -- Keep legacy relative asset URLs intact. */}
        <link rel="stylesheet" href="/assets/css/style.min.css" />
        {/* eslint-disable-next-line @next/next/no-css-tags -- Keep the legacy stylesheet globally loaded. */}
        <link rel="stylesheet" href="/assets/css/storefront.css" />
      </head>
      <body>{children}</body>
    </html>
  );
}
