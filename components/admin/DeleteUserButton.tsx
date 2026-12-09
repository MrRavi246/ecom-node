"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteUserButton({ userId }: { userId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!window.confirm("Delete this customer account and associated data?")) {
      return;
    }
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
      if (res.ok) {
        router.refresh();
      } else {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        alert(data.message ?? "Failed to delete user.");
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
    >
      {busy ? "..." : "Delete"}
    </button>
  );
}
