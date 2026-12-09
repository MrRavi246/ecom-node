import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthorizedAdmin } from "../../../../../lib/auth/authorization";
import { hasSameOrigin } from "../../../../../lib/auth/origin";
import { loadEnv } from "../../../../../lib/env";
import { prisma } from "../../../../../lib/prisma";

const updateSchema = z.object({
  status: z.enum(["Pending", "Approved", "Rejected", "Contacted"]).optional(),
  notes: z.string().optional(),
});

export async function PATCH(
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
  const distId = Number.parseInt(id, 10);
  if (!Number.isInteger(distId) || distId <= 0) {
    return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid payload" }, { status: 400 });
  }

  await prisma.distributors.update({
    where: { id: distId },
    data: {
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
      ...(parsed.data.notes !== undefined ? { notes: parsed.data.notes } : {}),
      updated_at: new Date(),
    },
  });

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
  const distId = Number.parseInt(id, 10);
  if (!Number.isInteger(distId) || distId <= 0) {
    return NextResponse.json({ success: false, message: "Invalid ID" }, { status: 400 });
  }

  await prisma.distributors.delete({ where: { id: distId } });
  return NextResponse.json({ success: true });
}
