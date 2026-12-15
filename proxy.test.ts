import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "./proxy";

describe("request proxy security policies", () => {
  it.each(["GET", "HEAD"])("permanently redirects %s .php URLs and preserves queries", (method) => {
    const request = new NextRequest("https://store.example/products.php?id=17", { method });
    const response = proxy(request);

    expect(response.status).toBe(301);
    expect(response.headers.get("location")).toBe("https://store.example/products?id=17");
  });

  it("does not redirect POST /webhook.php", () => {
    const request = new NextRequest("https://store.example/webhook.php", { method: "POST" });
    const response = proxy(request);

    expect(response.status).not.toBe(301);
    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it.each(["POST", "PUT", "DELETE"])(
    "rejects cross-origin %s mutations while allowing same-origin mutations",
    (method) => {
      const originalAppUrl = process.env.APP_URL;
      process.env.APP_URL = "https://store.example";
      try {
        const crossOrigin = proxy(
          new NextRequest("https://store.example/api/account/register", {
            method,
            headers: { origin: "https://attacker.example" },
          }),
        );
        const sameOrigin = proxy(
          new NextRequest("https://store.example/api/account/register", {
            method,
            headers: { origin: "https://store.example" },
          }),
        );

        expect(crossOrigin.status).toBe(403);
        expect(sameOrigin.headers.get("x-middleware-next")).toBe("1");
      } finally {
        if (originalAppUrl === undefined) {
          delete process.env.APP_URL;
        } else {
          process.env.APP_URL = originalAppUrl;
        }
      }
    },
  );

  it("sets strict security CSP directives without strict-dynamic or unsafe-eval", () => {
    const publicResponse = proxy(new NextRequest("https://store.example/shop"));
    const privateResponse = proxy(new NextRequest("https://store.example/checkout"));
    const publicPolicy = publicResponse.headers.get("content-security-policy") ?? "";
    const privatePolicy = privateResponse.headers.get("content-security-policy") ?? "";

    expect(publicPolicy).not.toContain("strict-dynamic");
    expect(privatePolicy).not.toContain("strict-dynamic");
    expect(publicPolicy).not.toContain("unsafe-eval");
    expect(privatePolicy).not.toContain("unsafe-eval");
    for (const directive of [
      "object-src 'none'",
      "base-uri 'self'",
      "frame-ancestors 'self'",
      "https://checkout.razorpay.com",
      "https://accounts.google.com",
    ]) {
      expect(publicPolicy).toContain(directive);
      expect(privatePolicy).toContain(directive);
    }
  });
});
