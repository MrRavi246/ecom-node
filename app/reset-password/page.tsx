import Link from "next/link";
import { connection } from "next/server";
import { AuthShell } from "../../components/auth/AuthShell";
import { AccountForm } from "../../components/auth/account-form";

export const instant = false;

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  await connection();
  const params = await searchParams;

  return (
    <AuthShell variant="recovery">
      <div className="auth-form-header">
        <h1 className="auth-title">Choose a New Password</h1>
        <p className="auth-subtitle">
          Set a strong password for your Pure Era account.{" "}
          <Link href="/login">Back to Sign In</Link>
        </p>
      </div>
      <AccountForm mode="reset-password" token={params.token ?? ""} />
    </AuthShell>
  );
}
