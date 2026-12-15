"use client";

import Link from "next/link";
import { signIn } from "next-auth/react";
import { useState, type FormEvent } from "react";

type AccountFormMode = "register" | "verify-otp" | "forgot-password" | "reset-password";

interface AccountFormProps {
  mode: AccountFormMode;
  email?: string;
  token?: string;
  redirectTo?: string;
  googleEnabled?: boolean;
  appleEnabled?: boolean;
}

interface ApiResponse {
  message?: string;
  error?: string;
  redirectTo?: string;
}

const endpointByMode: Record<AccountFormMode, string> = {
  register: "/api/account/register",
  "verify-otp": "/api/account/verify-otp",
  "forgot-password": "/api/account/forgot-password",
  "reset-password": "/api/account/reset-password",
};

export function AccountForm({
  mode,
  email = "",
  token = "",
  redirectTo = "/profile",
  googleEnabled = false,
  appleEnabled = false,
}: AccountFormProps) {
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [passwordValue, setPasswordValue] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setMessage("");
    const formData = new FormData(event.currentTarget);
    const body = Object.fromEntries(formData.entries());

    if ((mode === "reset-password" || mode === "register") && body.password !== body.confirmPassword) {
      setIsError(true);
      setMessage("Passwords do not match.");
      setIsBusy(false);
      return;
    }

    if (mode === "register" || mode === "verify-otp") {
      body.redirectTo = redirectTo;
    }

    if (mode === "reset-password" || mode === "register") {
      delete body.confirmPassword;
    }

    try {
      const response = await fetch(endpointByMode[mode], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(body),
      });
      const rawText = await response.text();
      let result: ApiResponse = {};
      try {
        result = rawText ? (JSON.parse(rawText) as ApiResponse) : {};
      } catch {
        setIsError(true);
        setMessage(`Server error (${response.status}). Please try again.`);
        return;
      }
      if (!response.ok) {
        setIsError(true);
        setMessage(result.error ?? `Request failed (${response.status}).`);
        return;
      }

      setIsError(false);
      setMessage(result.message ?? "Request completed.");
      if (result.redirectTo) {
        window.location.assign(result.redirectTo);
      }
    } catch {
      setIsError(true);
      setMessage("Unable to reach the server. Please try again.");
    } finally {
      setIsBusy(false);
    }
  }

  async function resendCode() {
    setIsBusy(true);
    setMessage("");
    setIsError(false);
    try {
      const response = await fetch("/api/account/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email }),
      });
      const result = (await response.json()) as ApiResponse;
      setIsError(!response.ok);
      setMessage(result.message ?? result.error ?? "Request completed.");
    } catch {
      setIsError(true);
      setMessage("Unable to reach the server. Please try again.");
    } finally {
      setIsBusy(false);
    }
  }

  async function continueWithGoogle() {
    if (!googleEnabled) {
      setIsError(true);
      setMessage("Google sign-up is not configured in this environment. Please register with email.");
      return;
    }
    setIsBusy(true);
    setMessage("");
    setIsError(false);
    try {
      await signIn("google", { redirectTo });
    } catch {
      setIsError(true);
      setMessage("Google sign-up could not be started.");
      setIsBusy(false);
    }
  }

  async function continueWithApple() {
    if (!appleEnabled) {
      setIsError(true);
      setMessage("Apple sign-up is not configured in this environment. Please register with email.");
      return;
    }
    setIsBusy(true);
    setMessage("");
    setIsError(false);
    try {
      await signIn("apple", { redirectTo });
    } catch {
      setIsError(true);
      setMessage("Apple sign-up could not be started.");
      setIsBusy(false);
    }
  }

  const strengthScore =
    (passwordValue.length >= 8 ? 1 : 0) +
    (/[A-Z]/.test(passwordValue) && /[a-z]/.test(passwordValue) ? 1 : 0) +
    (/[0-9]/.test(passwordValue) ? 1 : 0) +
    (/[^A-Za-z0-9]/.test(passwordValue) ? 1 : 0);
  const strengthLabel =
    passwordValue.length === 0
      ? "Enter a strong password"
      : strengthScore <= 1
        ? "Weak password"
        : strengthScore <= 3
          ? "Good password"
          : "Strong password";
  const strengthColor =
    strengthScore <= 1 ? "#EF4444" : strengthScore <= 3 ? "#F59E0B" : "#10B981";

  return (
    <>
      {mode === "register" && (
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
              <span>Sign up with Google</span>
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
            <span>OR REGULAR SIGN UP</span>
          </div>
        </>
      )}

      <form className="auth-form" onSubmit={submit}>
      {mode === "register" && (
        <>
          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="regFirstName">First Name *</label>
              <input
                id="regFirstName"
                name="firstName"
                required
                maxLength={100}
                autoComplete="given-name"
                placeholder="Ananya"
              />
            </div>
            <div className="form-group">
              <label htmlFor="regLastName">Last Name *</label>
              <input
                id="regLastName"
                name="lastName"
                required
                maxLength={100}
                autoComplete="family-name"
                placeholder="Sharma"
              />
            </div>
          </div>
          <div className="form-group">
            <label htmlFor="authEmail">Email Address *</label>
            <input
              id="authEmail"
              name="email"
              type="email"
              required
              maxLength={150}
              autoComplete="email"
              defaultValue={email}
              placeholder="ananya@gmail.com"
            />
          </div>
          <div className="form-group">
            <label htmlFor="regPhone">Mobile Number (for Order Updates) *</label>
            <input
              id="regPhone"
              name="phone"
              required
              maxLength={20}
              autoComplete="tel"
              placeholder="+91 98765 43210"
            />
          </div>
        </>
      )}

      {mode !== "reset-password" && mode !== "register" && (
        <div className="form-group">
          <label htmlFor="authEmail">Email Address</label>
          <input
            id="authEmail"
            name="email"
            type="email"
            required
            maxLength={150}
            autoComplete="email"
            defaultValue={email}
            readOnly={mode === "verify-otp"}
            placeholder="you@example.com"
          />
        </div>
      )}

      {mode === "verify-otp" && (
        <div className="form-group">
          <label htmlFor="authOtp">6-Digit Verification Code</label>
          <input
            id="authOtp"
            name="otp"
            required
            inputMode="numeric"
            pattern="[0-9]{6}"
            autoComplete="one-time-code"
            placeholder="123456"
          />
        </div>
      )}

      {mode === "reset-password" && (
        <>
          <input type="hidden" name="token" value={token} />
          <div className="form-group">
            <label htmlFor="newPassword">New password</label>
            <input
              id="newPassword"
              name="password"
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              placeholder="••••••••"
            />
          </div>
          <div className="form-group">
            <label htmlFor="confirmPassword">Confirm password</label>
            <input
              id="confirmPassword"
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              maxLength={72}
              autoComplete="new-password"
              placeholder="••••••••"
            />
          </div>
          <p style={{ fontSize: "12.5px", color: "#64748B", margin: "0 0 12px 0" }}>
            Use at least 8 characters, including uppercase, lowercase, a number, and a symbol.
          </p>
        </>
      )}

      {mode === "register" && (
        <>
          <div className="form-group">
            <label htmlFor="regPassword">Password *</label>
            <div className="password-input-wrap">
              <input
                id="regPassword"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                placeholder="••••••••"
                value={passwordValue}
                onChange={(e) => setPasswordValue(e.target.value)}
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
            <div className="pw-strength-bar">
              <div
                className="pw-fill"
                style={{
                  width: `${(strengthScore / 4) * 100}%`,
                  backgroundColor: strengthColor,
                }}
              />
            </div>
            <span className="pw-strength-text">{strengthLabel}</span>
          </div>

          <div className="form-group">
            <label htmlFor="regConfirmPassword">Confirm Password *</label>
            <div className="password-input-wrap">
              <input
                id="regConfirmPassword"
                name="confirmPassword"
                type={showConfirmPassword ? "text" : "password"}
                required
                minLength={8}
                maxLength={72}
                autoComplete="new-password"
                placeholder="••••••••"
              />
              <button
                type="button"
                className="btn-toggle-pw"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label="Toggle confirm password visibility"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                  <circle cx="12" cy="12" r="3" />
                </svg>
              </button>
            </div>
          </div>

          <div className="auth-terms-group">
            <label
              className="remember-check"
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "8px",
                fontSize: "12.5px",
                color: "#4A5568",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                required
                defaultChecked
                style={{ width: "15px", height: "15px", marginTop: "2px", accentColor: "#2563EB" }}
              />
              <span>
                I agree to the <Link href="/terms-conditions">Terms of Service</Link> and{" "}
                <Link href="/privacy-policy">Privacy Policy</Link>
              </span>
            </label>
            <label
              className="remember-check"
              style={{
                display: "flex",
                alignItems: "flex-start",
                gap: "8px",
                fontSize: "12.5px",
                color: "#4A5568",
                cursor: "pointer",
              }}
            >
              <input
                type="checkbox"
                defaultChecked
                style={{ width: "15px", height: "15px", marginTop: "2px", accentColor: "#2563EB" }}
              />
              <span>Subscribe to VIP discounts, chef recipes &amp; launch alerts</span>
            </label>
          </div>
        </>
      )}

      {message && (
        <div
          role={isError ? "alert" : "status"}
          aria-live="polite"
          style={{
            backgroundColor: isError ? "#FEF2F2" : "#F0FDF4",
            color: isError ? "#991B1B" : "#166534",
            border: `1px solid ${isError ? "#FECACA" : "#BBF7D0"}`,
            padding: "12px 16px",
            borderRadius: "12px",
            fontSize: "13px",
            fontWeight: 600,
            marginBottom: "16px",
          }}
        >
          {message}
        </div>
      )}

      <button className="btn-auth-submit" type="submit" disabled={isBusy}>
        {isBusy
          ? "Please wait..."
          : mode === "register"
            ? "Create Account & Get ₹100 Voucher"
            : "Continue →"}
      </button>

      {mode === "verify-otp" && (
        <button
          type="button"
          onClick={resendCode}
          disabled={isBusy}
          className="btn-social-auth"
          style={{ marginTop: "10px", width: "100%", justifyContent: "center" }}
        >
          Resend verification code
        </button>
      )}
    </form>
    </>
  );
}
