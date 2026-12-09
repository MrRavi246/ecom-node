import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CrmLeadDetailClient } from "../../../../../../components/admin/CrmLeadDetailClient";
import { prisma } from "../../../../../../lib/prisma";
import { CRM_STAGES_BY_CATEGORY } from "../../../../../../services/crm/crm-service";

export default async function CrmLeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const leadId = Number.parseInt(id, 10);
  if (!Number.isInteger(leadId) || leadId <= 0) notFound();

  const lead = await prisma.crm_leads.findUnique({
    where: { id: leadId },
    include: {
      crm_creator_details: true,
      crm_business_details: true,
      crm_samples: { orderBy: { id: "desc" } },
      crm_followups: { orderBy: { due_date: "asc" } },
      crm_lead_notes: { orderBy: { id: "desc" } },
      crm_lead_activities: { orderBy: { id: "desc" }, take: 30 },
    },
  });

  if (!lead) notFound();

  const stages = CRM_STAGES_BY_CATEGORY[lead.category];
  const cd = lead.crm_creator_details;
  const checklist = cd
    ? {
        sample_received: Boolean(cd.checklist_sample_received),
        tried_product: Boolean(cd.checklist_tried_product),
        ig_story: Boolean(cd.checklist_ig_story),
        tagged_pureera: Boolean(cd.checklist_tagged_pureera),
        reel: Boolean(cd.checklist_reel),
        review_video: Boolean(cd.checklist_review_video),
        review_photo: Boolean(cd.checklist_review_photo),
      }
    : null;

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>{lead.name}</h1>
          <span>
            {lead.category.replace("_", " ")} · Stage: {lead.stage ?? "New DM"}
          </span>
        </div>
        <div className="topbar-actions" style={{ display: "flex", gap: "10px" }}>
          <Link href={`/admin/crm/leads/${lead.id}/edit`} className="btn-topbar-add">
            Edit Profile
          </Link>
          <Link href="/admin/crm/leads" className="btn-ap-link">
            ← Back to Leads
          </Link>
        </div>
      </header>

      <div className="admin-container" style={{ display: "grid", gap: "20px" }}>
        <div className="admin-panel-card" style={{ padding: "20px" }}>
          <h3 style={{ marginTop: 0 }}>Contact &amp; Lead Details</h3>
          <p>
            <strong>Instagram:</strong>{" "}
            {lead.instagram_username ? `@${lead.instagram_username}` : "—"} |{" "}
            <strong>Mobile:</strong> {lead.mobile ?? "—"} | <strong>Email:</strong>{" "}
            {lead.email ?? "—"}
          </p>
          <p>
            <strong>City:</strong> {lead.city ?? "—"} | <strong>Source:</strong>{" "}
            {lead.source ?? "—"} | <strong>Owner:</strong> {lead.assigned_admin ?? "Admin"}
          </p>
          {lead.notes && (
            <p>
              <strong>Notes:</strong> {lead.notes}
            </p>
          )}
          {lead.crm_business_details && (
            <p>
              <strong>Business:</strong> {lead.crm_business_details.business_name} (
              {lead.crm_business_details.business_type}) · Expected: ₹
              {Number(lead.crm_business_details.expected_order_value ?? 0).toFixed(2)}
            </p>
          )}
        </div>

        <CrmLeadDetailClient
          leadId={lead.id}
          category={lead.category}
          currentStage={lead.stage ?? "New DM"}
          stages={stages}
          checklist={checklist}
        />

        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Activity Timeline ({lead.crm_lead_activities.length})</h2>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Description</th>
                  <th>Admin</th>
                  <th>Time</th>
                </tr>
              </thead>
              <tbody>
                {lead.crm_lead_activities.map((a) => (
                  <tr key={a.id}>
                    <td>
                      <span className="cat-pill">{a.activity_type}</span>
                    </td>
                    <td>{a.description}</td>
                    <td>{a.admin_name ?? "System"}</td>
                    <td>
                      {a.created_at ? new Date(a.created_at).toLocaleString("en-IN") : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
