import bcrypt from "bcryptjs";
import { describe, expect, it } from "vitest";
import { isBcryptHash, verifyPassword } from "./password";

describe("password verification", () => {
  it("verifies legacy PHP $2y$ bcrypt hashes", async () => {
    const bcryptHash = await bcrypt.hash("Correct Horse Battery!", 4);
    const phpHash = `$2y$${bcryptHash.slice(4)}`;

    expect(isBcryptHash(phpHash)).toBe(true);
    await expect(verifyPassword("Correct Horse Battery!", phpHash)).resolves.toBe(true);
    await expect(verifyPassword("incorrect", phpHash)).resolves.toBe(false);
  });

  it("rejects plaintext database values and overlong bcrypt inputs", async () => {
    await expect(verifyPassword("password", "password")).resolves.toBe(false);
    const bcryptHash = await bcrypt.hash("password", 4);
    await expect(verifyPassword(`${"x".repeat(73)}`, bcryptHash)).resolves.toBe(false);
  });
});
