import { NextResponse } from "next/server";
import { z } from "zod";
import { registerCustomer } from "../../../../lib/auth/account-service";
import { requireSameOrigin } from "../../../../lib/auth/origin";
import { passwordSchema } from "../../../../lib/auth/password-policy";
import { canRedirectLocally } from "../../../../lib/auth/redirects";
import { consumeRateLimit } from "../../../../lib/rate-limit";
import { readJsonBody } from "../../../../lib/http-json";
import { loadEnv } from "../../../../lib/env";

const registerSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(150),
  phone: z.string().trim().min(1).max(20).regex(/^[0-9+().\-\s]+$/),
  password: passwordSchema,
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
  const parsed = registerSchema.safeParse(body.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid registration details" }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  try {
    const limit = await consumeRateLimit("register", email, request);
    if (!limit.allowed) {
      return NextResponse.json({ error: "Too many registration attempts" }, { status: 429 });
    }

    const created = await registerCustomer({
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      email,
      phone: parsed.data.phone,
      password: parsed.data.password,
    });
    if (!created) {
      return NextResponse.json({ error: "An account with that email already exists" }, { status: 409 });
    }
  } catch (error) {
    console.error("[register] Registration error:", error);
    const message =
      error instanceof Error && error.message.includes("SMTP configuration")
        ? "Email service is not configured yet. Please contact support."
        : "Unable to complete registration right now. Please try again.";
    return NextResponse.json({ error: message }, { status: 500 });
  }

  const redirectTo = canRedirectLocally(
    parsed.data.redirectTo ?? "/profile",
    loadEnv().APP_URL,
  );
  return NextResponse.json(
    {
      message: "Account created. Check your email for a verification code.",
      redirectTo: `/verify-otp?email=${encodeURIComponent(email)}&next=${encodeURIComponent(redirectTo)}`,
    },
    { status: 201 },
  );
}
