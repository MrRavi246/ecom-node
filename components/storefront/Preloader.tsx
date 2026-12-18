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
    }, 45);

    const stylesheets = Array.from(
      document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"]'),
    );
    const images = Array.from(document.querySelectorAll("img")).filter(
      (img) => !img.closest(".storefront-preloader") && img.loading !== "lazy",
    );
    const videos = Array.from(document.querySelectorAll("video")).filter(
      (vid) => Boolean(vid.currentSrc || vid.getAttribute("src")),
    );
    const hasFontsApi = typeof document.fonts !== "undefined" && Boolean(document.fonts?.ready);

    // Total tracked units: CSS stylesheets + fonts + images + videos + document ready
    const total =
      stylesheets.length + images.length + videos.length + (hasFontsApi ? 1 : 0) + 1;
    let loaded = 0;

    const updateTarget = () => {
      if (cancelled) return;
      const ratio = total > 0 ? Math.min(1, loaded / total) : 1;
      targetRef.current = Math.min(99, Math.max(15, Math.round(15 + ratio * 84)));
      if (loaded >= total && document.readyState === "complete") {
        finishLoading();
      }
    };

    const onAssetDone = () => {
      loaded += 1;
      updateTarget();
    };

    const pendingLinks: HTMLLinkElement[] = [];
    for (const link of stylesheets) {
      if (link.sheet) {
        loaded += 1;
      } else {
        pendingLinks.push(link);
        link.addEventListener("load", onAssetDone, { once: true });
        link.addEventListener("error", onAssetDone, { once: true });
      }
    }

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

    const pendingVideos: HTMLVideoElement[] = [];
    for (const vid of videos) {
      if (vid.readyState >= 2) {
        loaded += 1;
      } else {
        pendingVideos.push(vid);
        vid.addEventListener("loadeddata", onAssetDone, { once: true });
        vid.addEventListener("error", onAssetDone, { once: true });
      }
    }

    if (hasFontsApi) {
      void document.fonts.ready.then(onAssetDone, onAssetDone);
    }

    let docCounted = false;
    const markDocReady = () => {
      if (docCounted) return;
      docCounted = true;
      loaded += 1;
      updateTarget();
    };

    if (document.readyState === "complete") {
      markDocReady();
    } else {
      window.addEventListener("load", markDocReady, { once: true });
    }

    updateTarget();

    const fallbackTimer = window.setTimeout(finishLoading, 3500);

    return () => {
      cancelled = true;
      window.clearInterval(tickTimer);
      window.removeEventListener("load", markDocReady);
      for (const link of pendingLinks) {
        link.removeEventListener("load", onAssetDone);
        link.removeEventListener("error", onAssetDone);
      }
      for (const img of pendingImages) {
        img.removeEventListener("load", onAssetDone);
        img.removeEventListener("error", onAssetDone);
      }
      for (const vid of pendingVideos) {
        vid.removeEventListener("loadeddata", onAssetDone);
        vid.removeEventListener("error", onAssetDone);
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
