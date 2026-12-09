import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthorizedAdmin } from "../../../../../lib/auth/authorization";
import { hasSameOrigin } from "../../../../../lib/auth/origin";
import { loadEnv } from "../../../../../lib/env";
import { prisma } from "../../../../../lib/prisma";
import {
  detectCrmDuplicates,
  logCrmActivity,
  updateCrmLeadStage,
} from "../../../../../services/crm/crm-service";

const CHECKLIST_FIELDS = {
  sample_received: "checklist_sample_received",
  tried_product: "checklist_tried_product",
  ig_story: "checklist_ig_story",
  tagged_pureera: "checklist_tagged_pureera",
  reel: "checklist_reel",
  review_video: "checklist_review_video",
  review_photo: "checklist_review_photo",
} as const;

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("detect_duplicates"),
    mobile: z.string().optional(),
    email: z.string().optional(),
    instagram: z.string().optional(),
    exclude_id: z.coerce.number().int().positive().optional(),
  }),
  z.object({
    action: z.literal("update_stage"),
    lead_id: z.coerce.number().int().positive(),
    stage: z.string().trim().min(1).max(100),
    notes: z.string().optional().default(""),
  }),
  z.object({
    action: z.literal("toggle_checklist"),
    lead_id: z.coerce.number().int().positive(),
    item: z.enum([
      "sample_received",
      "tried_product",
      "ig_story",
      "tagged_pureera",
      "reel",
      "review_video",
      "review_photo",
    ]),
    status: z.boolean(),
  }),
  z.object({
    action: z.literal("add_sample"),
    lead_id: z.coerce.number().int().positive(),
    products_sent: z.string().trim().min(1),
    quantity: z.coerce.number().int().positive().default(1),
    notes: z.string().optional().default(""),
  }),
  z.object({
    action: z.literal("update_sample_status"),
    sample_id: z.coerce.number().int().positive(),
    approval_status: z.enum(["Pending", "Approved", "Rejected"]),
    delivery_status: z.enum([
      "Processing",
      "Dispatched",
      "In_Transit",
      "Out_for_Delivery",
      "Delivered",
      "Failed",
    ]),
    courier_name: z.string().trim().max(150).optional().default(""),
    tracking_number: z.string().trim().max(150).optional().default(""),
    tracking_url: z.string().trim().max(500).optional().default(""),
  }),
  z.object({
    action: z.literal("add_followup"),
    lead_id: z.coerce.number().int().positive(),
    followup_type: z.string().trim().max(100).default("Call"),
    due_date: z.string().min(1),
    priority: z.enum(["Low", "Medium", "High", "Urgent"]).default("Medium"),
    notes: z.string().optional().default(""),
  }),
  z.object({
    action: z.literal("complete_followup"),
    followup_id: z.coerce.number().int().positive(),
    status: z.enum(["Completed", "Cancelled"]).default("Completed"),
  }),
  z.object({
    action: z.literal("add_note"),
    lead_id: z.coerce.number().int().positive(),
    note: z.string().trim().min(1),
  }),
]);

export async function POST(request: NextRequest) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON" }, { status: 400 });
  }

  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { success: false, message: "Invalid action parameters" },
      { status: 400 },
    );
  }

  const adminName = admin.username ?? "Admin";
  const d = parsed.data;

  switch (d.action) {
    case "detect_duplicates": {
      const duplicates = await detectCrmDuplicates(
        d.mobile,
        d.email,
        d.instagram,
        d.exclude_id,
      );
      return NextResponse.json({ success: true, duplicates });
    }

    case "update_stage": {
      const ok = await updateCrmLeadStage(d.lead_id, d.stage, adminName, d.notes);
      return NextResponse.json({
        success: ok,
        message: ok ? "Stage updated successfully." : "Lead not found.",
      });
    }

    case "toggle_checklist": {
      const col = CHECKLIST_FIELDS[d.item];
      const dateCol = `${col}_at` as const;
      const now = d.status ? new Date() : null;

      await prisma.crm_creator_details.upsert({
        where: { lead_id: d.lead_id },
        create: {
          lead_id: d.lead_id,
          [col]: d.status,
          [dateCol]: now,
        },
        update: {
          [col]: d.status,
          [dateCol]: now,
          updated_at: new Date(),
        },
      });

      const row = await prisma.crm_creator_details.findUnique({
        where: { lead_id: d.lead_id },
        select: {
          checklist_sample_received: true,
          checklist_tried_product: true,
          checklist_ig_story: true,
          checklist_tagged_pureera: true,
          checklist_reel: true,
          checklist_review_video: true,
          checklist_review_photo: true,
        },
      });

      const completed = row ? Object.values(row).filter(Boolean).length : 0;
      const percentage = Math.round((completed / 7) * 100);

      await logCrmActivity(
        d.lead_id,
        "Creator Checklist",
        `Checklist item '${d.item}' set to ${d.status ? "Completed" : "Pending"} (${percentage}% done)`,
        adminName,
      );

      if (d.item === "ig_story" && d.status) {
        await updateCrmLeadStage(
          d.lead_id,
          "Review Received",
          adminName,
          "Auto stage update via IG Story checklist completion.",
        );
      } else if (completed === 7) {
        await updateCrmLeadStage(
          d.lead_id,
          "Completed Collab",
          adminName,
          "All 7 creator checklist items completed!",
        );
      }

      return NextResponse.json({ success: true, completed_count: completed, percentage });
    }

    case "add_sample": {
      const sample = await prisma.crm_samples.create({
        data: {
          lead_id: d.lead_id,
          products_sent: d.products_sent,
          quantity: d.quantity,
          notes: d.notes || null,
        },
      });
      await logCrmActivity(
        d.lead_id,
        "Sample Requested",
        `Sample requested: ${d.products_sent} (Qty: ${d.quantity})`,
        adminName,
      );
      return NextResponse.json({ success: true, id: sample.id });
    }

    case "update_sample_status": {
      const sample = await prisma.crm_samples.update({
        where: { id: d.sample_id },
        data: {
          approval_status: d.approval_status,
          delivery_status: d.delivery_status,
          courier_name: d.courier_name || null,
          tracking_number: d.tracking_number || null,
          tracking_url: d.tracking_url || null,
          ...(d.approval_status === "Approved"
            ? { approved_by: adminName, approved_at: new Date() }
            : {}),
          ...(d.delivery_status === "Dispatched" || d.delivery_status === "In_Transit"
            ? { dispatch_date: new Date() }
            : {}),
          ...(d.delivery_status === "Delivered" ? { delivery_date: new Date() } : {}),
          updated_at: new Date(),
        },
      });
      await logCrmActivity(
        sample.lead_id,
        "Sample Updated",
        `Sample #${sample.id} updated: Approval=${d.approval_status}, Delivery=${d.delivery_status}`,
        adminName,
      );
      return NextResponse.json({ success: true });
    }

    case "add_followup": {
      const fu = await prisma.crm_followups.create({
        data: {
          lead_id: d.lead_id,
          followup_type: d.followup_type,
          due_date: new Date(d.due_date),
          priority: d.priority,
          assigned_admin: adminName,
          notes: d.notes || null,
        },
      });
      await logCrmActivity(
        d.lead_id,
        "Follow-up Scheduled",
        `Scheduled ${d.followup_type} (${d.priority}) for ${d.due_date}`,
        adminName,
      );
      return NextResponse.json({ success: true, id: fu.id });
    }

    case "complete_followup": {
      const fu = await prisma.crm_followups.update({
        where: { id: d.followup_id },
        data: {
          status: d.status,
          completed_date: d.status === "Completed" ? new Date() : null,
          updated_at: new Date(),
        },
      });
      await logCrmActivity(
        fu.lead_id,
        "Follow-up Updated",
        `Follow-up #${fu.id} marked as ${d.status}.`,
        adminName,
      );
      return NextResponse.json({ success: true });
    }

    case "add_note": {
      const note = await prisma.crm_lead_notes.create({
        data: {
          lead_id: d.lead_id,
          admin_name: adminName,
          note: d.note,
        },
      });
      await logCrmActivity(d.lead_id, "Note Added", d.note, adminName);
      return NextResponse.json({ success: true, id: note.id });
    }
  }
}
