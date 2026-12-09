import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthorizedAdmin } from "../../../../../../lib/auth/authorization";
import { hasSameOrigin } from "../../../../../../lib/auth/origin";
import { loadEnv } from "../../../../../../lib/env";
import { prisma } from "../../../../../../lib/prisma";
import {
  cleanInstagram,
  cleanPhone,
  logCrmActivity,
} from "../../../../../../services/crm/crm-service";

const updateLeadSchema = z.object({
  name: z.string().trim().min(1).max(255),
  instagram_username: z.string().trim().max(150).optional().default(""),
  mobile: z.string().trim().max(50).optional().default(""),
  email: z.string().trim().max(255).optional().default(""),
  city: z.string().trim().max(150).optional().default(""),
  source: z.string().trim().max(100).default("Instagram DM"),
  category: z.enum(["Normal_Person", "Creator", "Business"]).default("Normal_Person"),
  stage: z.string().trim().max(100).default("New DM"),
  assigned_admin: z.string().trim().max(100).default("Admin"),
  notes: z.string().optional().default(""),
  profile_niche: z.string().trim().max(150).optional().default(""),
  follower_count: z.coerce.number().int().nonnegative().optional().default(0),
  business_name: z.string().trim().max(255).optional().default(""),
  business_type: z.string().trim().max(100).optional().default("Restaurant"),
  owner_name: z.string().trim().max(255).optional().default(""),
  monthly_requirement: z.string().trim().max(255).optional().default(""),
  expected_order_value: z.coerce.number().nonnegative().optional().default(0),
});

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasSameOrigin(request, loadEnv().APP_URL)) {
    return NextResponse.json({ success: false, message: "Invalid request origin" }, { status: 403 });
  }
  const authResult = await getAuthorizedAdmin("admin:access");
  if (!authResult.admin) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: authResult.status ?? 401 },
    );
  }
  const admin = authResult.admin;

  const { id } = await context.params;
  const leadId = Number.parseInt(id, 10);
  if (!Number.isInteger(leadId) || leadId <= 0) {
    return NextResponse.json({ success: false, message: "Invalid lead ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Validation failed" }, { status: 400 });
  }

  const d = parsed.data;
  await prisma.$transaction(async (tx) => {
    await tx.crm_leads.update({
      where: { id: leadId },
      data: {
        name: d.name,
        instagram_username: cleanInstagram(d.instagram_username) || null,
        mobile: cleanPhone(d.mobile) || d.mobile || null,
        email: d.email.toLowerCase() || null,
        city: d.city || null,
        source: d.source,
        category: d.category,
        stage: d.stage,
        is_lost: d.stage === "Lost",
        assigned_admin: d.assigned_admin,
        notes: d.notes || null,
        updated_at: new Date(),
      },
    });

    if (d.category === "Creator") {
      await tx.crm_creator_details.upsert({
        where: { lead_id: leadId },
        create: {
          lead_id: leadId,
          profile_niche: d.profile_niche || null,
          follower_count: d.follower_count,
        },
        update: {
          profile_niche: d.profile_niche || null,
          follower_count: d.follower_count,
          updated_at: new Date(),
        },
      });
    } else if (d.category === "Business") {
      await tx.crm_business_details.upsert({
        where: { lead_id: leadId },
        create: {
          lead_id: leadId,
          business_name: d.business_name || d.name,
          business_type: d.business_type,
          owner_name: d.owner_name || null,
          monthly_requirement: d.monthly_requirement || null,
          expected_order_value: d.expected_order_value,
        },
        update: {
          business_name: d.business_name || d.name,
          business_type: d.business_type,
          owner_name: d.owner_name || null,
          monthly_requirement: d.monthly_requirement || null,
          expected_order_value: d.expected_order_value,
          updated_at: new Date(),
        },
      });
    }
  });

  await logCrmActivity(
    leadId,
    "Lead Updated",
    "Lead profile details updated.",
    admin.username ?? "Admin",
  );

  return NextResponse.json({ success: true });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasSameOrigin(request, loadEnv().APP_URL)) {
    return NextResponse.json({ success: false, message: "Invalid request origin" }, { status: 403 });
  }
  const authResult = await getAuthorizedAdmin("admin:access");
  if (!authResult.admin) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: authResult.status ?? 401 },
    );
  }
  const admin = authResult.admin;

  const { id } = await context.params;
  const leadId = Number.parseInt(id, 10);
  if (!Number.isInteger(leadId) || leadId <= 0) {
    return NextResponse.json({ success: false, message: "Invalid lead ID" }, { status: 400 });
  }

  await prisma.crm_leads.delete({ where: { id: leadId } });
  return NextResponse.json({ success: true });
}
