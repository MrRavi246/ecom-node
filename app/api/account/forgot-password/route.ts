import { NextResponse } from "next/server";
import { z } from "zod";
import { requestPasswordReset } from "../../../../lib/auth/account-service";
import { requireSameOrigin } from "../../../../lib/auth/origin";
import { consumeRateLimit } from "../../../../lib/rate-limit";
import { readJsonBody } from "../../../../lib/http-json";

const emailSchema = z.object({ email: z.string().trim().email().max(150) });

export async function POST(request: Request): Promise<Response> {
  const originError = requireSameOrigin(request);
  if (originError) {
    return originError;
  }

  const body = await readJsonBody(request);
  if (!body.ok) {
    return NextResponse.json({ error: "Invalid JSON request" }, { status: 400 });
  }
  const parsed = emailSchema.safeParse(body.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid email address" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const limit = await consumeRateLimit("passwordReset", email, request);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many reset requests" }, { status: 429 });
  }

  await requestPasswordReset(email);
  return NextResponse.json({
    message: "If an account exists for that address, a reset link has been sent.",
  });
}
