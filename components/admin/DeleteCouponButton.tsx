"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteCouponButton({ couponId }: { couponId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!window.confirm("Deactivate/delete this coupon?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/coupons/${couponId}`, { method: "DELETE" });
      if (res.ok) router.refresh();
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
    >
      {busy ? "..." : "Delete"}
    </button>
  );
}
