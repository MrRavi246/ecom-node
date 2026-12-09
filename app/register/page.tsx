import Link from "next/link";
import { connection } from "next/server";
import { AuthShell } from "../../components/auth/AuthShell";
import { AccountForm } from "../../components/auth/account-form";
import { loadEnv } from "../../lib/env";
import { canRedirectLocally } from "../../lib/auth/redirects";

export const instant = false;

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const next = canRedirectLocally(params.next ?? "/profile", loadEnv().APP_URL);

  return (
    <AuthShell variant="register">
      <div className="auth-form-header">
        <h1 className="auth-title">Create Account</h1>
        <p className="auth-subtitle">
          Already have an account? <Link href="/login">Sign In</Link>
        </p>
      </div>
      <AccountForm mode="register" redirectTo={next} />
    </AuthShell>
  );
}
