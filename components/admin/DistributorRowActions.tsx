"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function DistributorRowActions({
  id,
  initialStatus,
}: {
  id: number;
  initialStatus: string;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [busy, setBusy] = useState(false);

  async function handleStatusChange(newStatus: string) {
    setBusy(true);
    setStatus(newStatus);
    try {
      await fetch(`/api/admin/distributors/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm("Delete this distributor request?")) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/distributors/${id}`, { method: "DELETE" });
      if (res.ok) router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="action-btns">
      <select
        value={status}
        disabled={busy}
        onChange={(e) => void handleStatusChange(e.target.value)}
        style={{ padding: "5px 8px", borderRadius: "6px", border: "1px solid #CBD5E1" }}
      >
        <option value="Pending">Pending</option>
        <option value="Contacted">Contacted</option>
        <option value="Approved">Approved</option>
        <option value="Rejected">Rejected</option>
      </select>
      <button
        type="button"
        disabled={busy}
        onClick={() => void handleDelete()}
        className="btn-act btn-act-delete"
      >
        Delete
      </button>
    </div>
  );
}
