import type { Prisma } from "../../generated/prisma/client";
import { prisma } from "../../lib/prisma";

export const CRM_STAGES_BY_CATEGORY = {
  Normal_Person: [
    "New DM",
    "Contacted",
    "Interested",
    "Link Sent",
    "Converted Customer",
    "Lost",
  ],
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

export function cleanPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  let digits = phone.replace(/[^0-9]/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }
  return digits;
}

export function cleanInstagram(ig: string | null | undefined): string {
  if (!ig) return "";
  return ig.trim().replace(/^@+/, "").toLowerCase();
}

export function isCrmTableMissingError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const code = (err as { code?: string }).code;
  return code === "P2021" || code === "P2010";
}

export async function logCrmActivity(
  leadId: number,
  activityType: string,
  description: string,
  adminName = "Admin",
  metadata?: Record<string, unknown>,
) {
  await prisma.crm_lead_activities.create({
    data: {
      lead_id: leadId,
      activity_type: activityType,
      description,
      admin_name: adminName || "Admin",
      metadata: metadata ? JSON.stringify(metadata) : null,
    },
  });
}

export async function detectCrmDuplicates(
  mobile?: string | null,
  email?: string | null,
  instagram?: string | null,
  excludeId?: number,
) {
  const cleanedMobile = cleanPhone(mobile);
  const cleanedEmail = (email ?? "").trim().toLowerCase();
  const cleanedIg = cleanInstagram(instagram);

  const orConditions: Prisma.crm_leadsWhereInput[] = [];
  if (cleanedMobile.length >= 7) {
    const last10 = cleanedMobile.slice(-10);
    orConditions.push(
      { mobile: cleanedMobile },
      { mobile: `+91${last10}` },
      { mobile: { endsWith: last10 } },
    );
  }
  if (cleanedEmail) {
    orConditions.push({ email: cleanedEmail });
  }
  if (cleanedIg) {
    orConditions.push(
      { instagram_username: cleanedIg },
      { instagram_username: `@${cleanedIg}` },
    );
  }

  if (orConditions.length === 0) return [];

  return prisma.crm_leads.findMany({
    where: {
      OR: orConditions,
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: {
      id: true,
      name: true,
      category: true,
      stage: true,
      mobile: true,
      email: true,
      instagram_username: true,
      created_at: true,
    },
    take: 50,
  });
}

export async function updateCrmLeadStage(
  leadId: number,
  newStage: string,
  adminName = "Admin",
  notes = "",
) {
  const lead = await prisma.crm_leads.findUnique({
    where: { id: leadId },
    select: { stage: true },
  });
  if (!lead) return false;
  if (lead.stage === newStage) return true;

  await prisma.crm_leads.update({
    where: { id: leadId },
    data: {
      stage: newStage,
      is_lost: newStage === "Lost",
      ...(newStage === "Lost" && notes ? { lost_reason: notes } : {}),
      updated_at: new Date(),
    },
  });

  const desc = `Stage updated from '${lead.stage ?? "Unknown"}' to '${newStage}'${
    notes ? `. Notes: ${notes}` : ""
  }`;
  await logCrmActivity(leadId, "Stage Changed", desc, adminName, {
    old_stage: lead.stage,
    new_stage: newStage,
    notes,
  });
  return true;
}

export async function getCrmDashboardStats() {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    await prisma.crm_followups.updateMany({
      where: {
        status: "Pending",
        due_date: { lt: today },
      },
      data: { status: "Overdue" },
    });

    const [
      totalLeads,
      newLeadsToday,
      normalLeads,
      creatorLeads,
      businessLeads,
      samplesPending,
      samplesDispatched,
      samplesDelivered,
      followupsDueToday,
      overdueFollowups,
      convertedCustomers,
    ] = await Promise.all([
      prisma.crm_leads.count({
        where: {
          is_lost: false,
          stage: { notIn: ["Converted Customer", "Completed Collab"] },
        },
      }),
      prisma.crm_leads.count({
        where: {
          created_at: { gte: today },
          is_lost: false,
          stage: { notIn: ["Converted Customer", "Completed Collab"] },
        },
      }),
      prisma.crm_leads.count({
        where: {
          category: "Normal_Person",
          is_lost: false,
          stage: { not: "Converted Customer" },
        },
      }),
      prisma.crm_leads.count({
        where: {
          category: "Creator",
          is_lost: false,
          stage: { not: "Completed Collab" },
        },
      }),
      prisma.crm_leads.count({
        where: {
          category: "Business",
          is_lost: false,
          stage: { not: "Converted Customer" },
        },
      }),
      prisma.crm_samples.count({ where: { approval_status: "Pending" } }),
      prisma.crm_samples.count({
        where: { delivery_status: { in: ["Dispatched", "In_Transit"] } },
      }),
      prisma.crm_samples.count({ where: { delivery_status: "Delivered" } }),
      prisma.crm_followups.count({
        where: { status: "Pending", due_date: { lte: new Date() } },
      }),
      prisma.crm_followups.count({ where: { status: "Overdue" } }),
      prisma.crm_leads.count({
        where: { stage: { in: ["Converted Customer", "Completed Collab"] } },
      }),
    ]);

    return {
      tablesReady: true,
      totalLeads,
      newLeadsToday,
      normalLeads,
      creatorLeads,
      businessLeads,
      samplesPending,
      samplesDispatched,
      samplesDelivered,
      followupsDueToday,
      overdueFollowups,
      convertedCustomers,
    };
  } catch (err) {
    if (isCrmTableMissingError(err)) {
      return {
        tablesReady: false,
        totalLeads: 0,
        newLeadsToday: 0,
        normalLeads: 0,
        creatorLeads: 0,
        businessLeads: 0,
        samplesPending: 0,
        samplesDispatched: 0,
        samplesDelivered: 0,
        followupsDueToday: 0,
        overdueFollowups: 0,
        convertedCustomers: 0,
      };
    }
    throw err;
  }
}
