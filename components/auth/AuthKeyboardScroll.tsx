"use client";

import { useEffect } from "react";

export function AuthKeyboardScroll() {
  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => {
      if (window.innerWidth > 900) return;
      const target = event.target as HTMLElement | null;
      if (!target || !["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)) return;

      window.setTimeout(() => {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 150);
    };

    document.addEventListener("focusin", onFocusIn);
    return () => document.removeEventListener("focusin", onFocusIn);
  }, []);

  return null;
}
