"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DeleteBlogButton({ blogId }: { blogId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleDelete() {
    if (!window.confirm("Delete this blog post?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/blogs/${blogId}`, { method: "DELETE" });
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
