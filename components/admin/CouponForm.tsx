"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export interface CouponFormInitial {
  id?: number;
  code: string;
  name: string;
  description: string;
  discount_type: "percentage" | "fixed";
  discount_value: string;
  max_discount_amount: string;
  min_order_amount: string;
  start_date: string;
  expiry_date: string;
  total_usage_limit: string;
  customer_usage_limit: string;
  first_order_only: boolean;
  status: "active" | "disabled";
}

export function CouponForm({ initial }: { initial?: CouponFormInitial }) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);

  const [code, setCode] = useState(initial?.code ?? "");
  const [name, setName] = useState(initial?.name ?? "");
  const [description, setDescription] = useState(initial?.description ?? "");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">(
    initial?.discount_type ?? "percentage",
  );
  const [discountValue, setDiscountValue] = useState(initial?.discount_value ?? "");
  const [maxDiscountAmount, setMaxDiscountAmount] = useState(initial?.max_discount_amount ?? "");
  const [minOrderAmount, setMinOrderAmount] = useState(initial?.min_order_amount ?? "0");
  const [startDate, setStartDate] = useState(initial?.start_date ?? "");
  const [expiryDate, setExpiryDate] = useState(initial?.expiry_date ?? "");
  const [totalUsageLimit, setTotalUsageLimit] = useState(initial?.total_usage_limit ?? "");
  const [customerUsageLimit, setCustomerUsageLimit] = useState(initial?.customer_usage_limit ?? "");
  const [firstOrderOnly, setFirstOrderOnly] = useState(initial?.first_order_only ?? false);
  const [status, setStatus] = useState<"active" | "disabled">(
    initial?.status ?? "active",
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const payload = {
        code,
        name,
        description,
        discount_type: discountType,
        discount_value: Number(discountValue),
        max_discount_amount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
        min_order_amount: Number(minOrderAmount || 0),
        start_date: startDate || null,
        expiry_date: expiryDate || null,
        total_usage_limit: totalUsageLimit ? Number(totalUsageLimit) : null,
        customer_usage_limit: customerUsageLimit ? Number(customerUsageLimit) : null,
        first_order_only: firstOrderOnly,
        status,
      };
      const res = await fetch(
        isEdit ? `/api/admin/coupons/${initial!.id}` : "/api/admin/coupons",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        setError(data.message ?? "Failed to save coupon.");
        return;
      }
      router.push("/admin/coupons");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="admin-panel-card" style={{ padding: "28px" }}>
      {error && (
        <div
          style={{
            background: "#FEE2E2",
            color: "#991B1B",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "20px",
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      <div className="admin-form-grid">
        <div className="form-group">
          <label>Coupon Code *</label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="WELCOME10"
          />
        </div>
        <div className="form-group">
          <label>Display Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Welcome 10% Off"
          />
        </div>
        <div className="form-group">
          <label>Discount Type</label>
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as "percentage" | "fixed")}
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed">Fixed Amount (₹)</option>
          </select>
        </div>
        <div className="form-group">
          <label>Discount Value *</label>
          <input
            type="number"
            step="0.01"
            min="0.01"
            required
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Max Discount Cap (₹, optional)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={maxDiscountAmount}
            onChange={(e) => setMaxDiscountAmount(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Minimum Order Amount (₹)</label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={minOrderAmount}
            onChange={(e) => setMinOrderAmount(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Start Date</label>
          <input
            type="datetime-local"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Expiry Date</label>
          <input
            type="datetime-local"
            value={expiryDate}
            onChange={(e) => setExpiryDate(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Total Usage Limit</label>
          <input
            type="number"
            min="1"
            value={totalUsageLimit}
            onChange={(e) => setTotalUsageLimit(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Per-Customer Limit</label>
          <input
            type="number"
            min="1"
            value={customerUsageLimit}
            onChange={(e) => setCustomerUsageLimit(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "active" | "disabled")}
          >
            <option value="active">Active</option>
            <option value="disabled">Disabled</option>
          </select>
        </div>
        <div className="form-group" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <input
            id="first_order_only"
            type="checkbox"
            checked={firstOrderOnly}
            onChange={(e) => setFirstOrderOnly(e.target.checked)}
            style={{ width: "auto" }}
          />
          <label htmlFor="first_order_only" style={{ margin: 0 }}>
            First Order Only
          </label>
        </div>
      </div>

      <div className="form-group" style={{ marginTop: "16px" }}>
        <label>Description</label>
        <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div style={{ marginTop: "24px", display: "flex", gap: "12px" }}>
        <button type="submit" disabled={saving} className="btn-topbar-add">
          {saving ? "Saving..." : isEdit ? "Update Coupon" : "Create Coupon"}
        </button>
        <Link
          href="/admin/coupons"
          style={{
            padding: "10px 20px",
            borderRadius: "8px",
            background: "#F1F5F9",
            color: "#334155",
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
