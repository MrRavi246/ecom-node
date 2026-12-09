"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export interface CrmLeadInitial {
  id?: number;
  name: string;
  instagram_username: string;
  mobile: string;
  email: string;
  city: string;
  source: string;
  category: "Normal_Person" | "Creator" | "Business";
  stage: string;
  assigned_admin: string;
  notes: string;
  profile_niche?: string;
  follower_count?: string;
  business_name?: string;
  business_type?: string;
  owner_name?: string;
  monthly_requirement?: string;
  expected_order_value?: string;
}

const STAGES_BY_CAT = {
  Normal_Person: ["New DM", "Contacted", "Interested", "Link Sent", "Converted Customer", "Lost"],
  Creator: [
    "New DM",
    "Profile Reviewed",
    "Sample Requested",
    "Sample Approved",
    "Sample Dispatched",
    "Sample Delivered",
    "Review Received",
    "Completed Collab",
    "Lost",
  ],
  Business: [
    "New DM",
    "Qualification",
    "Price List Sent",
    "Sample Sent",
    "Trial Feedback",
    "Negotiation",
    "Converted Customer",
    "Lost",
  ],
} as const;

export function CrmLeadForm({ initial }: { initial?: CrmLeadInitial }) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);

  const [name, setName] = useState(initial?.name ?? "");
  const [ig, setIg] = useState(initial?.instagram_username ?? "");
  const [mobile, setMobile] = useState(initial?.mobile ?? "");
  const [email, setEmail] = useState(initial?.email ?? "");
  const [city, setCity] = useState(initial?.city ?? "");
  const [source, setSource] = useState(initial?.source ?? "Instagram DM");
  const [category, setCategory] = useState<"Normal_Person" | "Creator" | "Business">(
    initial?.category ?? "Normal_Person",
  );
  const [stage, setStage] = useState(initial?.stage ?? "New DM");
  const [assignedAdmin, setAssignedAdmin] = useState(initial?.assigned_admin ?? "Admin");
  const [notes, setNotes] = useState(initial?.notes ?? "");

  // Creator
  const [profileNiche, setProfileNiche] = useState(initial?.profile_niche ?? "");
  const [followerCount, setFollowerCount] = useState(initial?.follower_count ?? "0");

  // Business
  const [businessName, setBusinessName] = useState(initial?.business_name ?? "");
  const [businessType, setBusinessType] = useState(initial?.business_type ?? "Restaurant");
  const [ownerName, setOwnerName] = useState(initial?.owner_name ?? "");
  const [monthlyReq, setMonthlyReq] = useState(initial?.monthly_requirement ?? "");
  const [expectedValue, setExpectedValue] = useState(initial?.expected_order_value ?? "0");

  const [duplicates, setDuplicates] = useState<Array<{ id: number; name: string; stage: string | null }>>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function checkDuplicates() {
    if (!mobile && !email && !ig) return;
    const res = await fetch("/api/admin/crm/actions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "detect_duplicates",
        mobile,
        email,
        instagram: ig,
        ...(initial?.id ? { exclude_id: initial.id } : {}),
      }),
    });
    const data = (await res.json()) as {
      success?: boolean;
      duplicates?: Array<{ id: number; name: string; stage: string | null }>;
    };
    if (data.success && data.duplicates) {
      setDuplicates(data.duplicates);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        isEdit ? `/api/admin/crm/leads/${initial!.id}` : "/api/admin/crm/leads",
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            instagram_username: ig,
            mobile,
            email,
            city,
            source,
            category,
            stage,
            assigned_admin: assignedAdmin,
            notes,
            profile_niche: profileNiche,
            follower_count: Number(followerCount || 0),
            business_name: businessName,
            business_type: businessType,
            owner_name: ownerName,
            monthly_requirement: monthlyReq,
            expected_order_value: Number(expectedValue || 0),
          }),
        },
      );
      const data = (await res.json()) as { success?: boolean; id?: number; message?: string };
      if (!res.ok || !data.success) {
        setError(data.message ?? "Failed to save lead.");
        return;
      }
      router.push(isEdit ? `/admin/crm/leads/${initial!.id}` : `/admin/crm/leads/${data.id}`);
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
            marginBottom: "16px",
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      {duplicates.length > 0 && (
        <div
          style={{
            background: "#FEF3C7",
            color: "#92400E",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "16px",
          }}
        >
          <strong>Possible duplicate lead(s) found:</strong>{" "}
          {duplicates.map((d) => (
            <Link key={d.id} href={`/admin/crm/leads/${d.id}`} style={{ marginRight: "10px" }}>
              #{d.id} {d.name} ({d.stage ?? "New"})
            </Link>
          ))}
        </div>
      )}

      <div className="admin-form-grid">
        <div className="form-group">
          <label>Lead Name *</label>
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Category *</label>
          <select
            value={category}
            onChange={(e) => {
              const nextCat = e.target.value as "Normal_Person" | "Creator" | "Business";
              setCategory(nextCat);
              setStage(STAGES_BY_CAT[nextCat][0]);
            }}
          >
            <option value="Normal_Person">Normal Person</option>
            <option value="Creator">Creator / Influencer</option>
            <option value="Business">B2B / Business</option>
          </select>
        </div>
        <div className="form-group">
          <label>Pipeline Stage</label>
          <select value={stage} onChange={(e) => setStage(e.target.value)}>
            {STAGES_BY_CAT[category].map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div className="form-group">
          <label>Instagram Handle</label>
          <input
            type="text"
            value={ig}
            onChange={(e) => setIg(e.target.value)}
            onBlur={() => void checkDuplicates()}
            placeholder="@username"
          />
        </div>
        <div className="form-group">
          <label>Mobile Number</label>
          <input
            type="text"
            value={mobile}
            onChange={(e) => setMobile(e.target.value)}
            onBlur={() => void checkDuplicates()}
          />
        </div>
        <div className="form-group">
          <label>Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onBlur={() => void checkDuplicates()}
          />
        </div>
        <div className="form-group">
          <label>City</label>
          <input type="text" value={city} onChange={(e) => setCity(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Source</label>
          <input type="text" value={source} onChange={(e) => setSource(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Assigned Admin</label>
          <input
            type="text"
            value={assignedAdmin}
            onChange={(e) => setAssignedAdmin(e.target.value)}
          />
        </div>
      </div>

      {category === "Creator" && (
        <div className="admin-form-grid" style={{ marginTop: "16px" }}>
          <div className="form-group">
            <label>Creator Niche</label>
            <input
              type="text"
              value={profileNiche}
              onChange={(e) => setProfileNiche(e.target.value)}
              placeholder="Food / Recipe / Lifestyle"
            />
          </div>
          <div className="form-group">
            <label>Follower Count</label>
            <input
              type="number"
              min="0"
              value={followerCount}
              onChange={(e) => setFollowerCount(e.target.value)}
            />
          </div>
        </div>
      )}

      {category === "Business" && (
        <div className="admin-form-grid" style={{ marginTop: "16px" }}>
          <div className="form-group">
            <label>Business Name</label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Business Type</label>
            <input
              type="text"
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Owner Name</label>
            <input type="text" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Monthly Requirement</label>
            <input
              type="text"
              value={monthlyReq}
              onChange={(e) => setMonthlyReq(e.target.value)}
            />
          </div>
          <div className="form-group">
            <label>Expected Order Value (₹)</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={expectedValue}
              onChange={(e) => setExpectedValue(e.target.value)}
            />
          </div>
        </div>
      )}

      <div className="form-group" style={{ marginTop: "16px" }}>
        <label>Notes</label>
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </div>

      <div style={{ marginTop: "24px", display: "flex", gap: "12px" }}>
        <button type="submit" disabled={saving} className="btn-topbar-add">
          {saving ? "Saving..." : isEdit ? "Update Lead" : "Create Lead"}
        </button>
        <Link
          href="/admin/crm/leads"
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
