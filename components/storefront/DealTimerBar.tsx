"use client";

import { useEffect, useState } from "react";

const INITIAL_SECONDS = 587 * 86400 + 6 * 3600 + 8 * 60 + 49;

export function DealTimerBar() {
  const [remaining, setRemaining] = useState(INITIAL_SECONDS);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setRemaining((prev) => (prev > 0 ? prev - 1 : INITIAL_SECONDS));
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const days = Math.floor(remaining / 86400);
  const hours = Math.floor((remaining % 86400) / 3600);
  const mins = Math.floor((remaining % 3600) / 60);
  const secs = remaining % 60;

  return (
    <div className="deal-timer-bar" aria-label="Limited time offer countdown">
      <div className="timer-unit">
        <strong>{String(days)}</strong>
        <span>DAYS</span>
      </div>
      <span className="colon">:</span>
      <div className="timer-unit">
        <strong>{String(hours).padStart(2, "0")}</strong>
        <span>HOURS</span>
      </div>
      <span className="colon">:</span>
      <div className="timer-unit">
        <strong>{String(mins).padStart(2, "0")}</strong>
        <span>MINS</span>
      </div>
      <span className="colon">:</span>
      <div className="timer-unit">
        <strong>{String(secs).padStart(2, "0")}</strong>
        <span>SECS</span>
      </div>
    </div>
  );
}
