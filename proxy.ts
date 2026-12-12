import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { hasSameOrigin } from "./lib/auth/origin";

const nonceRoutes = [
  "/checkout",
  "/cart",
  "/profile",
  "/login",
  "/register",
  "/verify-otp",
  "/forgot-password",
  "/reset-password",
  "/order-success",
  "/admin",
];
const mutationMethods = new Set(["POST", "PUT", "DELETE"]);

function usesNonce(pathname: string): boolean {
  return nonceRoutes.some((route) => pathname === route || pathname.startsWith(`${route}/`));
}

function makeContentSecurityPolicy(nonce?: string): string {
  const devEval = process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : "";
  const scriptPolicy = nonce
    ? `'self' 'nonce-${nonce}' 'strict-dynamic'${devEval} https://checkout.razorpay.com https://accounts.google.com`
    : `'self' 'unsafe-inline'${devEval} https://checkout.razorpay.com https://accounts.google.com https://apis.google.com`;
  const stylePolicy = "'self' 'unsafe-inline' https://fonts.googleapis.com";
  const directives = [
    "default-src 'self'",
    `script-src ${scriptPolicy}`,
    `style-src ${stylePolicy}`,
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https://fonts.gstatic.com",
    "connect-src 'self' https://api.razorpay.com https://lumberjack.razorpay.com https://accounts.google.com https://oauth2.googleapis.com",
    "frame-src 'self' https://api.razorpay.com https://checkout.razorpay.com https://accounts.google.com",
    "form-action 'self' https://checkout.razorpay.com",
    "frame-ancestors 'self'",
    "object-src 'none'",
    "base-uri 'self'",
  ];

  if (process.env.NODE_ENV === "production") {
    directives.push("upgrade-insecure-requests");
  }

  return directives.join("; ");
}

function addSecurityHeaders(response: NextResponse, contentSecurityPolicy: string): NextResponse {
  response.headers.set("Content-Security-Policy", contentSecurityPolicy);
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "SAMEORIGIN");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");

  if (process.env.NODE_ENV === "production") {
    response.headers.set("Strict-Transport-Security", "max-age=31536000");
  }

  return response;
}

export function proxy(request: NextRequest): NextResponse {
  const url = request.nextUrl.clone();
  let redirect = false;
  const path = url.pathname;
  const safeRedirectMethod = request.method === "GET" || request.method === "HEAD";
  const isPhpPath = safeRedirectMethod && path.toLowerCase().endsWith(".php");

  if (isPhpPath) {
    if (path.toLowerCase().endsWith("/index.php")) {
      url.pathname = path.slice(0, -"index.php".length) || "/";
    } else {
      url.pathname = path.slice(0, -".php".length) || "/";
    }
    redirect = true;
  }

  const forwardedProto =
    process.env.TRUST_PROXY === "true"
      ? request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim().toLowerCase()
      : undefined;
  const secureRequest = url.protocol === "https:" || forwardedProto === "https";

  if (process.env.NODE_ENV === "production" && !secureRequest) {
    if (!safeRedirectMethod) {
      return addSecurityHeaders(
        NextResponse.json({ error: "HTTPS required" }, { status: 400 }),
        makeContentSecurityPolicy(),
      );
    }
    url.protocol = "https:";
    redirect = true;
  }

  if (redirect) {
    const appUrl = process.env.APP_URL;
    if (appUrl) {
      const canonicalUrl = new URL(appUrl);
      url.host = canonicalUrl.host;
      if (process.env.NODE_ENV === "production") {
        url.protocol = canonicalUrl.protocol;
      }
    }
    return addSecurityHeaders(
      NextResponse.redirect(url, 301),
      makeContentSecurityPolicy(),
    );
  }

  const isWebhookPath = path === "/webhook.php" || path === "/api/webhooks/lorrigo";
  if (
    mutationMethods.has(request.method.toUpperCase()) &&
    !isWebhookPath &&
    !hasSameOrigin(request, process.env.APP_URL ?? "")
  ) {
    return addSecurityHeaders(
      NextResponse.json({ error: "Invalid request origin" }, { status: 403 }),
      makeContentSecurityPolicy(),
    );
  }

  const nonce = usesNonce(path) ? randomBytes(18).toString("base64") : undefined;
  const contentSecurityPolicy = makeContentSecurityPolicy(nonce);
  const requestHeaders = nonce ? new Headers(request.headers) : undefined;

  if (nonce && requestHeaders) {
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("Content-Security-Policy", contentSecurityPolicy);
  }

  const response = requestHeaders
    ? NextResponse.next({ request: { headers: requestHeaders } })
    : NextResponse.next();
  return addSecurityHeaders(response, contentSecurityPolicy);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
