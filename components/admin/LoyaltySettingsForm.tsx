"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function LoyaltySettingsForm({
  initialSettings,
}: {
  initialSettings: Array<{ key: string; value: string }>;
}) {
  const router = useRouter();
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(initialSettings.map((s) => [s.key, s.value])),
  );
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/loyalty", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings: values }),
      });
      if (res.ok) {
        setMsg("Loyalty settings saved.");
        router.refresh();
      } else {
        setMsg("Failed to save settings.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="admin-panel-card">
      <h3 style={{ marginTop: 0, marginBottom: "14px" }}>Program Settings</h3>
      {msg && (
        <div
          style={{
            background: "#DCFCE7",
            color: "#166534",
            padding: "10px 14px",
            borderRadius: "8px",
            marginBottom: "14px",
            fontWeight: 600,
          }}
        >
          {msg}
        </div>
      )}
      <div className="admin-form-grid is-compact">
        {Object.entries(values).map(([key, val]) => (
          <div className="form-group" key={key}>
            <label>{key}</label>
            <input
              type="text"
              value={val}
              onChange={(e) => setValues((prev) => ({ ...prev, [key]: e.target.value }))}
            />
          </div>
        ))}
      </div>
      {Object.keys(values).length > 0 && (
        <button type="submit" disabled={busy} className="btn-topbar-add" style={{ marginTop: "14px" }}>
          {busy ? "Saving..." : "Save Settings"}
        </button>
      )}
    </form>
  );
}
