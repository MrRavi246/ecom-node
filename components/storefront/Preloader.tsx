"use client";

import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const RADIUS = 82;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function Preloader() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(true);
  const [fading, setFading] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let cancelled = false;
    let fadeTimer: number | undefined;
    let hideTimer: number | undefined;
    let fallbackTimer: number | undefined;

    setVisible(true);
    setFading(false);
    setProgress(12);

    const finishLoading = () => {
      if (cancelled) return;
      setProgress(100);
      fadeTimer = window.setTimeout(() => {
        if (!cancelled) setFading(true);
      }, 180);
      hideTimer = window.setTimeout(() => {
        if (!cancelled) setVisible(false);
      }, 460);
    };

    const images = Array.from(document.querySelectorAll("img")).filter(
      (img) => !img.closest(".storefront-preloader"),
    );

    const total = images.length;
    if (total === 0 && document.readyState === "complete") {
      finishLoading();
      return () => {
        cancelled = true;
        window.clearTimeout(fadeTimer);
        window.clearTimeout(hideTimer);
      };
    }

    let loaded = 0;
    const updateProgress = () => {
      if (cancelled) return;
      if (total === 0) {
        const pct = document.readyState === "complete" ? 100 : 65;
        setProgress((prev) => Math.max(prev, pct));
        if (document.readyState === "complete") finishLoading();
        return;
      }
      const ratio = loaded / total;
      const pct = Math.min(100, Math.max(15, Math.round(15 + ratio * 85)));
      setProgress((prev) => Math.max(prev, pct));
      if (loaded >= total && document.readyState === "complete") {
        finishLoading();
      }
    };

    const onAssetDone = () => {
      loaded += 1;
      updateProgress();
    };

    const pendingImages: HTMLImageElement[] = [];
    for (const img of images) {
      if (img.complete) {
        loaded += 1;
      } else {
        pendingImages.push(img);
        img.addEventListener("load", onAssetDone, { once: true });
        img.addEventListener("error", onAssetDone, { once: true });
      }
    }

    updateProgress();

    const onWindowLoad = () => {
      if (loaded >= total) {
        finishLoading();
      } else {
        updateProgress();
      }
    };

    if (document.readyState !== "complete") {
      window.addEventListener("load", onWindowLoad, { once: true });
    }

    fallbackTimer = window.setTimeout(finishLoading, 2400);

    return () => {
      cancelled = true;
      window.removeEventListener("load", onWindowLoad);
      for (const img of pendingImages) {
        img.removeEventListener("load", onAssetDone);
        img.removeEventListener("error", onAssetDone);
      }
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
      window.clearTimeout(fallbackTimer);
    };
  }, [pathname]);

  if (!visible) return null;

  const dashOffset = CIRCUMFERENCE * (1 - progress / 100);

  return (
    <div
      className={`storefront-preloader${fading ? " is-fading" : ""}`}
      id="pureera-page-preloader"
      aria-label="Loading Pure Era"
      aria-valuenow={progress}
      aria-valuemin={0}
      aria-valuemax={100}
      role="progressbar"
    >
      <div className="preloader-circle-wrapper">
        <svg className="preloader-ring" viewBox="0 0 180 180" aria-hidden="true">
          <defs>
            <linearGradient id="pureeraProgressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#00703c" />
              <stop offset="100%" stopColor="#2ea043" />
            </linearGradient>
          </defs>
          <circle
            className="preloader-ring-track"
            cx="90"
            cy="90"
            r={RADIUS}
            fill="none"
            strokeWidth="5.5"
          />
          <circle
            className="preloader-ring-progress"
            cx="90"
            cy="90"
            r={RADIUS}
            fill="none"
            stroke="url(#pureeraProgressGrad)"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div className="preloader-center-content">
          <Image
            src="/assets/images/logo/Pure%20Era.webp"
            alt="Pure Era"
            width={118}
            height={36}
            priority
          />
          <span className="preloader-percent">{progress}%</span>
        </div>
      </div>
    </div>
  );
}
