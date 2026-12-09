import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getAuthorizedAdmin } from "../../../../lib/auth/authorization";
import { hasSameOrigin } from "../../../../lib/auth/origin";
import { loadEnv } from "../../../../lib/env";
import { prisma } from "../../../../lib/prisma";

const settingsSchema = z.object({
  settings: z.record(z.string(), z.string()),
});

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

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Invalid settings" }, { status: 400 });
  }

  await prisma.$transaction(
    Object.entries(parsed.data.settings).map(([key, value]) =>
      prisma.loyalty_settings.upsert({
        where: { setting_key: key },
        create: { setting_key: key, setting_value: value },
        update: { setting_value: value, updated_at: new Date() },
      }),
    ),
  );

  return NextResponse.json({ success: true });
}
