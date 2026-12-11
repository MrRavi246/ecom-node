"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function AddToCartIconBtn({ productId }: { productId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleAdd() {
    setBusy(true);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "add", productId, variantId: null, quantity: 1 }),
      });
      if (res.ok) {
        router.push("/cart");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className="btn-card-add-cart"
      title="Add to Cart"
      aria-label="Add to Cart"
      disabled={busy}
      onClick={() => void handleAdd()}
    >
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="9" cy="21" r="1" />
        <circle cx="20" cy="21" r="1" />
        <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
      </svg>
    </button>
  );
}
