"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteProductButton({ productId }: { productId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!window.confirm("Are you sure you want to delete this product?")) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/products/${productId}`, { method: "DELETE" });
      if (res.ok) {
        router.refresh();
      } else {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        alert(data.message ?? "Failed to delete product.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      className="btn-act btn-act-delete"
      onClick={handleDelete}
      disabled={busy}
      title="Delete Product"
    >
      {busy ? "..." : "Delete"}
    </button>
  );
}
