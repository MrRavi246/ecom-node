import { createHash, randomBytes, randomInt } from "node:crypto";

export function createOtpCode(): string {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function isOtpExpired(expiresAt: Date, now = new Date()): boolean {
  return !Number.isFinite(expiresAt.getTime()) || expiresAt.getTime() <= now.getTime();
}

export function createResetToken(): { rawToken: string; tokenHash: string } {
  const rawToken = randomBytes(32).toString("hex");
  return { rawToken, tokenHash: hashResetToken(rawToken) };
}

export function hashResetToken(rawToken: string): string {
  return createHash("sha256").update(rawToken).digest("hex");
}

export interface ResetTokenRecord {
  id: number;
  user_id: number;
  expires_at: Date;
  used: boolean | null;
}

export interface ResetTokenClaimStore {
  findByHash(tokenHash: string): Promise<ResetTokenRecord | null>;
  markUsedIfActive(id: number, now: Date): Promise<boolean>;
}

export async function claimResetToken(
  store: ResetTokenClaimStore,
  rawToken: string,
  now = new Date(),
): Promise<ResetTokenRecord | null> {
  if (!/^[a-f\d]{64}$/i.test(rawToken)) {
    return null;
  }

  const record = await store.findByHash(hashResetToken(rawToken));
  if (!record || record.used === true || isOtpExpired(record.expires_at, now)) {
    return null;
  }

  return (await store.markUsedIfActive(record.id, now)) ? record : null;
}
