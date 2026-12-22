"use client";

import { useEffect, useRef, useState } from "react";

let initialPreloadDone = false;

const STROKE_DRAW_MS = 1650;
const FILL_DELAY_MS = 1320;
const ACCENT_DELAY_MS = 1520;
const HEART_DELAY_MS = 1950;
const MIN_DISPLAY_MS = 2900;
const MAX_WAIT_MS = 4500;
const DISMISS_DURATION_MS = 800;

export function Preloader() {
  const [visible, setVisible] = useState(() => !initialPreloadDone);
  const [logoPopped, setLogoPopped] = useState(false);
  const [filled, setFilled] = useState(false);
  const [accentVisible, setAccentVisible] = useState(false);
  const [heartVisible, setHeartVisible] = useState(false);
  const [dismissing, setDismissing] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (initialPreloadDone) return;

    let cancelled = false;
    let rafId: number | undefined;
    let accentRafId: number | undefined;
    let dismissTimer: number | undefined;
    let hideTimer: number | undefined;
    let minElapsed = false;
    let assetsReady = document.readyState === "complete";

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const tryDismiss = () => {
      if (cancelled || !minElapsed || !assetsReady) return;
      setDismissing(true);
      hideTimer = window.setTimeout(() => {
        if (!cancelled) {
          initialPreloadDone = true;
          setVisible(false);
        }
      }, DISMISS_DURATION_MS);
    };

    const letterPaths = Array.from(
      svgRef.current?.querySelectorAll<SVGGeometryElement>(".pureera-anim-letter") ?? [],
    );
    const accentStrokes = Array.from(
      svgRef.current?.querySelectorAll<SVGGeometryElement>(".pureera-anim-stroke") ?? [],
    );

    if (reducedMotion) {
      dismissTimer = window.setTimeout(() => {
        if (cancelled) return;
        setLogoPopped(true);
        setFilled(true);
        setAccentVisible(true);
        setHeartVisible(true);
        minElapsed = true;
        assetsReady = true;
        tryDismiss();
      }, 100);
      return () => {
        cancelled = true;
        if (dismissTimer) window.clearTimeout(dismissTimer);
        if (hideTimer) window.clearTimeout(hideTimer);
      };
    }

    const lengths = letterPaths.map((pathEl) => {
      let len = 400;
      try {
        len = Math.max(1, pathEl.getTotalLength());
      } catch {
        len = 400;
      }
      pathEl.style.strokeDasharray = `${len}`;
      pathEl.style.strokeDashoffset = `${len}`;
      return len;
    });

    const accentLengths = accentStrokes.map((pathEl) => {
      let len = 120;
      try {
        len = Math.max(1, pathEl.getTotalLength());
      } catch {
        len = 120;
      }
      pathEl.style.strokeDasharray = `${len}`;
      pathEl.style.strokeDashoffset = `${len}`;
      return len;
    });

    const popRafId = window.requestAnimationFrame(() => {
      if (cancelled) return;
      setLogoPopped(true);
      const startTime = performance.now();
      const animateLetters = (now: number) => {
        if (cancelled) return;
        const elapsed = now - startTime;
        const t = Math.min(1, elapsed / STROKE_DRAW_MS);
        const total = letterPaths.length || 1;
        for (let i = 0; i < letterPaths.length; i++) {
          const pathEl = letterPaths[i];
          const len = lengths[i] ?? 400;
          const startRatio = (i / total) * 0.42;
          const localT = Math.max(0, Math.min(1, (t - startRatio) / (1 - startRatio)));
          const eased = 1 - Math.pow(1 - localT, 3);
          if (pathEl) {
            pathEl.style.strokeDashoffset = `${len * (1 - eased)}`;
          }
        }
        if (t < 1) {
          rafId = window.requestAnimationFrame(animateLetters);
        }
      };
      rafId = window.requestAnimationFrame(animateLetters);
    });

    const fillTimer = window.setTimeout(() => {
      if (!cancelled) {
        setFilled(true);
      }
    }, FILL_DELAY_MS);

    const accentTimer = window.setTimeout(() => {
      if (cancelled) return;
      setAccentVisible(true);
      const accentStart = performance.now();
      const animateAccents = (now: number) => {
        if (cancelled) return;
        const t = Math.min(1, (now - accentStart) / 920);
        const eased = 1 - Math.pow(1 - t, 3);
        for (let i = 0; i < accentStrokes.length; i++) {
          const pathEl = accentStrokes[i];
          const len = accentLengths[i] ?? 120;
          if (pathEl) {
            pathEl.style.strokeDashoffset = `${len * (1 - eased)}`;
          }
        }
        if (t < 1) {
          accentRafId = window.requestAnimationFrame(animateAccents);
        }
      };
      accentRafId = window.requestAnimationFrame(animateAccents);
    }, ACCENT_DELAY_MS);

    const heartTimer = window.setTimeout(() => {
      if (!cancelled) setHeartVisible(true);
    }, HEART_DELAY_MS);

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
      setLogoPopped(true);
      setFilled(true);
      setAccentVisible(true);
      setHeartVisible(true);
      minElapsed = true;
      assetsReady = true;
      tryDismiss();
    }, MAX_WAIT_MS);

    return () => {
      cancelled = true;
      if (popRafId !== undefined) window.cancelAnimationFrame(popRafId);
      if (rafId !== undefined) window.cancelAnimationFrame(rafId);
      if (accentRafId !== undefined) window.cancelAnimationFrame(accentRafId);
      window.clearTimeout(fillTimer);
      window.clearTimeout(accentTimer);
      window.clearTimeout(heartTimer);
      window.clearTimeout(minTimer);
      window.clearTimeout(dismissTimer);
      window.clearTimeout(hideTimer);
      window.clearTimeout(fallbackTimer);
      window.removeEventListener("load", onLoad);
    };
  }, []);

  if (!visible) return null;

  const letterClass = `pureera-anim-letter${filled ? " is-filled" : ""}`;
  const goldLetterClass = `pureera-anim-letter is-gold${filled ? " is-filled" : ""}`;
  const accentClass = `pureera-preloader-accent${accentVisible ? " is-visible" : ""}`;
  const heartClass = `pureera-preloader-heart${heartVisible ? " is-visible" : ""}`;
  const auraClass = `pureera-preloader-aura${filled ? " is-visible" : ""}`;
  const logoWrapClass = `pureera-preloader-logo-wrap${logoPopped ? " is-popped" : ""}`;

  return (
    <div
      className={`pureera-intro-preloader${dismissing ? " is-dismissing" : ""}`}
      id="pureera-page-preloader"
      role="status"
      aria-label="Loading Pure Era"
    >
      <div className={auraClass} aria-hidden="true" />
      <div className="pureera-preloader-content">
        <div className={logoWrapClass}>
          <svg
            ref={svgRef}
            className="pureera-preloader-svg"
            viewBox="0 0 480 185"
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

            {/* "pure" letters */}
            <path
              className={letterClass}
              d="M2 32 L16 31 L16 42 C21 34 29 30 39 30 C56 30 67 44 67 64 C67 84 55 97 37 97 C28 97 21 93 16 86 L16 120 L2 120 Z M16 64 C16 77 23 86 35 86 C46 86 52 77 52 64 C52 50 45 41 34 41 C23 41 16 50 16 64 Z"
            />
            <path
              className={letterClass}
              d="M77 32 L92 31 L92 70 C92 80 98 86 107 86 C117 86 123 78 123 66 L123 32 L138 31 L138 95 L124 95 L123 85 C118 93 110 97 100 97 C85 97 77 87 77 71 Z"
            />
            <path
              className={letterClass}
              d="M150 32 L164 31 L164 44 C169 34 176 29 185 29 C188 29 191 30 193 31 L188 45 C186 44 184 43 181 43 C171 43 165 52 165 66 L165 95 L150 95 Z"
            />
            <path
              className={letterClass}
              d="M256 81 C251 91 240 97 226 97 C206 97 193 83 193 63 C193 43 206 30 226 30 C242 30 254 40 257 57 L207 71 C210 81 218 86 229 86 C238 86 245 82 249 75 Z M206 61 L241 51 C238 43 233 40 225 40 C214 40 207 48 206 61 Z"
            />

            {/* "Era" letters */}
            <path
              className={goldLetterClass}
              d="M322 62 L322 79 C316 71 309 67 300 67 C287 67 280 76 280 93 L306 93 C309 93 311 91 312 89 L314 89 L314 107 L312 107 C311 104 309 102 306 102 L280 102 C280 120 288 129 301 129 C310 129 317 124 323 115 L325 115 L325 135 C317 138 308 139 299 139 C275 139 262 124 262 99 C262 73 276 58 300 58 C308 58 316 59 322 62 Z"
            />
            <path
              className={goldLetterClass}
              d="M332 80 L350 76 L350 92 C354 81 360 75 368 75 C375 75 380 80 380 88 C380 95 375 101 369 103 C369 95 366 90 360 90 C354 90 350 98 350 110 L350 138 L332 138 Z"
            />
            <path
              className={goldLetterClass}
              d="M388 94 C388 83 398 75 415 75 C432 75 442 84 442 99 L442 124 C442 133 445 138 451 138 C454 138 456 137 458 136 L459 139 C455 142 450 143 445 143 C435 143 429 138 427 129 C421 137 413 141 403 141 C389 141 380 133 380 121 C380 109 390 103 409 100 L426 97 L426 95 C426 87 421 83 413 83 C404 83 399 88 397 96 C395 99 392 100 389 100 C388 100 388 98 388 94 Z M426 105 L412 108 C401 110 396 114 396 121 C396 127 401 131 408 131 C418 131 426 123 426 112 Z"
            />

            {/* Accents: Leaf, Vine, "For You" handwritten stroke-draw */}
            <g className={accentClass}>
              <path
                className="pureera-anim-stroke"
                d="M286 44 C284 23 296 8 318 2 C322 19 312 37 286 44 Z"
                stroke="#E5BC46"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                className="pureera-anim-stroke"
                d="M286 44 C296 28 306 16 316 6"
                stroke="#E5BC46"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                className="pureera-anim-stroke"
                d="M262 56 C274 51 286 52 304 55 C338 61 368 54 400 47 C440 38 477 56 477 94 C477 123 458 141 438 141 C426 141 420 134 418 124"
                stroke="#E5BC46"
                strokeWidth="2.6"
                strokeLinecap="round"
              />
              <circle cx="448" cy="133" r="3" fill="#E5BC46" />
              <g
                stroke="#F1F5F9"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path className="pureera-anim-stroke" d="M62 118 C75 115 89 113 102 113" />
                <path className="pureera-anim-stroke" d="M80 115 C76 129 70 144 65 157" />
                <path className="pureera-anim-stroke" d="M63 136 C71 134 80 133 88 133" />
                <path className="pureera-anim-stroke" d="M90 141 C88 148 91 153 96 152 C101 151 103 144 100 139 C97 135 92 136 90 141 Z" />
                <path className="pureera-anim-stroke" d="M109 135 L106 152 C109 143 114 136 119 136" />
                <path className="pureera-anim-stroke" d="M145 113 C135 127 130 143 137 147 C145 151 158 135 170 115 C164 133 156 153 145 168" />
                <path className="pureera-anim-stroke" d="M167 141 C165 148 168 153 173 152 C178 151 180 144 177 139 C174 135 169 136 167 141 Z" />
                <path className="pureera-anim-stroke" d="M186 136 C184 146 186 152 191 152 C196 152 200 144 202 136 L199 152" />
                <path className="pureera-anim-stroke" d="M122 175 C154 162 191 156 224 154" strokeWidth="3.2" />
              </g>
            </g>

            {/* Red Heart pop-in */}
            <path
              className={heartClass}
              d="M230 144 C226 135 237 126 246 132 C253 125 265 132 262 142 C259 151 247 161 239 166 C233 159 231 151 230 144 Z"
              fill="#DC2626"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
