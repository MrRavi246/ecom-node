import bcrypt from "bcryptjs";
import { prisma } from "../prisma";
import { sendAuthEmail } from "../email";
import { hashPassword, verifyPassword } from "./password";
import { loadEnv } from "../env";
import {
  claimResetToken,
  createOtpCode,
  createResetToken,
  isOtpExpired,
} from "./one-time-tokens";

const otpLifetimeMs = 10 * 60_000;
const resetLifetimeMs = 60 * 60_000;

export async function registerCustomer(input: {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
}): Promise<boolean> {
  const existing = await prisma.users.findUnique({
    where: { email: input.email },
    select: { id: true },
  });
  if (existing) {
    return false;
  }

  const now = new Date();
  const otp = createOtpCode();
  const otpHash = await bcrypt.hash(otp, 10);
  const passwordHash = await hashPassword(input.password);
  const expiresAt = new Date(now.getTime() + otpLifetimeMs);

  const user = await prisma.$transaction(async (transaction) => {
    const created = await transaction.users.create({
      data: {
        first_name: input.firstName,
        last_name: input.lastName,
        email: input.email,
        phone: input.phone,
        password: passwordHash,
        email_verified: false,
        auth_provider: "local",
      },
      select: { id: true, first_name: true, last_name: true, email: true },
    });

    await transaction.email_verifications.deleteMany({
      where: { user_id: created.id },
    });
    await transaction.email_verifications.create({
      data: {
        user_id: created.id,
        email: created.email,
        otp_hash: otpHash,
        expires_at: expiresAt,
        attempts: 0,
        last_sent_at: now,
      },
    });

    return created;
  });

  try {
    await sendAuthEmail({
      to: user.email,
      subject: "Verify your PureEra account",
      text: `Hello ${user.first_name},\n\nYour verification code is ${otp}. It expires in 10 minutes.`,
    });
  } catch (error) {
    await prisma.users.delete({ where: { id: user.id } }).catch(() => undefined);
    throw error;
  }
  return true;
}

export async function resendCustomerOtp(email: string): Promise<void> {
  const user = await prisma.users.findUnique({
    where: { email },
    select: {
      id: true,
      first_name: true,
      email: true,
      email_verified: true,
    },
  });
  if (!user || user.email_verified === true) {
    return;
  }

  const now = new Date();
  const otp = createOtpCode();
  const otpHash = await bcrypt.hash(otp, 10);
  const expiresAt = new Date(now.getTime() + otpLifetimeMs);

  await prisma.$transaction(async (transaction) => {
    await transaction.email_verifications.deleteMany({
      where: { user_id: user.id },
    });
    await transaction.email_verifications.create({
      data: {
        user_id: user.id,
        email: user.email,
        otp_hash: otpHash,
        expires_at: expiresAt,
        attempts: 0,
        last_sent_at: now,
      },
    });
  });

  await sendAuthEmail({
    to: user.email,
    subject: "Your PureEra verification code",
    text: `Hello ${user.first_name},\n\nYour verification code is ${otp}. It expires in 10 minutes.`,
  });
}

export async function verifyCustomerOtp(email: string, otp: string): Promise<boolean> {
  const user = await prisma.users.findUnique({
    where: { email },
    select: { id: true, email_verified: true },
  });
  if (!user || user.email_verified === true) {
    return false;
  }

  const verification = await prisma.email_verifications.findFirst({
    where: { user_id: user.id, email },
    orderBy: { created_at: "desc" },
    select: { id: true, otp_hash: true, expires_at: true, attempts: true },
  });
  if (
    !verification ||
    isOtpExpired(verification.expires_at) ||
    (verification.attempts ?? 0) >= 5
  ) {
    return false;
  }

  if (!(await verifyPassword(otp, verification.otp_hash))) {
    await prisma.email_verifications.updateMany({
      where: {
        id: verification.id,
        expires_at: { gt: new Date() },
        attempts: { lt: 5 },
      },
      data: { attempts: { increment: 1 } },
    });
    return false;
  }

  const now = new Date();
  return prisma.$transaction(async (transaction) => {
    const claimed = await transaction.email_verifications.deleteMany({
      where: {
        id: verification.id,
        expires_at: { gt: now },
        attempts: { lt: 5 },
      },
    });
    if (claimed.count !== 1) {
      return false;
    }

    const updated = await transaction.users.updateMany({
      where: { id: user.id, email_verified: false },
      data: { email_verified: true, updated_at: now },
    });
    return updated.count === 1;
  });
}

export async function requestPasswordReset(email: string): Promise<void> {
  const user = await prisma.users.findUnique({
    where: { email },
    select: { id: true, email: true, first_name: true },
  });
  if (!user) {
    return;
  }

  const { rawToken, tokenHash } = createResetToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + resetLifetimeMs);

  await prisma.$transaction(async (transaction) => {
    await transaction.password_resets.deleteMany({
      where: { user_id: user.id },
    });
    await transaction.password_resets.create({
      data: {
        user_id: user.id,
        email: user.email,
        token: tokenHash,
        expires_at: expiresAt,
        used: false,
      },
    });
  });

  const resetUrl = new URL("/reset-password", loadEnv().APP_URL);
  resetUrl.searchParams.set("token", rawToken);
  await sendAuthEmail({
    to: user.email,
    subject: "Reset your PureEra password",
    text: `Hello ${user.first_name},\n\nUse this link within 60 minutes to reset your password:\n${resetUrl.toString()}`,
  });
}

export async function resetCustomerPassword(
  rawToken: string,
  newPassword: string,
): Promise<boolean> {
  const now = new Date();

  return prisma.$transaction(async (transaction) => {
    const record = await claimResetToken(
      {
        findByHash: async (tokenHash) =>
          transaction.password_resets.findFirst({
            where: { token: tokenHash },
            select: { id: true, user_id: true, expires_at: true, used: true },
          }),
        markUsedIfActive: async (id, currentTime) => {
          const result = await transaction.password_resets.updateMany({
            where: {
              id,
              expires_at: { gt: currentTime },
              OR: [{ used: false }, { used: null }],
            },
            data: { used: true },
          });
          return result.count === 1;
        },
      },
      rawToken,
      now,
    );
    if (!record) {
      return false;
    }

    const passwordHash = await hashPassword(newPassword);
    const changed = await transaction.users.updateMany({
      where: { id: record.user_id },
      data: { password: passwordHash, updated_at: now },
    });
    if (changed.count !== 1) {
      throw new Error("Reset-token user record was not found");
    }

    await transaction.password_resets.deleteMany({
      where: { user_id: record.user_id, id: { not: record.id } },
    });
    return true;
  });
}
