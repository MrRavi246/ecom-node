"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const ORDER_STATUSES = [
  { value: "Pending_Payment", label: "Pending Payment" },
  { value: "Placed", label: "Placed" },
  { value: "Packed", label: "Packed" },
  { value: "In_Transit", label: "In Transit" },
  { value: "Out_for_Delivery", label: "Out for Delivery" },
  { value: "Delivered", label: "Delivered" },
  { value: "Cancelled", label: "Cancelled" },
] as const;

export function OrderActionsPanel({
  orderId,
  initialStatus,
  initialAwb,
  hasShipment,
  shipmentAwb,
  shipmentStatus,
  labelUrl,
}: {
  orderId: number;
  initialStatus: string;
  initialAwb: string;
  hasShipment: boolean;
  shipmentAwb: string | null;
  shipmentStatus: string | null;
  labelUrl: string | null;
}) {
  const router = useRouter();
  const [status, setStatus] = useState(initialStatus);
  const [awb, setAwb] = useState(initialAwb);
  const [weight, setWeight] = useState("0.5");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function handleStatusSave(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, awb_number: awb }),
      });
      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        setMessage({ type: "err", text: data.message ?? "Failed to update order." });
      } else {
        setMessage({ type: "ok", text: "Order updated successfully." });
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function runLorrigoAction(
    action: "create_shipment" | "sync_tracking" | "cancel_shipment" | "download_label",
  ) {
    if (action === "cancel_shipment" && !window.confirm("Cancel this Lorrigo shipment?")) {
      return;
    }
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/admin/lorrigo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          orderId,
          ...(action === "create_shipment" ? { weight: Number(weight) || 0.5 } : {}),
        }),
      });
      const data = (await res.json()) as {
        success?: boolean;
        message?: string;
        data?: { label_url?: string };
      };
      if (data.success) {
        setMessage({ type: "ok", text: data.message ?? "Lorrigo action completed." });
        if (action === "download_label" && data.data?.label_url) {
          window.open(data.data.label_url, "_blank", "noopener,noreferrer");
        }
        router.refresh();
      } else {
        setMessage({ type: "err", text: data.message ?? "Lorrigo action failed." });
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ display: "grid", gap: "20px" }}>
      {message && (
        <div
          style={{
            padding: "12px 16px",
            borderRadius: "8px",
            background: message.type === "ok" ? "#DCFCE7" : "#FEE2E2",
            color: message.type === "ok" ? "#166534" : "#991B1B",
            fontWeight: 600,
          }}
        >
          {message.text}
        </div>
      )}

      <form onSubmit={handleStatusSave} className="admin-panel-card" style={{ padding: "20px" }}>
        <h3 style={{ marginTop: 0, marginBottom: "14px" }}>Order Status &amp; Tracking</h3>
        <div className="admin-form-grid">
          <div className="form-group">
            <label>Order Status</label>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {ORDER_STATUSES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>AWB / Tracking Number</label>
            <input
              type="text"
              value={awb}
              onChange={(e) => setAwb(e.target.value)}
              placeholder="Enter AWB number"
            />
          </div>
        </div>
        <button type="submit" disabled={busy} className="btn-topbar-add" style={{ marginTop: "12px" }}>
          {busy ? "Saving..." : "Update Order"}
        </button>
      </form>

      <div className="admin-panel-card" style={{ padding: "20px" }}>
        <h3 style={{ marginTop: 0, marginBottom: "10px" }}>Lorrigo Courier Integration</h3>
        {hasShipment ? (
          <div style={{ display: "grid", gap: "10px" }}>
            <div>
              <strong>Shipment Status:</strong> {shipmentStatus ?? "Created"} |{" "}
              <strong>AWB:</strong> {shipmentAwb ?? "Pending"}
            </div>
            <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
              <button
                type="button"
                disabled={busy}
                className="btn-act btn-act-edit"
                onClick={() => runLorrigoAction("sync_tracking")}
              >
                Sync Tracking
              </button>
              <button
                type="button"
                disabled={busy}
                className="btn-act btn-act-edit"
                onClick={() => runLorrigoAction("download_label")}
              >
                {labelUrl ? "Open Label" : "Fetch Label"}
              </button>
              <button
                type="button"
                disabled={busy}
                className="btn-act btn-act-delete"
                onClick={() => runLorrigoAction("cancel_shipment")}
              >
                Cancel Shipment
              </button>
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
            <label style={{ fontSize: "13px", fontWeight: 600 }}>
              Package Weight (kg):{" "}
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                style={{ width: "80px", padding: "6px 8px", borderRadius: "6px", border: "1px solid #CBD5E1" }}
              />
            </label>
            <button
              type="button"
              disabled={busy}
              className="btn-topbar-add"
              onClick={() => runLorrigoAction("create_shipment")}
            >
              Create Lorrigo Shipment
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
