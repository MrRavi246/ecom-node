import { Suspense, type ReactNode } from "react";
import { Preloader } from "./Preloader";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <Suspense fallback={null}>
        <Preloader />
      </Suspense>
      <Suspense fallback={<header className="site-header" />}>
        <SiteHeader />
      </Suspense>
      {children}
      <SiteFooter />
    </>
  );
}

