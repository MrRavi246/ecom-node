import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/auth";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { passwordSchema } from "@/lib/auth/password-policy";
import { requireSameOrigin } from "@/lib/auth/origin";
import { readJsonBody } from "@/lib/http-json";
import { prisma } from "@/lib/prisma";
import { consumeRateLimit } from "@/lib/rate-limit";

const profileSchema = z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(7).max(20).regex(/^[0-9+().\-\s]+$/),
  currentPassword: z.string().max(72).default(""),
  newPassword: z.string().max(72).default(""),
  confirmPassword: z.string().max(72).default(""),
}).strict().superRefine((value, context) => {
  if (value.newPassword) {
    const parsedPassword = passwordSchema.safeParse(value.newPassword);
    if (!parsedPassword.success) {
      context.addIssue({
        code: "custom",
        path: ["newPassword"],
        message: "New password does not meet the password requirements",
      });
    }
    if (!value.currentPassword) {
      context.addIssue({
        code: "custom",
        path: ["currentPassword"],
        message: "Enter your current password to change it",
      });
    }
    if (value.newPassword !== value.confirmPassword) {
      context.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "New password and confirmation do not match",
      });
    }
  } else if (value.currentPassword || value.confirmPassword) {
    context.addIssue({
      code: "custom",
      path: ["newPassword"],
      message: "Enter a new password to use the password fields",
    });
  }
});

export async function POST(request: Request): Promise<Response> {
  const originError = requireSameOrigin(request);
  if (originError) return originError;

  const session = await auth();
  if (session?.user.accountType !== "customer" || !session.user.id) {
    return NextResponse.json({ error: "Sign in to update your profile" }, { status: 401 });
  }
  const userId = Number(session.user.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) {
    return NextResponse.json({ error: "Customer session is invalid" }, { status: 401 });
  }

  const body = await readJsonBody(request);
  if (!body.ok) return NextResponse.json({ error: "Invalid JSON request" }, { status: 400 });
  const parsed = profileSchema.safeParse(body.value);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Profile details are invalid" },
      { status: 400 },
    );
  }

  let newPasswordHash: string | undefined;
  if (parsed.data.newPassword) {
    const limit = await consumeRateLimit("passwordReset", `profile-password:${userId}`, request);
    if (!limit.allowed) {
      return NextResponse.json({ error: "Too many password change attempts" }, { status: 429 });
    }

    const currentUser = await prisma.users.findUnique({
      where: { id: userId },
      select: { password: true, auth_provider: true },
    });
    if (!currentUser) return NextResponse.json({ error: "Customer account not found" }, { status: 404 });
    if (currentUser.auth_provider === "google") {
      return NextResponse.json(
        { error: "Password changes are unavailable for this sign-in provider" },
        { status: 400 },
      );
    }
    if (!(await verifyPassword(parsed.data.currentPassword, currentUser.password))) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    }
    newPasswordHash = await hashPassword(parsed.data.newPassword);
  }

  try {
    await prisma.users.update({
      where: { id: userId },
      data: {
        first_name: parsed.data.firstName,
        last_name: parsed.data.lastName,
        phone: parsed.data.phone,
        ...(newPasswordHash ? { password: newPasswordHash } : {}),
      },
    });
  } catch {
    console.error("Customer profile could not be updated");
    return NextResponse.json({ error: "Profile could not be updated" }, { status: 500 });
  }

  return NextResponse.json(
    { message: newPasswordHash ? "Profile and password updated." : "Profile updated." },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
