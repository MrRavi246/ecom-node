"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";

interface LoginFormProps {
  redirectTo: string;
  googleEnabled: boolean;
  appleEnabled: boolean;
}

export function LoginForm({ redirectTo, googleEnabled, appleEnabled }: LoginFormProps) {
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const identifier = String(form.get("email") ?? "").trim();
    const password = String(form.get("password") ?? "");
    try {
      if (process.env.NODE_ENV === "development" && !identifier.includes("@")) {
        const adminResult = await signIn("admin-credentials", {
          username: identifier,
          password,
          redirectTo: "/admin",
          redirect: false,
        });
        if (adminResult?.ok && adminResult.url) {
          window.location.assign(adminResult.url);
          return;
        }
      }

      const result = await signIn("customer-credentials", {
        email: identifier,
        password,
        redirectTo,
        redirect: false,
      });
      if (!result?.ok || !result.url) {
        setError("Invalid email or password. Please try again.");
        return;
      }
      window.location.assign(result.url);
    } catch {
      setError("Sign-in could not be completed. Please try again.");
    } finally {
      setIsBusy(false);
    }
  }

  async function continueWithGoogle() {
    if (!googleEnabled) {
      setError("Google sign-in is not configured in this environment. Please sign in with email.");
      return;
    }
    setIsBusy(true);
    setError("");
    try {
      await signIn("google", { redirectTo });
    } catch {
      setError("Google sign-in could not be started.");
      setIsBusy(false);
    }
  }

  async function continueWithApple() {
    if (!appleEnabled) {
      setError("Apple sign-in is not configured in this environment. Please sign in with email.");
      return;
    }
    setIsBusy(true);
    setError("");
    try {
      await signIn("apple", { redirectTo });
    } catch {
      setError("Apple sign-in could not be started.");
      setIsBusy(false);
    }
  }

  return (
    <>
      <div className="auth-social-row">
        <button
          type="button"
          className="btn-social-auth btn-google"
          onClick={continueWithGoogle}
          disabled={isBusy}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.1c-.22-.66-.35-1.36-.35-2.1s.13-1.44.35-2.1V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <button
          type="button"
          className="btn-social-auth btn-apple"
          onClick={continueWithApple}
          disabled={isBusy}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M17.05 20.28c-.98.95-2.05.8-3.08.35-1.09-.46-2.09-.48-3.24 0-1.44.62-2.2.44-3.06-.35C2.79 15.25 3.51 7.59 9.05 7.31c1.35.07 2.29.74 3.08.8 1.18-.24 2.31-.93 3.57-.84 1.51.12 2.65.72 3.4 1.8-3.12 1.87-2.38 5.98.48 7.13-.57 1.5-1.31 2.99-2.54 4.09l.01-.01zM12.03 7.25c-.15-2.23 1.66-4.07 3.74-4.25.29 2.58-2.34 4.5-3.74 4.25z" />
          </svg>
          <span>Apple</span>
        </button>
      </div>

      <div className="auth-divider">
        <span>OR WITH EMAIL</span>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            backgroundColor: "#FEF2F2",
            color: "#991B1B",
            border: "1px solid #FECACA",
            padding: "12px 16px",
            borderRadius: "12px",
            fontSize: "13px",
            fontWeight: 600,
            marginBottom: "20px",
          }}
        >
          {error}
        </div>
      )}

      <form className="auth-form" onSubmit={submit}>
        <div className="form-group">
          <label htmlFor="loginEmail">Email or Mobile Number</label>
          <input
            id="loginEmail"
            name="email"
            type="text"
            inputMode="email"
            required
            autoComplete="email"
            placeholder="ananya.sharma@gmail.com or +91 98765 43210"
          />
        </div>

        <div className="form-group">
          <div className="label-row">
            <label htmlFor="loginPassword">Password</label>
            <Link href="/forgot-password" className="forgot-link">
              Forgot Password?
            </Link>
          </div>
          <div className="password-input-wrap">
            <input
              id="loginPassword"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              placeholder="••••••••"
            />
            <button
              type="button"
              className="btn-toggle-pw"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label="Toggle password visibility"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>
          </div>
        </div>

        <div className="form-row-remember">
          <label
            className="remember-check"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "13.5px",
              color: "#1A241E",
              cursor: "pointer",
            }}
          >
            <input
              type="checkbox"
              name="remember"
              defaultChecked
              style={{ width: "16px", height: "16px", accentColor: "#2563EB" }}
            />
            <span>Remember me for 30 days</span>
          </label>
        </div>

        <button className="btn-auth-submit" type="submit" disabled={isBusy}>
          {isBusy ? "Please wait…" : "Sign In to Account →"}
        </button>
      </form>
    </>
  );
}

export function AdminLoginForm() {
  const [error, setError] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const result = await signIn("admin-credentials", {
        username: String(form.get("username") ?? ""),
        password: String(form.get("password") ?? ""),
        redirectTo: "/admin",
        redirect: false,
      });
      if (!result?.ok || !result.url) {
        setError("Invalid admin credentials or role.");
        return;
      }
      window.location.assign(result.url);
    } catch {
      setError("Admin sign-in could not be completed.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <>
      {error && (
        <div className="alert alert-danger" role="alert">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>{error}</span>
        </div>
      )}
      <form className="admin-login-form" onSubmit={submit}>
        <div className="form-group">
          <label htmlFor="adminUsername">Admin Username</label>
          <input
            id="adminUsername"
            name="username"
            required
            autoComplete="username"
            placeholder="admin"
          />
        </div>
        <div className="form-group">
          <label htmlFor="adminPassword">Password</label>
          <div className="pw-wrap">
            <input
              id="adminPassword"
              name="password"
              type={showPassword ? "text" : "password"}
              required
              autoComplete="current-password"
              placeholder="••••••••"
            />
            <button
              type="button"
              className="btn-pw-toggle"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label="Toggle password visibility"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </button>
          </div>
        </div>
        <button type="submit" className="btn-admin-submit" disabled={isBusy}>
          {isBusy ? "Please wait…" : "Sign In to Dashboard →"}
        </button>
      </form>
    </>
  );
}
