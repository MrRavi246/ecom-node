import Link from "next/link";
import { connection } from "next/server";
import { AuthShell } from "../../components/auth/AuthShell";
import { AccountForm } from "../../components/auth/account-form";
import { loadEnv } from "../../lib/env";
import { canRedirectLocally } from "../../lib/auth/redirects";

export const instant = false;

export default async function VerifyOtpPage({
  searchParams,
}: {
  searchParams: Promise<{ email?: string; next?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const email = params.email ?? "";
  const next = canRedirectLocally(params.next ?? "/profile", loadEnv().APP_URL);

  return (
    <AuthShell variant="recovery">
      <div className="auth-form-header">
        <h1 className="auth-title">Verify Your Email</h1>
        <p className="auth-subtitle">
          Enter the six-digit code sent to your email address.{" "}
          <Link href="/login">Back to Sign In</Link>
        </p>
      </div>
      <AccountForm mode="verify-otp" email={email} redirectTo={next} />
    </AuthShell>
  );
}
