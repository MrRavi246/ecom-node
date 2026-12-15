"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const RADIUS = 82;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

let initialPreloadDone = false;

export function Preloader() {
  const [visible, setVisible] = useState(() => !initialPreloadDone);
  const [fading, setFading] = useState(false);
  const [progress, setProgress] = useState(() => (initialPreloadDone ? 100 : 15));
  const targetRef = useRef(initialPreloadDone ? 100 : 25);

  useEffect(() => {
    if (initialPreloadDone) return;

    let cancelled = false;
    let fadeTimer: number | undefined;
    let hideTimer: number | undefined;

    const finishLoading = () => {
      if (cancelled) return;
      targetRef.current = 100;
      setProgress(100);
      fadeTimer = window.setTimeout(() => {
        if (!cancelled) setFading(true);
      }, 120);
      hideTimer = window.setTimeout(() => {
        if (!cancelled) {
          initialPreloadDone = true;
          setVisible(false);
        }
      }, 360);
    };

    const tickTimer = window.setInterval(() => {
      if (cancelled) return;
      setProgress((prev) => {
        const target = targetRef.current;
        if (prev >= target) return prev;
        const step = Math.max(2, Math.ceil((target - prev) / 4));
        return Math.min(target, prev + step);
      });
    }, 35);

    const eagerImages = Array.from(document.querySelectorAll("img")).filter(
      (img) => !img.closest(".storefront-preloader") && img.loading !== "lazy",
    );

    const total = eagerImages.length;
    let loaded = 0;

    const updateTarget = () => {
      if (cancelled) return;
      if (total === 0) {
        targetRef.current = document.readyState === "complete" ? 100 : 80;
        if (document.readyState === "complete") finishLoading();
        return;
      }
      const ratio = loaded / total;
      targetRef.current = Math.min(98, Math.max(30, Math.round(30 + ratio * 68)));
      if (loaded >= total && document.readyState !== "loading") {
        finishLoading();
      }
    };

    const onAssetDone = () => {
      loaded += 1;
      updateTarget();
    };

    const pendingImages: HTMLImageElement[] = [];
    for (const img of eagerImages) {
      if (img.complete) {
        loaded += 1;
      } else {
        pendingImages.push(img);
        img.addEventListener("load", onAssetDone, { once: true });
        img.addEventListener("error", onAssetDone, { once: true });
      }
    }

    updateTarget();

    const onWindowLoad = () => {
      if (loaded >= total) {
        finishLoading();
      } else {
        updateTarget();
      }
    };

    if (document.readyState !== "complete") {
      window.addEventListener("load", onWindowLoad, { once: true });
    }

    const fallbackTimer = window.setTimeout(finishLoading, 900);

    return () => {
      cancelled = true;
      window.clearInterval(tickTimer);
      window.removeEventListener("load", onWindowLoad);
      for (const img of pendingImages) {
        img.removeEventListener("load", onAssetDone);
        img.removeEventListener("error", onAssetDone);
      }
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
      window.clearTimeout(fallbackTimer);
    };
  }, []);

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
