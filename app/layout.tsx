import type { Metadata } from "next";
import { Inter, Nunito, Oswald, Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import { Suspense, type ReactNode } from "react";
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

const preloaderCriticalCss = `
.pureera-intro-preloader{position:fixed;inset:0;width:100%;height:100dvh;margin:0;padding:max(env(safe-area-inset-top,0px),16px) max(env(safe-area-inset-right,0px),16px) max(env(safe-area-inset-bottom,0px),16px) max(env(safe-area-inset-left,0px),16px);box-sizing:border-box;z-index:99999999;display:flex;align-items:center;justify-content:center;background-color:#004e2a;background:radial-gradient(circle at 50% 50%,#006b3a 0%,#004e2a 70%,#00341c 100%);overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none;transition:opacity .6s cubic-bezier(.22,1,.36,1),transform .6s cubic-bezier(.22,1,.36,1);will-change:opacity,transform}
.pureera-intro-preloader.is-dismissing{opacity:0!important;transform:scale(1.015)!important;pointer-events:none!important}
.pureera-preloader-content{display:flex;flex-direction:column;align-items:center;justify-content:center;width:min(clamp(300px,38vw,480px),84vw,calc(66dvh * 2.646));max-width:100%;margin:0 auto;position:relative;z-index:2}
.pureera-preloader-logo-wrap{width:100%;height:auto}
.pureera-preloader-svg{width:100%;height:auto;aspect-ratio:512/193.5;display:block;overflow:visible}
.pureera-anim-letter{stroke:url(#pureeraStrokeGrad);stroke-width:1.65;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1.04;stroke-dashoffset:1.04;fill:#fff;fill-opacity:0;animation:pureera-draw-stroke 1.15s cubic-bezier(.22,1,.36,1) var(--pe-delay,0s) forwards,pureera-fill-letter .55s cubic-bezier(.22,1,.36,1) calc(var(--pe-delay,0s) + .75s) forwards}
.pureera-anim-letter.is-gold{stroke:url(#pureeraGoldStrokeGrad);fill:#e5bc46}
.pureera-anim-letter.is-vine{stroke-width:1.45;animation:pureera-draw-stroke 1.45s cubic-bezier(.22,1,.36,1) var(--pe-delay,.4s) forwards,pureera-fill-letter .6s cubic-bezier(.22,1,.36,1) calc(var(--pe-delay,.4s) + .95s) forwards}
.pureera-anim-sub{stroke:#f1f5f9;stroke-width:.95;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1.04;stroke-dashoffset:1.04;fill:#f1f5f9;fill-opacity:0;animation:pureera-draw-stroke .95s cubic-bezier(.22,1,.36,1) var(--pe-delay,.5s) forwards,pureera-fill-letter .5s cubic-bezier(.22,1,.36,1) calc(var(--pe-delay,.5s) + .58s) forwards}
.pureera-preloader-heart{fill:#dc2626;fill-opacity:0;stroke:#ef4444;stroke-width:1.35;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:1.04;stroke-dashoffset:1.04;transform-box:fill-box;transform-origin:center;animation:pureera-draw-stroke .75s cubic-bezier(.22,1,.36,1) .95s forwards,pureera-fill-letter .45s cubic-bezier(.22,1,.36,1) 1.45s forwards,pureera-heart-bloom .55s cubic-bezier(.22,1,.36,1) 1.45s forwards}
@keyframes pureera-draw-stroke{to{stroke-dashoffset:0}}
@keyframes pureera-fill-letter{to{fill-opacity:1;stroke-opacity:0}}
@keyframes pureera-heart-bloom{0%{transform:scale(.92)}55%{transform:scale(1.08)}100%{transform:scale(1)}}
@media(max-width:768px){.pureera-preloader-content{width:min(clamp(240px,76vw,380px),86vw,calc(66dvh * 2.646))}}
@media(max-width:480px){.pureera-preloader-content{width:min(clamp(220px,82vw,320px),88vw,calc(64dvh * 2.646))}.pureera-anim-letter{stroke-width:1.9}.pureera-anim-letter.is-vine{stroke-width:1.65}.pureera-anim-sub{stroke-width:1.1}}
@media(prefers-reduced-motion:reduce){.pureera-anim-letter,.pureera-anim-sub,.pureera-preloader-heart{animation:none!important;stroke-dashoffset:0;stroke-opacity:0;fill-opacity:1}}
html.pureera-skip-intro .pureera-intro-preloader{display:none!important}
.pureera-circle-preloader{position:fixed;inset:0;width:100%;height:100dvh;z-index:99999999;display:flex;align-items:center;justify-content:center;background:rgba(250,248,243,.97);backdrop-filter:blur(24px);-webkit-backdrop-filter:blur(24px);transition:opacity .4s cubic-bezier(.22,1,.36,1);pointer-events:all}
.pureera-circle-preloader.is-dismissing{opacity:0!important;pointer-events:none!important}
.pureera-circle-ring-wrap{position:relative;width:clamp(138px,34vw,176px);height:clamp(138px,34vw,176px);display:flex;align-items:center;justify-content:center;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.94) 0%,rgba(250,248,243,.65) 72%,transparent 100%)}
.pureera-circle-svg{position:absolute;inset:0;width:100%;height:100%;transform:rotate(-90deg)}
.pureera-circle-track{fill:none;stroke:rgba(0,112,60,.14);stroke-width:4.5}
.pureera-circle-progress{fill:none;stroke:#00703c;stroke-width:4.5;stroke-linecap:round;stroke-dasharray:339.29;transition:stroke-dashoffset .12s cubic-bezier(.22,1,.36,1)}
.pureera-circle-inner{position:relative;width:100%;height:100%;display:flex;align-items:center;justify-content:center;z-index:1}
.pureera-circle-logo{width:72%;max-width:130px;height:auto;object-fit:contain}
.pureera-circle-pct{position:absolute;bottom:16%;left:50%;transform:translateX(-50%);font-family:var(--font-jakarta),sans-serif;font-size:clamp(12px,2.8vw,14px);font-weight:800;color:#00703c;letter-spacing:.4px;font-variant-numeric:tabular-nums;line-height:1}
`;

export default function RootLayout({ children }: { children: ReactNode }) {
  const fontClasses = `${inter.variable} ${plusJakarta.variable} ${nunito.variable} ${oswald.variable} ${playfair.variable}`;
  return (
    <html lang="en" className={fontClasses} suppressHydrationWarning>
      <head>
        <style id="pureera-preloader-css" dangerouslySetInnerHTML={{ __html: preloaderCriticalCss }} />
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var n=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];if(sessionStorage.getItem('pureera_intro_done')==='1'&&(!n||n.type!=='reload')){document.documentElement.classList.add('pureera-skip-intro')}}catch(e){}`,
          }}
        />
        {/* eslint-disable-next-line @next/next/no-css-tags -- Keep legacy relative asset URLs intact. */}
        <link rel="stylesheet" href="/assets/css/style.min.css" />
        {/* eslint-disable-next-line @next/next/no-css-tags -- Keep the legacy stylesheet globally loaded. */}
        <link rel="stylesheet" href="/assets/css/storefront.css" />
      </head>
      <body>
        <Suspense
          fallback={
            <div
              className="pureera-intro-preloader"
              id="pureera-page-preloader"
              aria-hidden="true"
            />
          }
        >
          <Preloader />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
