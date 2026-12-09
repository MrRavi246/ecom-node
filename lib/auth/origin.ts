import { NextResponse } from "next/server";
import { loadEnv } from "../env";

const mutationMethods = new Set(["POST", "PUT", "DELETE"]);

export function hasSameOrigin(request: Request, appUrl: string): boolean {
  const requestOrigin = request.headers.get("origin") ?? request.headers.get("referer");
  if (!requestOrigin) {
    return false;
  }

  try {
    return new URL(requestOrigin).origin === new URL(appUrl).origin;
  } catch {
    return false;
  }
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
