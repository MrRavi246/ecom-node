"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function CrmSampleActions({
  sampleId,
  initialApproval,
  initialDelivery,
}: {
  sampleId: number;
  initialApproval: string;
  initialDelivery: string;
}) {
  const router = useRouter();
  const [approval, setApproval] = useState(initialApproval);
  const [delivery, setDelivery] = useState(initialDelivery);
  const [busy, setBusy] = useState(false);

  async function save(nextApproval: string, nextDelivery: string) {
    setBusy(true);
    try {
      await fetch("/api/admin/crm/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_sample_status",
          sample_id: sampleId,
          approval_status: nextApproval,
          delivery_status: nextDelivery,
        }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="action-btns">
      <select
        value={approval}
        disabled={busy}
        onChange={(e) => {
          setApproval(e.target.value);
          void save(e.target.value, delivery);
        }}
        style={{ padding: "4px 6px", borderRadius: "6px", border: "1px solid #CBD5E1" }}
      >
        <option value="Pending">Pending</option>
        <option value="Approved">Approved</option>
        <option value="Rejected">Rejected</option>
      </select>
      <select
        value={delivery}
        disabled={busy}
        onChange={(e) => {
          setDelivery(e.target.value);
          void save(approval, e.target.value);
        }}
        style={{ padding: "4px 6px", borderRadius: "6px", border: "1px solid #CBD5E1" }}
      >
        <option value="Processing">Processing</option>
        <option value="Dispatched">Dispatched</option>
        <option value="In_Transit">In Transit</option>
        <option value="Out_for_Delivery">Out for Delivery</option>
        <option value="Delivered">Delivered</option>
        <option value="Failed">Failed</option>
      </select>
    </div>
  );
}
