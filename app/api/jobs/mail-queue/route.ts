import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { loadEnv } from "@/lib/env";
import { processMailQueueBatch } from "@/services/email/queue-worker";

function hasValidBearerToken(request: Request, secret: string): boolean {
  const authorization = request.headers.get("authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return false;
  const provided = Buffer.from(authorization.slice(7));
  const expected = Buffer.from(secret);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

export async function POST(request: Request): Promise<Response> {
  const env = loadEnv();
  if (!env.MAIL_QUEUE_SECRET) {
    return NextResponse.json({ error: "Mail worker is not configured" }, { status: 503 });
  }
  if (!hasValidBearerToken(request, env.MAIL_QUEUE_SECRET)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await processMailQueueBatch();
    return NextResponse.json(result, {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch {
    console.error("Mail queue worker failed");
    return NextResponse.json({ error: "Mail queue processing failed" }, { status: 500 });
  }
}
