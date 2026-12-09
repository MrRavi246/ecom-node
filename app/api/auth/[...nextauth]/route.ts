import { NextRequest, NextResponse } from "next/server";
import { handlers } from "../../../../auth";
import { requireSameOrigin } from "../../../../lib/auth/origin";
import { consumeRateLimit } from "../../../../lib/rate-limit";

export const GET = handlers.GET;

export async function POST(request: NextRequest): Promise<Response> {
  const originError = requireSameOrigin(request);
  if (originError) {
    return originError;
  }

  const provider = request.nextUrl.pathname.match(
    /\/callback\/(customer-credentials|admin-credentials)$/,
  )?.[1];
  if (provider) {
    const form = await request.clone().formData();
    const identity = String(
      form.get(provider === "admin-credentials" ? "username" : "email") ?? "",
    );
    const result = await consumeRateLimit("login", `${provider}:${identity}`, request);
    if (!result.allowed) {
      return NextResponse.json(
        { error: "Too many sign-in attempts. Try again later." },
        {
          status: 429,
          headers: { "Retry-After": String(Math.max(1, Math.ceil((result.resetAt - Date.now()) / 1000))) },
        },
      );
    }
  }

  return handlers.POST(request);
}
