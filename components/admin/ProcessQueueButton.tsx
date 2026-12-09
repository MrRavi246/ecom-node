"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export function ProcessQueueButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  async function handleProcess() {
    setBusy(true);
    setResult(null);
    try {
      const res = await fetch("/api/admin/email-manager/process", { method: "POST" });
      const data = (await res.json()) as {
        success?: boolean;
        summary?: { claimed: number; sent: number; failed: number };
      };
      if (res.ok && data.success && data.summary) {
        setResult(
          `Processed: claimed ${data.summary.claimed}, sent ${data.summary.sent}, failed ${data.summary.failed}.`,
        );
        router.refresh();
      } else {
        setResult("Failed to process queue.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
      <button type="button" onClick={() => void handleProcess()} disabled={busy} className="btn-topbar-add">
        {busy ? "Processing..." : "Process Queue Now"}
      </button>
      {result && <span style={{ fontSize: "13px", fontWeight: 600 }}>{result}</span>}
    </div>
  );
}
