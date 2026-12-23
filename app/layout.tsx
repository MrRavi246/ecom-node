import type { Metadata } from "next";
import { Inter, Nunito, Oswald, Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import type { ReactNode } from "react";
import { Preloader } from "@/components/storefront/Preloader";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-inter",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
  variable: "--font-jakarta",
});

const nunito = Nunito({
  subsets: ["latin"],
  weight: ["600", "700", "800", "900"],
  display: "swap",
  variable: "--font-nunito",
});

const oswald = Oswald({
  subsets: ["latin"],
  weight: ["600", "700"],
  display: "swap",
  variable: "--font-oswald",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "700", "900"],
  style: ["normal", "italic"],
  display: "swap",
  variable: "--font-playfair",
});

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
  const fontClasses = `${inter.variable} ${plusJakarta.variable} ${nunito.variable} ${oswald.variable} ${playfair.variable}`;
  return (
    <html lang="en" className={fontClasses}>
      <head>
        {/* eslint-disable-next-line @next/next/no-css-tags -- Keep legacy relative asset URLs intact. */}
        <link rel="stylesheet" href="/assets/css/style.min.css" />
        {/* eslint-disable-next-line @next/next/no-css-tags -- Keep the legacy stylesheet globally loaded. */}
        <link rel="stylesheet" href="/assets/css/storefront.css" />
      </head>
      <body>
        <Preloader />
        {children}
      </body>
    </html>
  );
}
