"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export function Preloader() {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const hide = () => window.setTimeout(() => setVisible(false), 350);
    if (document.readyState === "complete") {
      hide();
      return;
    }
    window.addEventListener("load", hide, { once: true });
    const fallback = window.setTimeout(() => setVisible(false), 900);
    return () => {
      window.removeEventListener("load", hide);
      window.clearTimeout(fallback);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className="storefront-preloader" aria-label="Loading Pure Era">
      <div className="preloader-circle-wrapper">
        <Image
          src="/assets/images/logo/logo.webp"
          alt="Pure Era"
          width={96}
          height={38}
          priority
        />
        <span className="preloader-spinner" aria-hidden="true" />
      </div>
    </div>
  );
}

