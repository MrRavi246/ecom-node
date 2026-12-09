import { NextRequest, NextResponse } from "next/server";
import { getAuthorizedAdmin } from "../../../../../lib/auth/authorization";
import { hasSameOrigin } from "../../../../../lib/auth/origin";
import { loadEnv } from "../../../../../lib/env";
import { processMailQueueBatch } from "../../../../../services/email/queue-worker";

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

  const summary = await processMailQueueBatch(20);
  return NextResponse.json({ success: true, summary });
}
