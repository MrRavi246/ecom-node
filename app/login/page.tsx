import Link from "next/link";
import { connection } from "next/server";
import { AuthShell } from "../../components/auth/AuthShell";
import { LoginForm } from "../../components/auth/login-form";
import { loadEnv } from "../../lib/env";
import { canRedirectLocally } from "../../lib/auth/redirects";

export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ callbackUrl?: string; verified?: string; reset?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const env = loadEnv();
  const redirectTo = canRedirectLocally(params.callbackUrl ?? "/profile", env.APP_URL);

  return (
    <AuthShell variant="login">
      <div className="auth-form-header">
        <h1 className="auth-title">Sign In</h1>
        <p className="auth-subtitle">
          Don&apos;t have an account yet? <Link href="/register">Create Account</Link>
        </p>
      </div>

      {params.verified === "1" && (
        <div
          role="status"
          style={{
            backgroundColor: "#F0FDF4",
            color: "#166534",
            border: "1px solid #BBF7D0",
            padding: "12px 16px",
            borderRadius: "12px",
            fontSize: "13px",
            fontWeight: 600,
            marginBottom: "20px",
          }}
        >
          Your email is verified. Sign in to continue.
        </div>
      )}

      {params.reset === "success" && (
        <div
          role="status"
          style={{
            backgroundColor: "#F0FDF4",
            color: "#166534",
            border: "1px solid #BBF7D0",
            padding: "12px 16px",
            borderRadius: "12px",
            fontSize: "13px",
            fontWeight: 600,
            marginBottom: "20px",
          }}
        >
          Your password has been reset. You can now sign in.
        </div>
      )}

      <LoginForm
        redirectTo={redirectTo}
        googleEnabled={Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET)}
        appleEnabled={Boolean(env.APPLE_ID && env.APPLE_SECRET)}
      />
    </AuthShell>
  );
}
