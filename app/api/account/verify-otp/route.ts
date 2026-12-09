import { NextResponse } from "next/server";
import { z } from "zod";
import { verifyCustomerOtp } from "../../../../lib/auth/account-service";
import { requireSameOrigin } from "../../../../lib/auth/origin";
import { canRedirectLocally } from "../../../../lib/auth/redirects";
import { consumeRateLimit } from "../../../../lib/rate-limit";
import { readJsonBody } from "../../../../lib/http-json";
import { loadEnv } from "../../../../lib/env";

const verifySchema = z.object({
  email: z.string().trim().email().max(150),
  otp: z.string().regex(/^\d{6}$/),
  redirectTo: z.string().max(2048).optional(),
});

export async function POST(request: Request): Promise<Response> {
  const originError = requireSameOrigin(request);
  if (originError) {
    return originError;
  }

  const body = await readJsonBody(request);
  if (!body.ok) {
    return NextResponse.json({ error: "Invalid JSON request" }, { status: 400 });
  }
  const parsed = verifySchema.safeParse(body.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid verification details" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const limit = await consumeRateLimit("otp", email, request);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many verification attempts" }, { status: 429 });
  }
  if (!(await verifyCustomerOtp(email, parsed.data.otp))) {
    return NextResponse.json({ error: "Invalid or expired verification code" }, { status: 400 });
  }

  const callbackUrl = canRedirectLocally(
    parsed.data.redirectTo ?? "/profile",
    loadEnv().APP_URL,
  );
  return NextResponse.json({
    message: "Email verified",
    redirectTo: `/login?verified=1&callbackUrl=${encodeURIComponent(callbackUrl)}`,
  });
}
