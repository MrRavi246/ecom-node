"use client";

import { useEffect, useState } from "react";

type StorefrontStatus = {
  loggedIn: boolean;
  cartCount: number;
};

export function AccountCartStatus() {
  const [status, setStatus] = useState<StorefrontStatus | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/storefront/session", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load account status");
        return (await response.json()) as StorefrontStatus;
      })
      .then(setStatus)
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          console.error("Could not load storefront account status");
        }
      });

    return () => controller.abort();
  }, []);

  return (
    <>
      <a
        href={status?.loggedIn ? "/profile" : "/login"}
        aria-label="Account"
        title={status?.loggedIn ? "My Profile" : "Sign In"}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="12" cy="7" r="4" />
        </svg>
      </a>
      <a
        href="/cart"
        aria-label={`Cart${status ? ` (${status.cartCount})` : ""}`}
        className="storefront-cart-link"
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
          <path d="M3 6h18M16 10a4 4 0 0 1-8 0" />
        </svg>
        {Boolean(status?.cartCount) && (
          <span className="storefront-cart-count">{status?.cartCount}</span>
        )}
      </a>
    </>
  );
}

