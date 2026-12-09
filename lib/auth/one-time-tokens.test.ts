import { describe, expect, it } from "vitest";
import {
  claimResetToken,
  hashResetToken,
  isOtpExpired,
  type ResetTokenRecord,
  type ResetTokenClaimStore,
} from "./one-time-tokens";

describe("one-time tokens", () => {
  it("treats an OTP at its expiry boundary as expired", () => {
    const now = new Date("2026-03-01T12:00:00.000Z");
    expect(isOtpExpired(new Date(now.getTime() - 1), now)).toBe(true);
    expect(isOtpExpired(now, now)).toBe(true);
    expect(isOtpExpired(new Date(now.getTime() + 1), now)).toBe(false);
  });

  it("allows a reset token to be claimed only once", async () => {
    const rawToken = "a".repeat(64);
    const now = new Date("2026-03-01T12:00:00.000Z");
    const record: ResetTokenRecord = {
      id: 1,
      user_id: 7,
      expires_at: new Date(now.getTime() + 60_000),
      used: false,
    };
    const records = new Map<string, ResetTokenRecord>([[hashResetToken(rawToken), record]]);
    const store: ResetTokenClaimStore = {
      async findByHash(tokenHash) {
        return records.get(tokenHash) ?? null;
      },
      async markUsedIfActive(id, currentTime) {
        const found = [...records.values()].find((candidate) => candidate.id === id);
        if (!found || found.used || found.expires_at <= currentTime) {
          return false;
        }
        found.used = true;
        return true;
      },
    };

    await expect(claimResetToken(store, rawToken, now)).resolves.toEqual(record);
    await expect(claimResetToken(store, rawToken, now)).resolves.toBeNull();
  });

  it("rejects expired and malformed reset tokens", async () => {
    const now = new Date("2026-03-01T12:00:00.000Z");
    const store: ResetTokenClaimStore = {
      async findByHash() {
        return {
          id: 1,
          user_id: 7,
          expires_at: new Date(now.getTime()),
          used: false,
        };
      },
      async markUsedIfActive() {
        return true;
      },
    };

    await expect(claimResetToken(store, "not-a-token", now)).resolves.toBeNull();
    await expect(claimResetToken(store, "b".repeat(64), now)).resolves.toBeNull();
  });
});
