"use client";

import { useState, type FormEvent } from "react";

type AccountFormMode = "register" | "verify-otp" | "forgot-password" | "reset-password";

interface AccountFormProps {
  mode: AccountFormMode;
  email?: string;
  token?: string;
  redirectTo?: string;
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
}: AccountFormProps) {
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setMessage("");
    const formData = new FormData(event.currentTarget);
    const body = Object.fromEntries(formData.entries());

    if (mode === "reset-password" && body.password !== body.confirmPassword) {
      setIsError(true);
      setMessage("Passwords do not match.");
      setIsBusy(false);
      return;
    }

    if (mode === "register" || mode === "verify-otp") {
      body.redirectTo = redirectTo;
    }

    if (mode === "reset-password") {
      delete body.confirmPassword;
    }

    try {
      const response = await fetch(endpointByMode[mode], {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify(body),
      });
      const result = (await response.json()) as ApiResponse;
      if (!response.ok) {
        setIsError(true);
        setMessage(result.error ?? "The request could not be completed.");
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

  return (
    <form className="auth-form" onSubmit={submit}>
      {mode === "register" && (
        <>
          <div className="form-row-2">
            <div className="form-group">
              <label htmlFor="regFirstName">First name</label>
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
              <label htmlFor="regLastName">Last name</label>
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
            <label htmlFor="regPhone">Mobile Number</label>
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

      {mode !== "reset-password" && (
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
        <div className="form-group">
          <label htmlFor="regPassword">Password</label>
          <input
            id="regPassword"
            name="password"
            type="password"
            required
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            placeholder="Min 8 chars (A-z, 0-9, symbol)"
          />
        </div>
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
        {isBusy ? "Please wait..." : "Continue →"}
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
  );
}
