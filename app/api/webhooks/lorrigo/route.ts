import { NextRequest, NextResponse } from "next/server";
import { loadEnv } from "../../../../lib/env";
import {
  handleLorrigoWebhook,
  verifyLorrigoWebhookSignature,
} from "../../../../services/lorrigo/shipment-service";

export async function POST(request: NextRequest) {
  const secret = loadEnv().LORRIGO_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json(
      { status: "error", message: "Lorrigo webhook secret is not configured" },
      { status: 503 },
    );
  }

  const rawBody = await request.text();
  const signature =
    request.headers.get("x-api-key") ||
    request.headers.get("x-lorrigo-signature") ||
    request.headers.get("x-webhook-signature");

  if (!verifyLorrigoWebhookSignature(rawBody, signature, secret)) {
    return NextResponse.json(
      { status: "error", message: "Invalid webhook signature" },
      { status: 401 },
    );
  }

  if (!rawBody.trim()) {
    return NextResponse.json({
      status: "ok",
      message: "Lorrigo webhook endpoint active",
    });
  }

  let payload: unknown;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json(
      { status: "error", message: "Invalid JSON payload" },
      { status: 400 },
    );
  }

  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return NextResponse.json(
      { status: "error", message: "Invalid JSON payload" },
      { status: 400 },
    );
  }

  try {
    const result = await handleLorrigoWebhook(payload as Record<string, unknown>);
    if (!result.success) {
      return NextResponse.json(
        { status: "error", message: result.message },
        { status: 422 },
      );
    }
    return NextResponse.json({ status: "ok", message: result.message });
  } catch (err) {
    console.error("Lorrigo webhook error:", err);
    return NextResponse.json(
      { status: "error", message: "Internal processing error" },
      { status: 500 },
    );
  }
}
