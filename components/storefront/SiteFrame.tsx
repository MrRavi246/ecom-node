import type { ReactNode } from "react";
import { Preloader } from "./Preloader";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";

export function SiteFrame({ children }: { children: ReactNode }) {
  return (
    <>
      <Preloader />
      <SiteHeader />
      {children}
      <SiteFooter />
    </>
  );
}

