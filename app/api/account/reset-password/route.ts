import { NextResponse } from "next/server";
import { z } from "zod";
import { resetCustomerPassword } from "../../../../lib/auth/account-service";
import { requireSameOrigin } from "../../../../lib/auth/origin";
import { passwordSchema } from "../../../../lib/auth/password-policy";
import { consumeRateLimit } from "../../../../lib/rate-limit";
import { hashResetToken } from "../../../../lib/auth/one-time-tokens";
import { readJsonBody } from "../../../../lib/http-json";

const resetSchema = z.object({
  token: z.string().regex(/^[a-f\d]{64}$/i),
  password: passwordSchema,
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
  const parsed = resetSchema.safeParse(body.value);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid reset request" }, { status: 400 });
  }

  const limit = await consumeRateLimit(
    "passwordReset",
    hashResetToken(parsed.data.token),
    request,
  );
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many reset attempts" }, { status: 429 });
  }
  if (!(await resetCustomerPassword(parsed.data.token, parsed.data.password))) {
    return NextResponse.json({ error: "Reset link is invalid, expired, or already used" }, { status: 400 });
  }

  return NextResponse.json({ message: "Password reset complete", redirectTo: "/login?reset=success" });
}
