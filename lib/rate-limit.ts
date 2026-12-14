import { createHash } from "node:crypto";
import { createClient } from "redis";
import { loadEnv } from "./env";

export const rateLimitPolicies = {
  login: { limit: 5, ipLimit: 30, windowMs: 15 * 60_000 },
  register: { limit: 5, ipLimit: 20, windowMs: 60 * 60_000 },
  otp: { limit: 5, ipLimit: 20, windowMs: 10 * 60_000 },
  passwordReset: { limit: 3, ipLimit: 20, windowMs: 60 * 60_000 },
  checkout: { limit: 10, ipLimit: 60, windowMs: 60_000 },
} as const;

export interface CounterStore {
  increment(key: string, windowMs: number, now: number): Promise<{ count: number; resetAt: number }>;
}

export class MemoryCounterStore implements CounterStore {
  private readonly counters = new Map<string, { count: number; resetAt: number }>();

  async increment(
    key: string,
    windowMs: number,
    now: number,
  ): Promise<{ count: number; resetAt: number }> {
    for (const [storedKey, counter] of this.counters) {
      if (counter.resetAt <= now) {
        this.counters.delete(storedKey);
      }
    }

    const current = this.counters.get(key);
    if (!current || current.resetAt <= now) {
      const next = { count: 1, resetAt: now + windowMs };
      this.counters.set(key, next);
      return { ...next };
    }

    current.count += 1;
    return { ...current };
  }
}

const redisIncrementScript = `
local count = redis.call("INCR", KEYS[1])
if count == 1 then
  redis.call("PEXPIRE", KEYS[1], ARGV[1])
end
return { count, redis.call("PTTL", KEYS[1]) }
`;

class RedisCounterStore implements CounterStore {
  private readonly client;
  private connectPromise: Promise<unknown> | undefined;
  private failed = false;

  constructor(url: string) {
    this.client = createClient({
      url,
      socket: {
        connectTimeout: 2000,
        reconnectStrategy: false,
      },
    });
    this.client.on("error", () => {
      this.failed = true;
      this.connectPromise = undefined;
      console.error("Redis rate-limit connection error; falling back to in-memory store");
    });
  }

  async increment(
    key: string,
    windowMs: number,
    now: number,
  ): Promise<{ count: number; resetAt: number }> {
    if (this.failed) {
      return developmentStore.increment(key, windowMs, now);
    }

    try {
      this.connectPromise ??= this.client.connect().then(() => undefined);
      await Promise.race([
        this.connectPromise,
        new Promise((_, reject) => setTimeout(() => reject(new Error("Redis connect timeout")), 2500)),
      ]);

      const result = await Promise.race([
        this.client.eval(redisIncrementScript, {
          keys: [key],
          arguments: [String(windowMs)],
        }),
        new Promise((_, reject) => setTimeout(() => reject(new Error("Redis eval timeout")), 2500)),
      ]);
      if (!Array.isArray(result) || result.length !== 2) {
        throw new Error("Redis returned an invalid rate-limit counter");
      }
      const [count, ttl] = result;
      if (typeof count !== "number" || typeof ttl !== "number") {
        throw new Error("Redis returned an invalid rate-limit counter");
      }

      return { count, resetAt: now + ttl };
    } catch {
      this.failed = true;
      this.connectPromise = undefined;
      return developmentStore.increment(key, windowMs, now);
    }
  }
}

const developmentStore = new MemoryCounterStore();
let productionStore: RedisCounterStore | undefined;
let warnedMissingRedis = false;

function getStore(): CounterStore {
  const env = loadEnv();
  if (env.NODE_ENV !== "production") {
    return developmentStore;
  }
  if (!env.REDIS_URL) {
    if (!warnedMissingRedis) {
      warnedMissingRedis = true;
      console.warn("REDIS_URL is not set; falling back to in-memory rate limiting.");
    }
    return developmentStore;
  }
  productionStore ??= new RedisCounterStore(env.REDIS_URL);
  return productionStore;
}

export async function checkRateLimit(
  store: CounterStore,
  scope: string,
  subject: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const subjectHash = createHash("sha256").update(subject.trim().toLowerCase()).digest("hex");
  const counter = await store.increment(`pureera:rate:${scope}:${subjectHash}`, windowMs, now);
  return {
    allowed: counter.count <= limit,
    remaining: Math.max(0, limit - counter.count),
    resetAt: counter.resetAt,
  };
}

export async function consumeRateLimit(
  scope: keyof typeof rateLimitPolicies,
  subject: string,
  request?: Request,
): Promise<{ allowed: boolean; remaining: number; resetAt: number }> {
  const policy = rateLimitPolicies[scope];
  const store = getStore();
  const checks = [
    checkRateLimit(store, `${scope}:subject`, subject, policy.limit, policy.windowMs),
  ];

  if (request && loadEnv().TRUST_PROXY === "true") {
    const forwardedAddress =
      request.headers.get("cf-connecting-ip") ??
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (forwardedAddress && forwardedAddress.length <= 128) {
      checks.push(
        checkRateLimit(store, `${scope}:ip`, forwardedAddress, policy.ipLimit, policy.windowMs),
      );
    }
  }

  const results = await Promise.all(checks);
  return {
    allowed: results.every((result) => result.allowed),
    remaining: Math.min(...results.map((result) => result.remaining)),
    resetAt: Math.max(...results.map((result) => result.resetAt)),
  };
}
