"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const CHECKLIST_ITEMS = [
  { key: "sample_received", label: "Sample Received" },
  { key: "tried_product", label: "Tried Product" },
  { key: "ig_story", label: "IG Story Posted" },
  { key: "tagged_pureera", label: "Tagged @pureera" },
  { key: "reel", label: "Reel Posted" },
  { key: "review_video", label: "Review Video Sent" },
  { key: "review_photo", label: "Review Photo Sent" },
] as const;

export function CrmLeadDetailClient({
  leadId,
  category,
  currentStage,
  stages,
  checklist,
}: {
  leadId: number;
  category: string;
  currentStage: string;
  stages: readonly string[];
  checklist: Record<string, boolean> | null;
}) {
  const router = useRouter();
  const [stage, setStage] = useState(currentStage);
  const [stageNotes, setStageNotes] = useState("");
  const [noteText, setNoteText] = useState("");
  const [sampleProducts, setSampleProducts] = useState("PureEra Sample Box");
  const [sampleQty, setSampleQty] = useState("1");
  const [followupType, setFollowupType] = useState("Call");
  const [dueDate, setDueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [priority, setPriority] = useState<"Low" | "Medium" | "High" | "Urgent">("Medium");
  const [followupNotes, setFollowupNotes] = useState("");
  const [busy, setBusy] = useState(false);

  async function postAction(payload: Record<string, unknown>) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/crm/actions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleStageUpdate(e: FormEvent) {
    e.preventDefault();
    await postAction({ action: "update_stage", lead_id: leadId, stage, notes: stageNotes });
    setStageNotes("");
  }

  async function handleAddNote(e: FormEvent) {
    e.preventDefault();
    if (!noteText.trim()) return;
    await postAction({ action: "add_note", lead_id: leadId, note: noteText });
    setNoteText("");
  }

  async function handleAddSample(e: FormEvent) {
    e.preventDefault();
    await postAction({
      action: "add_sample",
      lead_id: leadId,
      products_sent: sampleProducts,
      quantity: Number(sampleQty || 1),
    });
  }

  async function handleAddFollowup(e: FormEvent) {
    e.preventDefault();
    await postAction({
      action: "add_followup",
      lead_id: leadId,
      followup_type: followupType,
      due_date: dueDate,
      priority,
      notes: followupNotes,
    });
    setFollowupNotes("");
  }

  return (
    <div style={{ display: "grid", gap: "20px" }}>
      <form onSubmit={handleStageUpdate} className="admin-panel-card" style={{ padding: "20px" }}>
        <h3 style={{ marginTop: 0 }}>Pipeline Stage</h3>
        <div className="admin-form-grid">
          <div className="form-group">
            <label>Stage</label>
            <select value={stage} onChange={(e) => setStage(e.target.value)}>
              {stages.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="form-group">
            <label>Stage Note (optional)</label>
            <input
              type="text"
              value={stageNotes}
              onChange={(e) => setStageNotes(e.target.value)}
              placeholder="Reason or context..."
            />
          </div>
        </div>
        <button type="submit" disabled={busy} className="btn-topbar-add" style={{ marginTop: "10px" }}>
          Update Stage
        </button>
      </form>

      {category === "Creator" && (
        <div className="admin-panel-card" style={{ padding: "20px" }}>
          <h3 style={{ marginTop: 0 }}>Creator Collaboration Checklist</h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px" }}>
            {CHECKLIST_ITEMS.map((item) => {
              const checked = Boolean(checklist?.[item.key]);
              return (
                <label
                  key={item.key}
                  style={{ display: "flex", alignItems: "center", gap: "8px", cursor: "pointer" }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={busy}
                    onChange={(e) =>
                      void postAction({
                        action: "toggle_checklist",
                        lead_id: leadId,
                        item: item.key,
                        status: e.target.checked,
                      })
                    }
                  />
                  <span>{item.label}</span>
                </label>
              );
            })}
          </div>
        </div>
      )}

      <div className="admin-form-grid">
        <form onSubmit={handleAddSample} className="admin-panel-card" style={{ padding: "20px" }}>
          <h3 style={{ marginTop: 0 }}>Request / Log Sample</h3>
          <div className="form-group">
            <label>Products</label>
            <input
              type="text"
              required
              value={sampleProducts}
              onChange={(e) => setSampleProducts(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginTop: "10px" }}>
            <label>Quantity</label>
            <input
              type="number"
              min="1"
              value={sampleQty}
              onChange={(e) => setSampleQty(e.target.value)}
            />
          </div>
          <button type="submit" disabled={busy} className="btn-topbar-add" style={{ marginTop: "10px" }}>
            Log Sample
          </button>
        </form>

        <form onSubmit={handleAddFollowup} className="admin-panel-card" style={{ padding: "20px" }}>
          <h3 style={{ marginTop: 0 }}>Schedule Follow-up</h3>
          <div className="form-group">
            <label>Type</label>
            <input
              type="text"
              value={followupType}
              onChange={(e) => setFollowupType(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginTop: "10px" }}>
            <label>Due Date</label>
            <input
              type="date"
              required
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginTop: "10px" }}>
            <label>Priority</label>
            <select
              value={priority}
              onChange={(e) =>
                setPriority(e.target.value as "Low" | "Medium" | "High" | "Urgent")
              }
            >
              <option value="Low">Low</option>
              <option value="Medium">Medium</option>
              <option value="High">High</option>
              <option value="Urgent">Urgent</option>
            </select>
          </div>
          <div className="form-group" style={{ marginTop: "10px" }}>
            <label>Notes</label>
            <input
              type="text"
              value={followupNotes}
              onChange={(e) => setFollowupNotes(e.target.value)}
            />
          </div>
          <button type="submit" disabled={busy} className="btn-topbar-add" style={{ marginTop: "10px" }}>
            Schedule
          </button>
        </form>
      </div>

      <form onSubmit={handleAddNote} className="admin-panel-card" style={{ padding: "20px" }}>
        <h3 style={{ marginTop: 0 }}>Add Note</h3>
        <textarea
          rows={2}
          required
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder="Write an internal note..."
          style={{ width: "100%" }}
        />
        <button type="submit" disabled={busy} className="btn-topbar-add" style={{ marginTop: "10px" }}>
          Save Note
        </button>
      </form>
    </div>
  );
}
