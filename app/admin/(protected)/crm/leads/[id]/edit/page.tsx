import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CrmLeadForm } from "../../../../../../../components/admin/CrmLeadForm";
import { prisma } from "../../../../../../../lib/prisma";

export default async function CrmEditLeadPage({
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
    },
  });
  if (!lead) notFound();

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Edit Lead: {lead.name}</h1>
          <span>Update lead contact details, category, and metadata.</span>
        </div>
        <div className="topbar-actions">
          <Link href={`/admin/crm/leads/${lead.id}`} className="btn-ap-link">
            ← Back to Lead
          </Link>
        </div>
      </header>
      <div className="admin-container">
        <CrmLeadForm
          initial={{
            id: lead.id,
            name: lead.name,
            instagram_username: lead.instagram_username ?? "",
            mobile: lead.mobile ?? "",
            email: lead.email ?? "",
            city: lead.city ?? "",
            source: lead.source ?? "Instagram DM",
            category: lead.category,
            stage: lead.stage ?? "New DM",
            assigned_admin: lead.assigned_admin ?? "Admin",
            notes: lead.notes ?? "",
            profile_niche: lead.crm_creator_details?.profile_niche ?? "",
            follower_count: String(lead.crm_creator_details?.follower_count ?? 0),
            business_name: lead.crm_business_details?.business_name ?? "",
            business_type: lead.crm_business_details?.business_type ?? "Restaurant",
            owner_name: lead.crm_business_details?.owner_name ?? "",
            monthly_requirement: lead.crm_business_details?.monthly_requirement ?? "",
            expected_order_value: String(lead.crm_business_details?.expected_order_value ?? 0),
          }}
        />
      </div>
    </>
  );
}
