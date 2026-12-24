"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type CSSProperties } from "react";

let initialPreloadDone = false;
let lastCircleStartMs = 0;
const INTRO_STORAGE_KEY = "pureera_intro_done";

function isReloadNavigation(): boolean {
  if (typeof performance === "undefined") return false;
  const nav = performance.getEntriesByType?.("navigation")?.[0] as
    | PerformanceNavigationTiming
    | undefined;
  return nav?.type === "reload";
}

function hasCompletedSessionIntro(): boolean {
  if (initialPreloadDone) return true;
  if (typeof window === "undefined") return false;
  try {
    return window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "1" && !isReloadNavigation();
  } catch {
    return false;
  }
}

function markSessionIntroDone() {
  initialPreloadDone = true;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

const MIN_DISPLAY_MS = 2150;
const MAX_WAIT_MS = 3400;
const DISMISS_DURATION_MS = 600;

export function Preloader() {
  const pathname = usePathname();
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  const prevPathRef = useRef(pathname);
  const circleRef = useRef<SVGCircleElement | null>(null);
  const pctRef = useRef<HTMLSpanElement | null>(null);
  const activeCircleStopRef = useRef<(() => void) | null>(null);
  const markNavigationArrivedRef = useRef<(() => void) | null>(null);
  const circleActiveRef = useRef(false);
  const [mode, setMode] = useState<"intro" | "circle">(() =>
    hasCompletedSessionIntro() ? "circle" : "intro",
  );
  const [visible, setVisible] = useState(
    () =>
      !isAdmin &&
      !(
        hasCompletedSessionIntro() &&
        typeof performance !== "undefined" &&
        performance.now() - lastCircleStartMs < 2000
      ),
  );
  const [dismissing, setDismissing] = useState(false);

  function startCirclePreloader(options?: { waitForNavigation?: boolean; onDone?: () => void }) {
    const nowMs = performance.now();
    if (circleActiveRef.current && nowMs - lastCircleStartMs < 4000) {
      return activeCircleStopRef.current ?? (() => {});
    }
    lastCircleStartMs = nowMs;
    activeCircleStopRef.current?.();
    circleActiveRef.current = true;
    let rafId = 0;
    let fadeTimer = 0;
    let hideTimer = 0;
    let fallbackTimer = 0;
    let navFallbackTimer = 0;
    let current = 0;
    let fontsDone = false;
    let navigationDone = !options?.waitForNavigation;
    let windowLoaded = document.readyState === "complete";
    let finished = false;
    let settledAt = navigationDone ? performance.now() : 0;

    if (document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        fontsDone = true;
      });
    } else {
      fontsDone = true;
    }

    const onLoad = () => {
      windowLoaded = true;
    };
    if (!windowLoaded) {
      window.addEventListener("load", onLoad, { once: true });
    }

    if (options?.waitForNavigation) {
      navFallbackTimer = window.setTimeout(() => {
        navigationDone = true;
        if (!settledAt) settledAt = performance.now();
      }, 3500);
    }

    fallbackTimer = window.setTimeout(() => {
      navigationDone = true;
      windowLoaded = true;
      fontsDone = true;
      if (!settledAt) settledAt = performance.now();
    }, options?.waitForNavigation ? 4500 : 2200);

    markNavigationArrivedRef.current = () => {
      if (navigationDone) return;
      navigationDone = true;
      settledAt = performance.now();
      window.clearTimeout(navFallbackTimer);
      // Re-arm fallback relative to when the new route actually mounted
      window.clearTimeout(fallbackTimer);
      fallbackTimer = window.setTimeout(() => {
        windowLoaded = true;
        fontsDone = true;
      }, 900);
    };

    const computeTarget = (now: number): number => {
      if (!navigationDone) {
        // While waiting for Next.js route transition, smoothly climb up to 65%
        return 65;
      }

      const imgs = Array.from(document.images).filter(
        (img) => img.loading !== "lazy" && img.getBoundingClientRect().top < window.innerHeight,
      );
      const imgsReady = imgs.length === 0 || imgs.every((img) => img.complete);

      const elapsedSinceSettle = settledAt ? now - settledAt : 0;

      if (windowLoaded && fontsDone && imgsReady && elapsedSinceSettle >= 220) {
        return 100;
      }

      let score =
        document.readyState === "complete"
          ? 45
          : document.readyState === "interactive"
            ? 30
            : 15;

      if (imgs.length > 0) {
        const loadedImgs = imgs.filter((img) => img.complete).length;
        score += Math.round((loadedImgs / imgs.length) * 40);
      } else {
        score += 40;
      }

      if (fontsDone) score += 15;

      return Math.min(99, Math.max(12, score));
    };

    const applyProgress = (pct: number) => {
      if (circleRef.current) {
        circleRef.current.style.strokeDashoffset = String(339.29 * (1 - pct / 100));
      }
      if (pctRef.current) {
        pctRef.current.textContent = `${pct}%`;
      }
    };

    let lastFrameTime = performance.now();

    const tick = (now: number) => {
      if (finished) return;
      const dt = Math.min(48, Math.max(8, now - lastFrameTime));
      lastFrameTime = now;
      const target = computeTarget(now);
      if (current < target) {
        // Steady, frame-rate-independent increment (~95%/sec max, ~1.5% per 60fps frame)
        // so the percentage counts up sequentially instead of jumping 20% -> 80%.
        const maxStep = target === 100 ? dt * 0.11 : dt * 0.075;
        current = Math.min(target, current + Math.min(maxStep, Math.max(0.35, (target - current) * 0.12)));
      }

      const rounded = Math.min(100, Math.round(current));
      applyProgress(rounded);

      if (rounded >= 100 && navigationDone) {
        finished = true;
        markNavigationArrivedRef.current = null;
        // Hold 100% state for 240ms, then fade out over 400ms
        fadeTimer = window.setTimeout(() => setDismissing(true), 240);
        hideTimer = window.setTimeout(() => {
          circleActiveRef.current = false;
          setVisible(false);
          setDismissing(false);
          options?.onDone?.();
        }, 640);
        return;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(() => {
      setMode("circle");
      setDismissing(false);
      setVisible(true);
      applyProgress(0);
      rafId = window.requestAnimationFrame(tick);
    });

    const stop = () => {
      finished = true;
      circleActiveRef.current = false;
      markNavigationArrivedRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
      window.clearTimeout(fallbackTimer);
      window.clearTimeout(navFallbackTimer);
      window.removeEventListener("load", onLoad);
    };
    activeCircleStopRef.current = stop;
    return stop;
  }

  // Show circular preloader immediately on internal non-admin link clicks
  useEffect(() => {
    if (isAdmin) return;

    const onDocumentClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const anchor = (event.target as HTMLElement | null)?.closest("a[href]") as
        | HTMLAnchorElement
        | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href") ?? "";
      if (
        !rawHref ||
        rawHref.startsWith("#") ||
        rawHref.startsWith("mailto:") ||
        rawHref.startsWith("tel:")
      ) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (url.origin !== window.location.origin) return;
      if (url.pathname === "/admin" || url.pathname.startsWith("/admin/")) return;
      if (url.pathname === pathname && url.search === window.location.search) return;

      markSessionIntroDone();
      startCirclePreloader({ waitForNavigation: true });
    };

    document.addEventListener("click", onDocumentClick, true);
    return () => document.removeEventListener("click", onDocumentClick, true);
  }, [isAdmin, pathname]);

  // Also trigger circular preloader on programmatic / back-forward route changes
  useEffect(() => {
    if (prevPathRef.current === pathname) return;
    prevPathRef.current = pathname;

    if (isAdmin || !hasCompletedSessionIntro()) return;
    if (circleActiveRef.current) {
      markNavigationArrivedRef.current?.();
      return;
    }
    if (performance.now() - lastCircleStartMs < 1500) {
      return;
    }
    startCirclePreloader({ waitForNavigation: false });
  }, [isAdmin, pathname]);

  useEffect(() => {
    if (isAdmin) return;

    if (hasCompletedSessionIntro()) {
      if (performance.now() - lastCircleStartMs < 2000) {
        return;
      }
      return startCirclePreloader();
    }

    let cancelled = false;
    let dismissTimer: number | undefined;
    let hideTimer: number | undefined;
    let minElapsed = false;
    let assetsReady = document.readyState === "complete";

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const tryDismiss = () => {
      if (cancelled || !minElapsed || !assetsReady) return;
      markSessionIntroDone();
      setDismissing(true);
      hideTimer = window.setTimeout(() => {
        if (!cancelled) {
          setVisible(false);
        }
      }, DISMISS_DURATION_MS);
    };

    if (reducedMotion) {
      dismissTimer = window.setTimeout(() => {
        if (cancelled) return;
        minElapsed = true;
        assetsReady = true;
        tryDismiss();
      }, 150);
      return () => {
        cancelled = true;
        if (dismissTimer) window.clearTimeout(dismissTimer);
        if (hideTimer) window.clearTimeout(hideTimer);
      };
    }

    const minTimer = window.setTimeout(() => {
      minElapsed = true;
      tryDismiss();
    }, MIN_DISPLAY_MS);

    const onLoad = () => {
      assetsReady = true;
      tryDismiss();
    };
    if (!assetsReady) {
      window.addEventListener("load", onLoad, { once: true });
    }

    const fallbackTimer = window.setTimeout(() => {
      if (cancelled) return;
      minElapsed = true;
      assetsReady = true;
      tryDismiss();
    }, MAX_WAIT_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(minTimer);
      window.clearTimeout(dismissTimer);
      window.clearTimeout(hideTimer);
      window.clearTimeout(fallbackTimer);
      window.removeEventListener("load", onLoad);
    };
  }, [isAdmin]);

  // Lock background scroll while preloader is visible on non-admin routes
  useEffect(() => {
    if (isAdmin || !visible) return;
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = prevOverflow;
    };
  }, [isAdmin, visible]);

  if (isAdmin || !visible) return null;

  if (mode === "circle") {
    return (
      <div
        className={`pureera-circle-preloader${dismissing ? " is-dismissing" : ""}`}
        id="pureera-page-preloader"
        role="status"
        aria-label="Loading page"
      >
        <div className="pureera-circle-ring-wrap">
          <svg className="pureera-circle-svg" viewBox="0 0 120 120" aria-hidden="true">
            <circle className="pureera-circle-track" cx="60" cy="60" r="54" />
            <circle
              ref={circleRef}
              className="pureera-circle-progress"
              cx="60"
              cy="60"
              r="54"
              style={{ strokeDashoffset: 339.29 }}
            />
          </svg>
          <div className="pureera-circle-inner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/images/logo/pure-era-logo.svg"
              alt="Pure Era"
              className="pureera-circle-logo"
              width={120}
              height={46}
            />
            <span ref={pctRef} className="pureera-circle-pct">
              0%
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`pureera-intro-preloader${dismissing ? " is-dismissing" : ""}`}
      id="pureera-page-preloader"
      role="status"
      aria-label="Loading Pure Era"
    >
      <div className="pureera-preloader-content">
        <div className="pureera-preloader-logo-wrap">
          <svg
            className="pureera-preloader-svg"
            viewBox="0 0 512 193.5"
            fill="none"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="pureeraStrokeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="55%" stopColor="#ecfdf5" />
                <stop offset="100%" stopColor="#a7f3d0" />
              </linearGradient>
              <linearGradient id="pureeraGoldStrokeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#fef08a" />
                <stop offset="100%" stopColor="#d4ac38" />
              </linearGradient>
            </defs>

            <path className="pureera-anim-letter" pathLength={1} fillRule="evenodd" style={{ "--pe-delay": "0s" } as CSSProperties} d="M18.12 93.88 C17.68 96 17.97 99.57 17.97 101.88 L17.99 119.62 L17.99 125.38 C17.99 126.49 18.08 127.69 17.88 128.75 C15.87 129.16 13.71 129.09 11.67 129.12 C8.88 129.17 5.56 129.27 2.83 128.88 L2.67 128.62 C2.45 127.71 2.61 125.43 2.6 124.38 L2.53 116.38 L2.35 91.12 C2.21 75.04 2.22 58.96 2.01 42.88 C1.97 39.95 0 37.17 0.12 34.52 C1.58 34.2 3.13 34.23 4.62 34.19 L10.88 34.07 C12.05 34.08 15.13 33.95 16.12 34.22 L16.31 34.38 C17.69 37.73 16.29 41.49 17.12 44.91 C18.71 43.88 20.31 40.69 21.88 39.14 C24.74 36.3 30.98 34.37 34.88 33.77 C38.62 33.19 42.43 33.41 46.12 34.17 C48.73 34.7 51.24 35.57 53.62 36.77 C66.52 43.24 72.72 56.8 71.85 70.88 C71.58 75.3 70.67 79.88 68.69 83.88 C64.23 92.88 57.09 98.9 47.38 101.57 C42.66 102.87 37.67 102.94 32.88 102.08 C28.91 101.36 25.08 99.69 21.88 97.25 C20.53 96.22 19.39 94.97 18.12 93.88 Z M17.85 79.38 C17.87 80.11 18.28 80.74 18.61 81.38 C19.49 83.1 20.67 84.76 22.04 86.12 C26.89 90.94 33.92 93.22 40.62 91.33 C42.27 90.86 43.89 90.39 45.38 89.52 C47.68 88.17 49.85 86.57 51.44 84.38 C56.68 77.16 57.02 66.29 54.12 58.06 C50.92 48.94 42.14 43.99 32.62 45.17 C30.68 45.41 28.75 45.83 26.96 46.62 C23.96 47.95 21.4 49.93 19.53 52.62 C19.02 53.36 18.32 54.26 18.06 55.12 C17.83 55.88 17.97 56.84 17.97 57.62 L17.95 62.88 C17.92 68.37 17.72 73.88 17.85 79.38 Z" />
            <path className="pureera-anim-letter" pathLength={1} fillRule="evenodd" style={{ "--pe-delay": "0.08s" } as CSSProperties} d="M97.88 34.11 L98.04 34.38 C98.28 35.36 98.07 37.29 98.08 38.38 L98.15 45.62 L98.26 64.62 C98.28 68.69 98.13 72.84 98.67 76.88 C99.02 79.5 99.2 82.17 100.29 84.62 C102.28 89.12 106.81 91.75 111.62 91.94 C119.18 92.23 127.27 87.38 129.39 79.88 C130.64 75.47 130.17 70.67 130.18 66.12 C130.18 58.88 130.26 51.62 130.19 44.38 C130.17 42.72 130.12 41.02 129.93 39.38 C129.75 37.74 129.41 35.98 129.6 34.38 C132.54 34.04 135.6 34.22 138.56 34.12 C140.65 34.06 143.29 33.73 145.27 34.12 C145.49 39.02 145.31 43.97 145.32 48.88 L145.37 77.38 L145.39 88.62 C145.4 90.94 145.26 93.33 145.58 95.62 C145.82 97.35 146.28 98.95 146.73 100.62 L146.5 100.88 C145.99 101.13 143.34 101.05 142.62 101.07 C138.97 101.16 135.26 101.16 131.62 100.76 C130.94 99.05 130.94 95.45 130.62 93.4 C130.54 92.84 130.65 91.87 130.38 91.38 L130.12 91.26 C127.21 94.88 124.44 97.9 120.12 99.9 C109.58 104.78 94.66 104.2 87.38 94.01 C86.35 92.57 85.45 91.03 84.82 89.38 C83.11 84.93 83.48 80.06 83.35 75.38 C83.11 66.79 83.02 58.21 82.84 49.62 L82.73 42.38 C82.71 40.73 82.81 39 82.45 37.38 L81.76 35.12 C82.96 34.52 84.99 34.57 86.38 34.43 C90.17 34.05 94.07 33.77 97.88 34.11 Z" />
            <path className="pureera-anim-letter" pathLength={1} fillRule="evenodd" style={{ "--pe-delay": "0.16s" } as CSSProperties} d="M205.33 35.38 C204.94 37.36 203.61 40.17 202.8 42.12 C202.07 43.89 201.57 45.83 200.62 47.47 C197.42 47 194.66 46.55 191.38 47.04 C189.64 47.29 187.94 47.9 186.38 48.68 C185.04 49.35 183.77 50.14 182.63 51.12 C179.13 54.17 177.03 58.33 176.27 62.88 C175.78 65.83 175.98 68.89 176.01 71.88 L176.16 82.62 L176.26 91.38 L176.35 97.12 C176.38 98.38 176.5 99.68 176.38 100.92 C175.1 101.17 173.7 101.06 172.38 101.06 L165.38 101.05 C163.62 101.05 161.14 101.35 159.54 100.88 C159.68 99.53 160.01 98.21 160.21 96.88 C160.45 95.22 160.58 93.54 160.67 91.88 C160.93 87.15 160.65 82.36 160.59 77.62 L160.4 54.38 L160.26 40.12 C160.25 39.3 160.33 38.44 160.18 37.62 C160 36.57 159.59 35.79 159.88 34.74 C161.03 34.19 163.28 34.43 164.62 34.43 L171.88 34.5 C173.4 34.53 175.1 34.47 176.52 34.88 C176.45 37.61 176.15 40.4 175.9 43.12 C175.76 44.61 175.43 46.29 175.62 47.74 C176.93 45.52 178.2 43.29 179.96 41.38 C185.02 35.88 191.51 32.58 199.12 33.45 C201.18 33.69 203.57 34.25 205.33 35.38 Z" />
            <path className="pureera-anim-letter" pathLength={1} fillRule="evenodd" style={{ "--pe-delay": "0.24s" } as CSSProperties} d="M269.3 51.38 C268.08 52.56 265.68 53.65 264.12 54.52 C260.78 56.41 257.4 58.28 254.12 60.27 C249.53 63.06 244.8 65.67 240.12 68.33 C236.61 70.32 233.17 72.45 229.62 74.4 C226.73 75.99 223.82 77.63 221.01 79.38 C221.38 81.19 222.94 83.01 224.19 84.38 C227.97 88.5 233.76 90.95 239.38 90.67 C244.32 90.43 248.62 88.33 252.51 85.38 C254.32 84 255.91 82.2 257.88 81.05 C260.23 79.67 262.84 78.92 265.38 77.97 C266.84 77.42 268.21 76.69 269.62 76.05 C269.68 78.15 268.66 81.18 267.78 83.12 C266.58 85.81 265.27 88.33 263.39 90.62 C258.15 97.01 250.39 100.4 242.38 101.55 C231.72 103.08 219.9 100.14 212.12 92.46 C209.38 89.74 207.22 86.58 205.53 83.12 C203.94 79.89 203.01 76.19 202.59 72.62 C200.98 58.71 207.29 45.41 219.38 38.32 C230.74 31.65 247.62 32.22 258.62 39.41 C263.02 42.28 267.32 46.41 269.3 51.38 Z M218.12 70.03 C219.27 69.73 220.32 68.94 221.38 68.35 L225.88 65.78 C227.34 64.88 228.89 64.11 230.38 63.25 L242.12 56.52 L248.62 52.81 C249.52 52.3 250.7 51.88 251.41 51.12 C246.19 43.18 235.18 42.63 227.63 47.38 C221.8 51.04 218.18 57.56 217.71 64.38 C217.59 66.25 217.61 68.23 218.12 70.03 Z" />

            <path className="pureera-anim-letter is-gold" pathLength={1} fillRule="evenodd" style={{ "--pe-delay": "0.32s" } as CSSProperties} d="M338.07 69.62 C338.18 71.26 337.99 72.96 338.06 74.62 C338.26 78.78 338.73 83.25 337.38 87.25 C337.02 86.84 336.88 86.38 336.64 85.88 C336.15 84.84 335.57 83.83 334.94 82.88 C332.97 79.88 330.05 77.24 326.88 75.58 C324.14 74.15 321.19 73.11 318.12 72.68 C315.62 72.32 313.14 72.28 310.62 72.53 C308.85 72.71 307.02 73.06 305.38 73.76 C296.93 77.33 296.46 88.31 296.45 96.12 C296.45 98.2 296.39 100.31 296.56 102.38 C298.53 102.78 300.84 102.51 302.88 102.51 L314.62 102.56 L320.38 102.6 C321.41 102.61 322.61 102.77 323.62 102.47 C325.16 102.03 326.23 100.72 327.62 100.13 C328.21 103.76 328.65 109.99 327.12 113.37 C326.07 112.05 325.47 110.23 323.88 109.33 C321.38 107.94 318.12 108.49 315.38 108.52 L303.88 108.7 C301.48 108.73 299 108.59 296.62 108.86 C296.13 111.61 296.27 114.58 296.44 117.38 C296.82 123.76 298 131.94 302.46 136.88 C305.05 139.75 308.24 141.42 311.88 142.57 C313.92 143.22 316.23 143.46 318.38 143.37 C321.03 143.27 323.63 142.86 326.12 141.92 C329.53 140.63 332.87 138.39 334.99 135.38 C336.19 133.66 337.15 131.79 338.42 130.12 C338.83 129.59 339.76 128.26 340.38 128.01 L340.62 128.02 C341.68 132.06 341.38 136.49 341.09 140.62 L340.91 143.88 C339.25 144.88 337.23 145.47 335.38 146.05 C330.41 147.6 325.34 148.58 320.12 148.78 C316.31 148.93 312.4 148.86 308.62 148.23 C297.59 146.4 286.03 140.96 280.3 130.88 C273.93 119.65 273.58 104.55 277.2 92.38 C279.15 85.81 282.02 79.51 287.12 74.76 C291.8 70.42 297.9 68.22 304.12 67.35 C311.08 66.37 318.21 67.17 325.12 67.95 L332.88 68.92 C334.61 69.13 336.38 69.23 338.07 69.62 Z" />
            <path className="pureera-anim-letter is-gold" pathLength={1} fillRule="evenodd" style={{ "--pe-delay": "0.40s" } as CSSProperties} d="M368.88 85.5 C369.07 86.5 369.03 87.58 369.1 88.62 L369.47 95.12 C369.52 96.11 369.32 98.01 369.69 98.88 L369.88 99.02 C370.93 97.7 371.82 96.26 372.88 94.94 C376.34 90.61 380.72 86.55 386.38 85.57 C388.08 85.28 389.92 85.33 391.62 85.57 C393.04 85.76 394.5 86.21 395.76 86.88 C396.6 87.33 397.46 87.88 398.12 88.59 C403.29 94.14 399 101.04 394.85 105.62 C393.93 106.63 392.99 107.73 391.88 108.51 L391.59 108.38 C390.74 107.61 390.8 104.74 390.69 103.62 C390.33 99.97 389.56 95.56 385.38 94.56 C377.75 92.75 373.47 100.44 371.22 106.38 C369.81 110.08 369.77 113.97 369.69 117.88 C369.58 122.79 369.59 127.71 369.67 132.62 C369.71 135.54 369.28 140.31 370.55 142.88 C371.8 145.42 374.28 145.89 376.38 147.37 C374.69 147.75 372.86 147.72 371.12 147.8 L364.88 148.04 C360.87 148.11 356.87 148.07 352.88 147.82 C351.2 147.71 349.46 147.72 347.81 147.38 C349.26 146.42 350.08 146.37 351.34 144.88 C352.77 143.17 353.31 140.78 353.54 138.62 C353.92 135.11 353.67 131.64 353.53 128.12 C353.21 120.38 353.28 112.63 353.26 104.88 L353.24 99.12 C353.24 96.62 353.15 93.69 350.88 92.09 C349.65 91.23 348.31 90.91 346.88 90.64 C347.82 89.06 351.13 88.63 352.88 88.45 C354.12 88.33 355.4 88.25 356.62 87.97 L358.88 87.32 L364.12 86.2 C365.7 85.92 367.28 85.46 368.88 85.5 Z" />
            <path className="pureera-anim-letter is-gold is-vine" pathLength={1} fillRule="evenodd" style={{ "--pe-delay": "0.48s" } as CSSProperties} d="M333.62 0.24 C333.98 1.56 334.09 3 334.33 4.38 C334.9 7.64 335.5 10.78 335.25 14.12 C334.32 27.12 326.2 39.57 314.88 45.93 C311.93 47.58 308.67 48.92 305.38 49.69 C303.8 50.06 301.86 50.15 300.38 50.55 C299.91 50.68 298.26 52.06 297.62 52.42 C295.7 53.5 293.64 54.38 291.8 55.62 C292.62 56.01 293.47 56 294.38 56.11 C296.37 56.34 298.38 56.33 300.38 56.55 C305.93 57.17 311.59 58.2 317.12 59.08 C322.29 59.9 327.44 60.78 332.62 61.45 C339.63 62.35 346.81 62.63 353.88 62.45 C367.48 62.11 380.96 59.84 394.12 56.55 C399.17 55.29 404.32 54.43 409.38 53.2 C415.73 51.64 422.17 50.16 428.62 49.08 C433.66 48.23 438.78 47.85 443.88 47.69 C456.61 47.3 469.88 48.81 481.38 54.58 C484.92 56.36 488.25 58.64 491.38 61.08 C495.94 64.64 499.81 69.03 502.95 73.88 C505.23 77.39 506.76 81.25 508.27 85.12 C511.92 94.52 512.98 107.01 511.04 116.88 C509.31 125.67 505.8 134.3 499.51 140.88 C497.07 143.42 494.11 145.26 491.12 147.05 C489.29 148.16 487.33 148.97 485.38 149.81 C482.4 151.08 479.32 151.84 476.12 152.33 C474.63 152.56 473.15 152.86 471.62 152.95 C465.5 153.32 458.83 151.95 453.88 148.16 C450.92 145.9 448.41 142.99 446.79 139.62 L445.38 136.27 L445.12 136.32 C444.83 136.53 444.61 136.98 444.38 137.26 C443.54 138.25 442.67 139.23 441.72 140.12 C439.45 142.29 436.9 144.25 434.12 145.72 C426.73 149.65 417.36 151.04 409.38 148.02 C407.62 147.35 405.98 146.73 404.38 145.71 C400.63 143.32 398.39 138.97 398.06 134.62 C397.92 132.87 398.06 131.09 398.44 129.38 C401.06 117.32 413.88 114.32 424.12 111.7 L431.38 109.97 C435.14 109.09 441.56 107.45 442.69 103.12 C443.01 101.89 442.96 100.62 442.76 99.38 C442.59 98.29 442.2 97.1 441.68 96.12 C439.78 92.54 436.07 91.06 432.12 91.1 C426.8 91.14 421.82 93.44 418.5 97.62 C416.16 100.57 415.68 105.03 411.88 106.65 C408.33 108.16 404.34 106.39 403.8 102.38 C403.48 99.93 404.43 97.56 405.88 95.63 C410.15 89.94 417.3 87.33 424.12 86.43 C429.21 85.75 434.27 85.75 439.38 86.19 C442.8 86.49 446.3 86.84 449.38 88.53 C452.55 90.28 455.04 92.6 457.04 95.62 C458.08 97.2 458.95 99.05 459.43 100.88 C460.45 104.77 460.31 107.89 460.25 111.88 L460.18 121.12 C460.2 125.04 460.22 128.96 460.38 132.87 C460.49 135.66 460.6 138.4 461.19 141.12 C461.88 144.31 463.67 147.91 466.88 149.19 C469.73 150.33 474.11 150.15 477.12 149.81 C479.77 149.51 482.32 149.18 484.88 148.4 C490.47 146.69 495.28 142.74 499.05 138.38 C507.02 129.14 509.79 117.35 509.75 105.38 C509.72 97.23 508.36 89.05 504.97 81.62 C502.81 76.89 499.85 72.44 496.3 68.62 C493.32 65.42 490.04 62.46 486.38 60.06 C462.38 44.35 431.8 49.46 405.62 55.92 C400.32 57.23 394.94 58.26 389.62 59.48 C382.29 61.17 374.85 62.52 367.38 63.41 C358.63 64.44 349.67 64.8 340.88 64.21 C330.97 63.54 321.16 61.89 311.38 60.29 C305.68 59.36 299.89 58.88 294.12 58.68 C292.12 58.61 290.13 58.62 288.12 58.69 C287.32 58.71 286.41 58.63 285.62 58.79 C284.95 58.93 284.28 59.25 283.62 59.47 L278.62 61.09 C276.99 61.64 275.25 61.71 274 60.38 C274.68 60.05 275.4 59.91 276.12 59.71 C278.45 59.05 280.83 58.45 283.12 57.7 C284.03 57.4 285.01 57.15 285.88 56.74 C288.32 55.58 290.49 53.88 292.88 52.6 L296.12 50.83 C296.84 50.46 297.62 50.14 298.22 49.62 C298.31 46.55 297.95 43.46 297.97 40.38 C297.99 36.15 298.52 31.96 299.56 27.88 C301.72 19.39 307.12 12.01 314.35 7.12 C317.82 4.78 321.67 3.23 325.62 1.95 C328.18 1.13 330.94 0.38 333.62 0.24 Z M301.38 46.58 C302.85 45.59 304.99 42.24 306.01 40.62 C309.62 34.98 312.24 28.81 315.78 23.12 C316.9 21.32 318.22 19.18 319.66 17.62 C320.16 17.08 321.09 16.22 321.88 16.22 L322.16 16.38 C321.5 17.92 320.59 19.4 319.79 20.88 L317.03 26.12 C315.46 29 314.02 31.95 312.56 34.88 C311.99 36.02 311.56 37.24 310.97 38.38 L308.48 43.12 C308.21 43.61 307.14 44.96 307.05 45.38 L307.12 45.57 C312.05 44.86 316.64 41.7 320.12 38.27 C326.83 31.67 331.46 24.09 332.56 14.62 C332.86 12.03 332.79 9.47 332.54 6.88 C332.39 5.41 332.28 3.78 331.62 2.47 C327.59 2.78 322.9 4.78 319.38 6.69 C309.27 12.16 302.73 22.43 300.94 33.62 C300.26 37.88 300.3 42.4 301.38 46.58 Z M443.13 109.62 C442.88 109.35 442.33 109.96 442.12 110.11 C441.01 110.92 439.84 111.59 438.62 112.23 C437.32 112.91 435.96 113.44 434.62 114.04 L427.62 117.23 C425.97 118 424.25 118.65 422.62 119.48 C417.68 122.02 415.71 126.5 415.78 131.88 C415.81 134.6 416.62 137.36 418.88 139.03 C419.9 139.79 421.17 140.22 422.38 140.59 C428.71 142.53 436.26 139.54 440.24 134.38 C444.4 128.97 444.52 122.15 443.94 115.62 C443.8 114.03 443.6 112.45 443.33 110.88 C443.28 110.59 443.34 109.84 443.13 109.62 Z" />

            <path className="pureera-anim-sub" pathLength={1} fillRule="evenodd" style={{ "--pe-delay": "0.62s" } as CSSProperties} d="M102.62 123.09 C101.2 123.55 98.24 123.47 96.62 123.51 C92.62 123.63 88.58 123.87 84.62 124.48 C83.48 124.65 80.81 124.87 79.88 125.37 L79.66 125.62 C79.17 128.02 78.91 130.34 77.97 132.62 C76.68 135.72 74.88 138.74 74.5 142.12 C75.62 142.5 76.93 142.27 78.12 142.08 C80.03 141.8 81.94 141.41 83.88 141.34 C85.61 141.28 87.15 141.47 86.62 143.59 C85.46 144.05 84.13 144.01 82.88 144.01 C79.95 144.01 76.48 143.66 73.88 145.28 C71.56 146.71 70.68 149.77 69.68 152.12 C67.57 157.07 65.93 162.37 64.78 167.62 C64.48 169.02 64.28 170.45 64.17 171.88 C64.12 172.47 64.17 173.08 64.06 173.62 C60.71 173.73 61.32 169.37 61.66 167.12 C62.37 162.42 64 157.86 65.53 153.38 C66.18 151.46 67.15 149.47 67.38 147.47 C66.86 147.35 66.43 147.4 65.88 147.47 C63.57 147.73 61.37 148.45 59.26 147.12 L59.34 146.88 C59.48 146.73 62 146.02 62.38 145.91 C64.78 145.21 67.3 144.51 69.62 143.59 C70.95 140.86 71.81 137.91 73.03 135.12 L74.83 130.62 C75.38 129.32 76.01 127.99 76.39 126.62 C75.3 126.07 74.07 126.35 72.88 126.48 C69.9 126.79 67.04 127.75 64.12 128.35 C63.12 128.56 60.78 129.17 59.88 128.64 L59.68 128.38 C59.63 127.71 59.75 127.09 60.38 126.72 C60.97 126.37 61.96 126.36 62.62 126.22 L67.38 125.25 C72.19 124.29 77.02 123.47 81.88 122.71 C85.67 122.12 89.53 121.46 93.38 121.26 C95.7 121.13 98.06 120.95 100.38 121.27 C101.05 121.36 102.71 121.69 102.71 122.62 L102.62 123.09 Z" />
            <path className="pureera-anim-sub" pathLength={1} fillRule="evenodd" style={{ "--pe-delay": "0.72s" } as CSSProperties} d="M120.36 144.88 C121.36 146.16 121.35 147.59 120.62 149.03 C119.42 148.92 118.26 148.41 117.12 148 C113.65 149.92 110.43 154.47 108.49 157.88 L106.78 161.12 C106.5 161.66 106.12 163.04 105.65 163.38 L105.38 163.44 C103.58 163.06 103.42 161.76 103.58 160.12 C103.73 158.5 104.2 156.95 104.61 155.38 C104.84 154.47 105.24 153.44 105.12 152.57 C99.4 154.13 97.48 159.21 93.13 162.38 C90.91 163.99 88.19 164.06 86.49 161.62 C85.57 160.3 85.39 158.7 85.45 157.12 C85.58 153.65 87.4 149.06 90.21 146.88 C92.6 145.01 96.39 144.18 98.7 146.62 C100.25 148.27 99.6 150.89 100.18 152.88 L100.38 153.01 C100.94 153.07 101.62 152.72 102.12 152.51 C104.29 151.64 106.23 150.17 107.43 148.12 C107.98 147.2 108.27 146.07 108.88 145.22 C109.22 145.4 109.59 145.57 109.88 145.86 C111.61 147.65 110.11 149.32 110.38 151.23 C112.25 149.91 113.95 148.09 115.62 146.52 C117.08 145.16 118.29 144 120.36 144.88 Z M96.62 153 L96.92 152.88 C97.36 152.51 97.46 151.64 97.5 151.12 C97.61 149.64 97.44 147.94 95.88 147.42 C95.6 147.49 95.39 147.47 95.12 147.61 C94.54 147.93 94.43 148.79 94.42 149.38 C94.41 150.95 95.14 152.41 96.62 153 Z M91.38 150.81 C89.8 152.86 87.07 157.29 88.58 159.88 C89.27 161.06 90.77 161.1 91.88 160.56 C93.85 159.59 95.68 157.24 96.2 155.12 C94.89 153.59 93.3 151.45 91.38 150.81 Z" />
            <path className="pureera-anim-sub" pathLength={1} fillRule="evenodd" style={{ "--pe-delay": "0.82s" } as CSSProperties} d="M151.12 121.6 C151.38 122.34 151.48 122.86 151.2 123.62 C150.94 124.35 150.2 125.04 149.72 125.62 C148.87 126.67 148.09 127.78 147.31 128.88 C144.51 132.8 142.21 137.12 140.53 141.62 C139.94 143.19 139.5 144.8 138.97 146.38 C138.15 148.8 137.64 151.64 138.46 154.12 C138.75 154.98 139.29 156.03 140.12 156.47 C141.06 156.97 142.22 156.7 143.12 156.28 C145.29 155.28 147.02 153.83 148.88 152.35 C156.12 146.57 162.02 139.25 167.19 131.62 C168.34 129.93 169.45 128.16 170.46 126.38 C171.32 124.83 171.87 123.42 173.88 123.58 C175.84 124.76 174.95 126.24 174.28 127.88 C173 130.99 171.61 134.05 170.27 137.12 C165.39 148.32 160.06 159.26 154.12 169.93 C152.72 172.46 151.06 174.95 149.14 177.12 C148.29 178.09 147.24 179.19 145.88 179.09 C145.31 178.56 144.96 177.96 145.21 177.12 C145.43 176.41 146.42 175.4 146.88 174.76 C148.11 173 149.36 171.23 150.44 169.38 C152.61 165.69 154.59 161.96 156.48 158.12 C158.02 155.01 159.26 151.76 160.74 148.62 C161.72 146.56 162.54 144.42 163.54 142.38 C164.17 141.1 164.89 139.74 165.18 138.38 C163.43 140.09 161.87 142.26 160.18 144.12 C156.36 148.37 152.2 152.44 147.62 155.87 C145.26 157.65 143.55 159.14 140.38 158.8 C139.46 158.7 138.61 158.46 137.88 157.88 C135.33 155.9 135 151.31 135.4 148.38 C135.59 147.03 135.72 145.7 136.03 144.38 C137.39 138.49 140.42 132.89 143.72 127.88 C144.84 126.18 145.95 124.49 147.17 122.88 C147.92 121.89 148.16 121.31 149.38 120.88 C150.14 120.87 150.57 121.11 151.12 121.6 Z M165.38 138.12 Z" />
            <path className="pureera-anim-sub" pathLength={1} fillRule="evenodd" style={{ "--pe-delay": "0.92s" } as CSSProperties} d="M181.78 145.62 L181.71 145.88 C181.24 146.35 180.16 146.51 179.53 147.12 C179.48 148.05 179.65 148.72 179.39 149.62 L178.88 149.83 C178.02 149.96 177.2 149.21 176.38 149.74 C173.95 151.28 172.39 154.84 172.26 157.62 C172.18 159.17 172.49 160.84 173.94 161.62 C175.43 161.71 176.6 160.78 177.62 159.75 C179.85 157.5 181.27 154.3 181.26 151.12 C181.26 150.72 181.28 150.27 181.18 149.88 C181.03 149.32 180.31 148.94 180.22 148.38 L180.28 148.12 C180.82 147.58 181.39 147.29 182.12 147.1 C184.49 148.26 184.59 151.37 183.99 153.62 C183.68 154.79 183.1 155.84 182.51 156.88 C180.47 160.5 177.4 164.81 172.62 163.33 C172.1 163.16 171.59 163 171.12 162.69 C169.5 161.58 169 159.22 169.03 157.38 C169.11 153.06 171.54 149.04 174.88 146.43 C176.75 144.96 179.76 143.71 181.78 145.62 Z" />
            <path className="pureera-anim-sub" pathLength={1} fillRule="evenodd" style={{ "--pe-delay": "1.00s" } as CSSProperties} d="M193.62 145.91 C195.05 146.82 194.27 148.81 193.77 150.12 C192.98 152.19 192.06 154.25 191.45 156.38 C191.04 157.84 190.72 158.54 191.62 159.85 L192.12 160 C193.31 160.07 194.59 158.62 195.35 157.88 C197.97 155.28 200.21 152.27 202.48 149.38 C202.99 148.72 204.64 146.42 205.38 146.24 C205.67 146.17 205.84 146.27 206.12 146.28 C207.38 147.22 206.78 148.57 206.44 149.88 C205.82 152.25 204.99 154.63 205.09 157.12 C205.12 158.04 205.24 159.01 205.55 159.88 C205.66 160.18 206 160.54 206 160.88 L205.89 161.12 C205.37 161.2 204.91 161.28 204.38 161.18 C202.48 160.82 202.06 158.72 201.96 157.12 C201.93 156.61 201.94 155.45 201.62 155.04 L201.38 154.92 C199.53 156.37 197.81 158.18 196.12 159.82 C195.34 160.59 194.55 161.47 193.62 162.08 C192.32 162.93 190.33 163.06 189.12 161.91 C188.1 160.93 187.98 159.19 188.14 157.88 C188.5 154.91 189.52 152.08 190.75 149.38 C191.18 148.43 191.67 147.49 192.25 146.62 C192.42 146.37 192.58 145.98 192.89 145.88 C193.16 145.78 193.37 145.87 193.62 145.91 Z" />
            <path className="pureera-anim-sub" pathLength={1} fillRule="evenodd" style={{ "--pe-delay": "1.08s" } as CSSProperties} d="M236.52 169.38 C236.48 169.66 236.55 169.85 236.41 170.12 C236.03 170.91 233.85 170.76 233.12 170.81 L222.88 171.51 C217.79 171.79 212.67 172.32 207.62 172.94 L201.88 173.55 C194.27 174.58 186.66 175.62 179.12 177.06 C171.73 178.48 164.38 180.16 157.12 182.17 C154.37 182.93 151.58 183.61 148.88 184.52 L136.38 188.84 C133.23 189.92 130.2 191.33 127.12 192.59 C125.75 193.15 124.12 194.06 122.88 192.76 C122.84 192.53 122.75 192.38 122.78 192.12 C122.83 191.54 123.48 191 123.88 190.66 C124.99 189.69 126.33 189.1 127.62 188.41 C129.78 187.27 132.12 186.58 134.38 185.69 C138.11 184.23 142.03 183.26 145.88 182.14 C159.19 178.26 172.93 175.73 186.62 173.55 C190.86 172.87 195.13 172.41 199.38 171.79 C204.43 171.06 209.55 170.79 214.62 170.19 C218.28 169.76 221.95 169.5 225.62 169.23 L231.12 168.77 L234.88 168.52 C235.23 168.5 235.82 168.38 236.12 168.6 C236.47 168.86 236.36 169.06 236.52 169.38 Z" />

            <path className="pureera-preloader-heart" pathLength={1} fillRule="evenodd" d="M241.11 134.62 C241.91 134.24 242.58 133.54 243.38 133.06 C245.2 131.97 247.23 131.23 249.38 131.29 C256.59 131.5 259.93 139.58 257.23 145.62 C254.65 151.41 249.09 155.5 243.88 158.77 C241.53 160.24 239.26 161.85 236.88 163.25 C235.44 162.27 233.13 159.36 231.88 157.92 C226.99 152.34 221.52 145.79 222.51 137.88 C223.31 131.38 229.28 127.05 235.62 129.56 C238.08 130.52 239.67 132.53 241.11 134.62 Z" />
          </svg>
        </div>
      </div>
    </div>
  );
}
