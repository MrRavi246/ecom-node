import bcrypt from "bcryptjs";

const bcryptHashPattern = /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/;

export function isBcryptHash(value: string): boolean {
  return bcryptHashPattern.test(value);
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  if (!isBcryptHash(storedHash) || Buffer.byteLength(password, "utf8") > 72) {
    return false;
  }

  const compatibleHash = storedHash.startsWith("$2y$")
    ? `$2b$${storedHash.slice(4)}`
    : storedHash;
  return bcrypt.compare(password, compatibleHash);
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}
