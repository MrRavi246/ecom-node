"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type LoyaltyStatusResponse = {
  loggedIn: boolean;
  enabled?: boolean;
  tierName?: string;
  pointsBalance?: number;
  qualifyingSpend?: number;
  progressPercent?: number;
  progressMessage?: string;
  nextTierName?: string | null;
};

export function LoyaltyStatus() {
  const [status, setStatus] = useState<LoyaltyStatusResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/storefront/loyalty", {
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load loyalty status");
        return (await response.json()) as LoyaltyStatusResponse;
      })
      .then(setStatus)
      .catch((error: unknown) => {
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          console.error("Could not load loyalty status");
          setStatus({ loggedIn: false });
        }
      });
    return () => controller.abort();
  }, []);

  if (!status) {
    return <p className="pe-status-message" role="status">Loading your rewards…</p>;
  }
  if (!status.loggedIn) {
    return (
      <div className="pe-hero-ctas">
        <Link href="/register?redirect=loyalty" className="pe-btn-main">
          Join Loyalty Program
        </Link>
        <Link href="/login?redirect=loyalty" className="pe-btn-outline">
          Sign In
        </Link>
      </div>
    );
  }
  if (!status.enabled) {
    return <p className="pe-status-message">Pure Era Circle is temporarily unavailable.</p>;
  }

  return (
    <div className="pe-user-snapshot" aria-live="polite">
      <div className="pe-snapshot-header">
        <div className="pe-snapshot-tier">
          <span aria-hidden="true">✦</span>
          <span>{status.tierName}</span>
        </div>
        <span className="pe-snapshot-points">
          {(status.pointsBalance ?? 0).toLocaleString("en-IN")} Points
        </span>
      </div>
      <div className="pe-progress-bar-wrap">
        <div className="pe-progress-info">
          <span>{status.progressMessage}</span>
          <span>{status.progressPercent ?? 0}%</span>
        </div>
        <div className="pe-progress-track">
          <div
            className="pe-progress-fill"
            style={{ width: `${status.progressPercent ?? 0}%` }}
          />
        </div>
      </div>
      <Link href="/profile#tab-loyalty" className="pe-status-link">
        View My Rewards
      </Link>
    </div>
  );
}
