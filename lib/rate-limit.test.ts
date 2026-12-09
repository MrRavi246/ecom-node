import { describe, expect, it } from "vitest";
import {
  checkRateLimit,
  consumeRateLimit,
  MemoryCounterStore,
  rateLimitPolicies,
} from "./rate-limit";

describe("rate limiting", () => {
  it("allows only the configured number of requests in a window", async () => {
    const store = new MemoryCounterStore();
    const policy = rateLimitPolicies.login;
    const now = 1_000_000;

    for (let attempt = 0; attempt < policy.limit; attempt += 1) {
      await expect(checkRateLimit(store, "login", "user@example.test", policy.limit, policy.windowMs, now))
        .resolves.toMatchObject({ allowed: true });
    }
    await expect(
      checkRateLimit(store, "login", "user@example.test", policy.limit, policy.windowMs, now),
    ).resolves.toMatchObject({ allowed: false, remaining: 0 });
  });

  it("resets counters after the window and separates subjects", async () => {
    const store = new MemoryCounterStore();
    await checkRateLimit(store, "login", "first@example.test", 1, 100, 1_000);

    await expect(
      checkRateLimit(store, "login", "first@example.test", 1, 100, 1_101),
    ).resolves.toMatchObject({ allowed: true });
    await expect(
      checkRateLimit(store, "login", "second@example.test", 1, 100, 1_101),
    ).resolves.toMatchObject({ allowed: true });
  });

  it("applies a shared client-IP bucket when the proxy is trusted", async () => {
    const oldEnv = {
      NODE_ENV: process.env.NODE_ENV,
      APP_URL: process.env.APP_URL,
      AUTH_SECRET: process.env.AUTH_SECRET,
      DATABASE_URL: process.env.DATABASE_URL,
      TRUST_PROXY: process.env.TRUST_PROXY,
    };
    Object.assign(process.env, {
      NODE_ENV: "test",
      APP_URL: "https://store.example",
      AUTH_SECRET: "test-secret-with-more-than-32-characters",
      DATABASE_URL: "mysql://localhost:3306/test",
      TRUST_PROXY: "true",
    });
    const request = new Request("https://store.example/api/account/register", {
      method: "POST",
      headers: { "x-forwarded-for": "203.0.113.7" },
    });

    try {
      const results = await Promise.all(
        Array.from({ length: rateLimitPolicies.register.ipLimit + 1 }, (_, index) =>
          consumeRateLimit("register", `unique-user-${index}@example.test`, request),
        ),
      );
      expect(results.filter((result) => !result.allowed)).toHaveLength(1);
    } finally {
      for (const [key, value] of Object.entries(oldEnv)) {
        if (value === undefined) {
          delete process.env[key];
        } else {
          process.env[key] = value;
        }
      }
    }
  });
});
