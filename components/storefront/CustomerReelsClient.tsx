"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export interface ReelVariantItem {
  id: number;
  unitSize: string;
  price: number;
  originalPrice: number | null;
  imageSrc: string | null;
}

export interface ReelCardItem {
  id: number;
  productId: number;
  creator: string;
  tag: string;
  name: string;
  fullName: string;
  price: number;
  originalPrice: number;
  description: string;
  whyLoveIt: string | null;
  imageSrc: string;
  posterSrc: string;
  loopVideoSrc: string;
  fullVideoSrc: string;
  variants: ReelVariantItem[];
}

const DEFAULT_WHY_CHIPS = [
  "100% Pure & Farm-Fresh Spices",
  "Slow Roasted for Maximum Aroma",
  "Zero Preservatives & Additives",
  "12 Months Shelf Life",
];

function buildWhyChips(whyLoveIt: string | null): string[] {
  if (!whyLoveIt) return DEFAULT_WHY_CHIPS;
  const parsed = whyLoveIt
    .split(/[\n,;]+/)
    .map((s) => s.replace(/^[\s✓•-]+/, "").trim())
    .filter((s) => s.length >= 4 && s.length <= 45);
  return parsed.length >= 2 ? parsed.slice(0, 4) : DEFAULT_WHY_CHIPS;
}

function LazyReelVideo({
  src,
  poster,
  eager,
  pausedByModal,
}: {
  src: string;
  poster: string;
  eager: boolean;
  pausedByModal: boolean;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  const [shouldLoad, setShouldLoad] = useState(eager);
  const isVisibleRef = useRef(eager);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        isVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting) {
          setShouldLoad(true);
          if (!pausedByModal && !document.hidden) {
            void el.play().catch(() => {});
          }
        } else {
          el.pause();
        }
      },
      { rootMargin: "200px 200px" },
    );
    observer.observe(el);

    const onVisibility = () => {
      if (document.hidden || pausedByModal || !isVisibleRef.current) {
        el.pause();
      } else {
        void el.play().catch(() => {});
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      el.pause();
      el.removeAttribute("src");
      el.load();
    };
  }, [pausedByModal]);

  useEffect(() => {
    const el = ref.current;
    if (!el || !shouldLoad) return;
    if (pausedByModal) {
      el.pause();
    } else if (isVisibleRef.current && !document.hidden) {
      void el.play().catch(() => {});
    }
  }, [pausedByModal, shouldLoad]);

  return (
    <video
      ref={ref}
      className="reel-loop-vid"
      src={shouldLoad ? src : undefined}
      poster={poster || undefined}
      autoPlay={eager}
      loop
      muted
      playsInline
      preload={eager ? "auto" : "none"}
      width={280}
      height={500}
    />
  );
}

export function CustomerReelsClient({ reels }: { reels: ReelCardItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const scrollRafRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [addedMsg, setAddedMsg] = useState<string | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [progress, setProgress] = useState(0);

  const activeReel = activeIndex !== null ? reels[activeIndex] ?? null : null;

  function openReel(index: number) {
    const reel = reels[index];
    if (!reel) return;
    const defaultVariant =
      reel.variants.find((v) => /pet|jar/i.test(v.unitSize)) ?? reel.variants[0] ?? null;
    setSelectedVariantId(defaultVariant?.id ?? null);
    setAddedMsg(null);
    setIsPaused(false);
    setProgress(0);
    setActiveIndex(index);
  }

  function stepReel(delta: -1 | 1) {
    if (activeIndex === null || reels.length === 0) return;
    openReel((activeIndex + delta + reels.length) % reels.length);
  }

  useEffect(() => {
    if (activeIndex === null) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setActiveIndex(null);
      } else if (event.key === "ArrowLeft") {
        setActiveIndex((prev) => {
          if (prev === null) return null;
          const nextIdx = (prev - 1 + reels.length) % reels.length;
          const nextReel = reels[nextIdx];
          const dv =
            nextReel?.variants.find((v) => /pet|jar/i.test(v.unitSize)) ??
            nextReel?.variants[0] ??
            null;
          setSelectedVariantId(dv?.id ?? null);
          setAddedMsg(null);
          setIsPaused(false);
          setProgress(0);
          return nextIdx;
        });
      } else if (event.key === "ArrowRight") {
        setActiveIndex((prev) => {
          if (prev === null) return null;
          const nextIdx = (prev + 1) % reels.length;
          const nextReel = reels[nextIdx];
          const dv =
            nextReel?.variants.find((v) => /pet|jar/i.test(v.unitSize)) ??
            nextReel?.variants[0] ??
            null;
          setSelectedVariantId(dv?.id ?? null);
          setAddedMsg(null);
          setIsPaused(false);
          setProgress(0);
          return nextIdx;
        });
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeIndex, reels]);

  useEffect(() => {
    const el = trackRef.current;
    if (!el || reels.length === 0) return;
    const setWidth = el.scrollWidth / 3;
    if (setWidth > 0) {
      el.scrollTo({ left: setWidth, behavior: "instant" as ScrollBehavior });
    }
    return () => {
      if (scrollRafRef.current !== null) {
        window.cancelAnimationFrame(scrollRafRef.current);
      }
    };
  }, [reels.length]);

  function handleTrackScroll() {
    if (scrollRafRef.current !== null) return;
    scrollRafRef.current = window.requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const el = trackRef.current;
      if (!el || reels.length === 0) return;
      const setWidth = el.scrollWidth / 3;
      if (setWidth <= 0) return;
      if (el.scrollLeft <= setWidth * 0.15) {
        el.scrollTo({ left: el.scrollLeft + setWidth, behavior: "instant" as ScrollBehavior });
      } else if (el.scrollLeft >= setWidth * 1.85) {
        el.scrollTo({ left: el.scrollLeft - setWidth, behavior: "instant" as ScrollBehavior });
      }
    });
  }

  function scrollTrack(direction: -1 | 1) {
    const el = trackRef.current;
    if (!el) return;
    const setWidth = el.scrollWidth / 3;
    if (setWidth > 0) {
      if (direction === -1 && el.scrollLeft <= setWidth * 0.35) {
        el.scrollTo({ left: el.scrollLeft + setWidth, behavior: "instant" as ScrollBehavior });
      } else if (direction === 1 && el.scrollLeft >= setWidth * 1.65) {
        el.scrollTo({ left: el.scrollLeft - setWidth, behavior: "instant" as ScrollBehavior });
      }
    }
    el.scrollBy({ left: direction * 320, behavior: "smooth" });
  }

  function togglePlay() {
    const vid = videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play();
      setIsPaused(false);
    } else {
      vid.pause();
      setIsPaused(true);
    }
  }

  function toggleMute() {
    const vid = videoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setIsMuted(vid.muted);
  }

  async function shareReel(reel: ReelCardItem) {
    const url = `${window.location.origin}/product/${reel.productId}`;
    try {
      if (navigator.share) {
        await navigator.share({ title: reel.fullName, url });
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(url);
      }
    } catch {
      // Ignore cancelled share dialog
    }
  }

  async function quickAdd(productId: number, variantId: number | null) {
    setAddingId(productId);
    setAddedMsg(null);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "add", productId, variantId, quantity: 1 }),
      });
      if (res.ok) {
        setAddedMsg("Added to Cart ✓");
      }
    } finally {
      setAddingId(null);
    }
  }

  const prevReel =
    activeIndex !== null && reels.length > 1
      ? reels[(activeIndex - 1 + reels.length) % reels.length] ?? null
      : null;
  const nextReel =
    activeIndex !== null && reels.length > 1
      ? reels[(activeIndex + 1) % reels.length] ?? null
      : null;

  const activeVariant =
    activeReel?.variants.find((v) => v.id === selectedVariantId) ??
    activeReel?.variants[0] ??
    null;
  const displayPrice = activeVariant?.price ?? activeReel?.price ?? 0;
  const displayOrigPrice = activeVariant?.originalPrice ?? activeReel?.originalPrice ?? 0;
  const displayDiscount =
    displayOrigPrice > displayPrice
      ? Math.round(((displayOrigPrice - displayPrice) / displayOrigPrice) * 100)
      : 0;
  const displayImageSrc = activeVariant?.imageSrc ?? activeReel?.imageSrc ?? "";
  const whyChips = activeReel ? buildWhyChips(activeReel.whyLoveIt) : DEFAULT_WHY_CHIPS;

  return (
    <>
      <div className="reels-slider-wrapper">
        <button
          type="button"
          className="reels-nav-btn reels-nav-prev"
          id="customerReelsPrevBtn"
          aria-label="Previous Reels"
          onClick={() => scrollTrack(-1)}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>

        <div className="reels-track-container" ref={trackRef} onScroll={handleTrackScroll}>
          <div className="reels-track" id="customerReelsTrack">
            {[0, 1, 2].map((copyIdx) =>
              reels.map((reel, idx) => (
                <div
                  className="reel-card"
                  key={`${copyIdx}-${reel.id}`}
                  role="button"
                  tabIndex={copyIdx === 1 ? 0 : -1}
                  aria-hidden={copyIdx !== 1 ? true : undefined}
                  onClick={() => openReel(idx)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openReel(idx);
                    }
                  }}
                >
                  <div className="reel-media">
                    {reel.posterSrc && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={reel.posterSrc}
                        alt={reel.name}
                        className="reel-loop-poster"
                        loading={copyIdx === 1 && idx < 4 ? "eager" : "lazy"}
                        width={280}
                        height={500}
                      />
                    )}

                    <LazyReelVideo
                      src={reel.loopVideoSrc}
                      poster={reel.posterSrc}
                      eager={copyIdx === 1 && idx < 4}
                      pausedByModal={activeIndex !== null}
                    />

                    <div className="reel-play-badge">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                        <polygon points="5 3 19 12 5 21 5 3" />
                      </svg>
                      <span>Watch Reel</span>
                    </div>

                    <div className="reel-product-pill">
                      <Image
                        src={reel.imageSrc}
                        alt={reel.name}
                        className="reel-prod-thumb"
                        width={40}
                        height={40}
                        loading="lazy"
                      />
                      <div className="reel-prod-info">
                        <h5 className="reel-prod-title">{reel.name}</h5>
                        <div className="reel-prod-pricing">
                          <span className="reel-prod-price">₹{reel.price.toFixed(0)}</span>
                          {reel.originalPrice > reel.price && (
                            <span className="reel-prod-orig">₹{reel.originalPrice.toFixed(0)}</span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )),
            )}
          </div>
        </div>

        <button
          type="button"
          className="reels-nav-btn reels-nav-next"
          id="customerReelsNextBtn"
          aria-label="Next Reels"
          onClick={() => scrollTrack(1)}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </button>
      </div>

      {activeReel &&
        activeIndex !== null &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="pureera-reel-modal active"
            role="dialog"
            aria-modal="true"
            aria-label={`${activeReel.creator} — ${activeReel.fullName}`}
            style={{ zIndex: 999999999 }}
          >
          <div className="reel-modal-backdrop" onClick={() => setActiveIndex(null)} />

          <button
            type="button"
            className="reel-modal-fixed-close-btn"
            aria-label="Close modal"
            onClick={() => setActiveIndex(null)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>

          {reels.length > 1 && (
            <>
              <button
                type="button"
                className="reel-outer-nav-btn nav-prev"
                aria-label="Previous Reel"
                onClick={() => stepReel(-1)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="15 18 9 12 15 6" />
                </svg>
              </button>
              <button
                type="button"
                className="reel-outer-nav-btn nav-next"
                aria-label="Next Reel"
                onClick={() => stepReel(1)}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </>
          )}

          <div className="reel-modal-stage">
            {prevReel && (
              <div
                className="reel-bg-card"
                role="button"
                tabIndex={0}
                aria-label={`Play ${prevReel.name}`}
                onClick={() => stepReel(-1)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    stepReel(-1);
                  }
                }}
              >
                <video
                  className="reel-bg-vid"
                  src={prevReel.loopVideoSrc}
                  poster={prevReel.posterSrc || undefined}
                  muted
                  loop
                  playsInline
                  autoPlay
                />
                <div className="reel-bg-overlay" />
                <div className="reel-bg-prod-pill">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={prevReel.imageSrc} alt={prevReel.name} className="reel-bg-prod-thumb" />
                  <div className="reel-bg-prod-info">
                    <span className="reel-bg-prod-title">{prevReel.name}</span>
                    <span className="reel-bg-prod-price">₹{prevReel.price.toFixed(0)}</span>
                  </div>
                </div>
              </div>
            )}

            <div className="reel-modal-container" onClick={(e) => e.stopPropagation()}>
              <div className="reel-modal-video-col" onClick={togglePlay}>
                <div className="reel-modal-progress-bar">
                  <div className="reel-progress-fill" style={{ width: `${progress}%` }} />
                </div>

                <Link
                  href="/cart"
                  className="reel-modal-top-cart"
                  aria-label="Go to Cart"
                  onClick={(e) => e.stopPropagation()}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <circle cx="9" cy="21" r="1" />
                    <circle cx="20" cy="21" r="1" />
                    <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
                  </svg>
                </Link>

                <video
                  id="reelModalVideo"
                  ref={videoRef}
                  key={activeReel.fullVideoSrc}
                  src={activeReel.fullVideoSrc}
                  poster={activeReel.posterSrc || undefined}
                  autoPlay
                  loop
                  playsInline
                  muted={isMuted}
                  onTimeUpdate={(e) => {
                    const vid = e.currentTarget;
                    if (vid.duration > 0) {
                      setProgress((vid.currentTime / vid.duration) * 100);
                    }
                  }}
                />

                <div className="reel-modal-bottom-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="reel-modal-icon-btn"
                    aria-label={isPaused ? "Play video" : "Pause video"}
                    onClick={togglePlay}
                  >
                    {isPaused ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                        <polygon points="5 3 19 12 5 21 5 3" />
                      </svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                        <rect x="6" y="4" width="4" height="16" />
                        <rect x="14" y="4" width="4" height="16" />
                      </svg>
                    )}
                  </button>
                  <button
                    type="button"
                    className="reel-modal-icon-btn"
                    aria-label="Share product"
                    onClick={() => void shareReel(activeReel)}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                      <polyline points="16 6 12 2 8 6" />
                      <line x1="12" y1="2" x2="12" y2="15" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    className="reel-modal-icon-btn"
                    aria-label={isMuted ? "Unmute video" : "Mute video"}
                    onClick={toggleMute}
                  >
                    {isMuted ? (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                        <line x1="23" y1="9" x2="17" y2="15" />
                        <line x1="17" y1="9" x2="23" y2="15" />
                      </svg>
                    ) : (
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                        <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                        <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="reel-modal-product-col">
                <div className="modal-product-header-split">
                  <Link href={`/product/${activeReel.productId}`} className="modal-product-img-wrap">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={displayImageSrc}
                      alt={activeReel.fullName}
                      className="modal-product-main-img"
                    />
                  </Link>

                  <div className="modal-product-info-col">
                    <div className="modal-product-title-row">
                      <Link href={`/product/${activeReel.productId}`} className="modal-product-title">
                        {activeReel.fullName}
                      </Link>
                    </div>
                    <div className="modal-product-price-row">
                      <span className="modal-price-current">₹{displayPrice.toFixed(0)}</span>
                      {displayOrigPrice > displayPrice && (
                        <span className="modal-price-orig">₹{displayOrigPrice.toFixed(0)}</span>
                      )}
                      {displayDiscount > 0 && (
                        <span className="modal-discount-badge">{displayDiscount}% off</span>
                      )}
                    </div>
                  </div>
                </div>

                {activeVariant && (
                  <div className="modal-product-size-section">
                    <div className="modal-size-title">SIZE</div>
                    <div className="modal-size-pills">
                      <button type="button" className="modal-size-pill active">
                        {activeVariant.unitSize}
                      </button>
                    </div>
                  </div>
                )}

                <div className="modal-product-why-section">
                  <h4 className="modal-why-title">Why Choose Pure Era {activeReel.name}?</h4>
                  <p className="modal-why-desc">{activeReel.description}</p>
                  <div className="modal-why-chips">
                    {whyChips.map((chip) => (
                      <span className="modal-why-chip" key={chip}>
                        ✓ {chip}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="modal-product-action-row">
                  <button
                    type="button"
                    className="modal-add-to-cart-btn"
                    disabled={addingId === activeReel.productId}
                    onClick={() => void quickAdd(activeReel.productId, activeVariant?.id ?? null)}
                  >
                    {addingId === activeReel.productId ? "Adding…" : addedMsg ?? "Add to Cart"}
                  </button>
                </div>
              </div>
            </div>

            {nextReel && (
              <div
                className="reel-bg-card"
                role="button"
                tabIndex={0}
                aria-label={`Play ${nextReel.name}`}
                onClick={() => stepReel(1)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    stepReel(1);
                  }
                }}
              >
                <video
                  className="reel-bg-vid"
                  src={nextReel.loopVideoSrc}
                  poster={nextReel.posterSrc || undefined}
                  muted
                  loop
                  playsInline
                  autoPlay
                />
                <div className="reel-bg-overlay" />
                <div className="reel-bg-prod-pill">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={nextReel.imageSrc} alt={nextReel.name} className="reel-bg-prod-thumb" />
                  <div className="reel-bg-prod-info">
                    <span className="reel-bg-prod-title">{nextReel.name}</span>
                    <span className="reel-bg-prod-price">₹{nextReel.price.toFixed(0)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div
            style={{
              position: "fixed",
              bottom: "14px",
              left: "50%",
              transform: "translateX(-50%)",
              color: "rgba(255,255,255,0.7)",
              fontSize: "12px",
              zIndex: 10,
              pointerEvents: "none",
            }}
          >
            powered by Pure Era
          </div>
        </div>,
          document.body,
        )}
    </>
  );
}
