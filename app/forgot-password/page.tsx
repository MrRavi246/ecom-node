import Link from "next/link";
import { connection } from "next/server";
import { AuthShell } from "../../components/auth/AuthShell";
import { AccountForm } from "../../components/auth/account-form";

export const instant = false;

export default async function ForgotPasswordPage() {
  await connection();
  return (
    <AuthShell variant="recovery">
      <div className="auth-form-header">
        <h1 className="auth-title">Reset Password</h1>
        <p className="auth-subtitle">
          Enter your registered email and we&apos;ll send a reset link.{" "}
          <Link href="/login">Back to Sign In</Link>
        </p>
      </div>
      <AccountForm mode="forgot-password" />
    </AuthShell>
  );
}
