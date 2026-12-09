"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CrmFollowupActions({ followupId }: { followupId: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function update(status: "Completed" | "Cancelled") {
    setBusy(true);
    try {
      await fetch("/api/admin/crm/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete_followup",
          followup_id: followupId,
          status,
        }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="action-btns">
      <button
        type="button"
        disabled={busy}
        className="btn-act btn-act-edit"
        onClick={() => void update("Completed")}
      >
        Complete
      </button>
      <button
        type="button"
        disabled={busy}
        className="btn-act btn-act-delete"
        onClick={() => void update("Cancelled")}
      >
        Cancel
      </button>
    </div>
  );
}
