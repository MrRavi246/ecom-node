import { NextResponse } from "next/server";
import { loadEnv } from "../env";

const mutationMethods = new Set(["POST", "PUT", "DELETE"]);

export function hasSameOrigin(request: Request, appUrl: string): boolean {
  const requestOrigin = request.headers.get("origin") ?? request.headers.get("referer");
  if (!requestOrigin) {
    return false;
  }

  let parsedOrigin: string;
  try {
    parsedOrigin = new URL(requestOrigin).origin;
  } catch {
    return false;
  }

  const trimmedAppUrl = appUrl.trim();
  if (trimmedAppUrl) {
    try {
      if (parsedOrigin === new URL(trimmedAppUrl).origin) {
        return true;
      }
    } catch {
      // Fall through to host-based check if APP_URL is malformed
    }
  }

  const trustProxy = process.env.TRUST_PROXY?.trim() === "true";
  const hostHeader =
    (trustProxy ? request.headers.get("x-forwarded-host") : null)?.split(",")[0]?.trim() ||
    request.headers.get("host")?.split(",")[0]?.trim();

  if (hostHeader) {
    const forwardedProto = trustProxy
      ? request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase()
      : undefined;
    const protocol =
      forwardedProto === "http" || forwardedProto === "https"
        ? forwardedProto
        : new URL(request.url).protocol.replace(":", "");
    return parsedOrigin === `${protocol}://${hostHeader}`;
  }

  return false;
}

export function requireSameOrigin(request: Request): NextResponse | null {
  if (!mutationMethods.has(request.method.toUpperCase())) {
    return null;
  }

  if (hasSameOrigin(request, loadEnv().APP_URL)) {
    return null;
  }

  return NextResponse.json({ error: "Invalid request origin" }, { status: 403 });
}
