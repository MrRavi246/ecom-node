import { NextRequest, NextResponse } from "next/server";
import { handlers } from "../../../../auth";
import { requireSameOrigin } from "../../../../lib/auth/origin";
import { consumeRateLimit } from "../../../../lib/rate-limit";

function normalizeAuthRequest(request: NextRequest): NextRequest {
  if (process.env.NODE_ENV !== "production") {
    return request;
  }

  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase();
  const url = request.nextUrl.clone();
  if (forwardedProto === "https" && url.protocol === "https:") {
    return request;
  }

  url.protocol = "https:";
  const headers = new Headers(request.headers);
  headers.set("x-forwarded-proto", "https");

  return new NextRequest(url, {
    method: request.method,
    headers,
    ...(request.method !== "GET" && request.method !== "HEAD" && request.body
      ? { body: request.body, duplex: "half" as const }
      : {}),
  });
}

export async function GET(request: NextRequest): Promise<Response> {
  return handlers.GET(normalizeAuthRequest(request));
}

export async function POST(request: NextRequest): Promise<Response> {
  const normalizedRequest = normalizeAuthRequest(request);
  const originError = requireSameOrigin(normalizedRequest);
  if (originError) {
    return originError;
  }

  const provider = normalizedRequest.nextUrl.pathname.match(
    /\/callback\/(customer-credentials|admin-credentials)$/,
  )?.[1];
  if (provider) {
    const form = await normalizedRequest.clone().formData();
    const identity = String(
      form.get(provider === "admin-credentials" ? "username" : "email") ?? "",
    );
    const result = await consumeRateLimit("login", `${provider}:${identity}`, normalizedRequest);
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

  return handlers.POST(normalizedRequest);
}
