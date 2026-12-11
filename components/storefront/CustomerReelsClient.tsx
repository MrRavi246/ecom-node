"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";

export interface ReelCardItem {
  id: number;
  productId: number;
  creator: string;
  tag: string;
  name: string;
  price: number;
  originalPrice: number;
  imageSrc: string;
  posterSrc: string;
  loopVideoSrc: string;
  fullVideoSrc: string;
}

export function CustomerReelsClient({ reels }: { reels: ReelCardItem[] }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [addedMsg, setAddedMsg] = useState<string | null>(null);

  function scrollTrack(direction: -1 | 1) {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: direction * 320, behavior: "smooth" });
  }

  async function quickAdd(productId: number) {
    setAddingId(productId);
    setAddedMsg(null);
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "add", productId, variantId: null, quantity: 1 }),
      });
      if (res.ok) {
        setAddedMsg("Added to cart!");
      }
    } finally {
      setAddingId(null);
    }
  }

  const activeReel = activeIndex !== null ? reels[activeIndex] ?? null : null;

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

        <div className="reels-track-container" ref={trackRef}>
          <div className="reels-track" id="customerReelsTrack">
            {reels.map((reel, idx) => (
              <div
                className="reel-card"
                key={reel.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  setAddedMsg(null);
                  setActiveIndex(idx);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setAddedMsg(null);
                    setActiveIndex(idx);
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
                      loading={idx < 4 ? "eager" : "lazy"}
                      width={280}
                      height={500}
                    />
                  )}

                  <video
                    className="reel-loop-vid"
                    src={reel.loopVideoSrc}
                    autoPlay
                    loop
                    muted
                    playsInline
                    preload={idx < 2 ? "auto" : "metadata"}
                    width={280}
                    height={500}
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
            ))}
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

      {activeReel && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeReel.creator} — ${activeReel.name}`}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            background: "rgba(10, 18, 14, 0.85)",
            backdropFilter: "blur(8px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
          }}
          onClick={() => setActiveIndex(null)}
        >
          <div
            style={{
              background: "#FFFFFF",
              borderRadius: "24px",
              maxWidth: "820px",
              width: "100%",
              overflow: "hidden",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              position: "relative",
              boxShadow: "0 24px 60px rgba(0,0,0,0.4)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              aria-label="Close modal"
              onClick={() => setActiveIndex(null)}
              style={{
                position: "absolute",
                top: "14px",
                right: "14px",
                zIndex: 10,
                width: "36px",
                height: "36px",
                borderRadius: "50%",
                border: "none",
                background: "rgba(0,0,0,0.65)",
                color: "#FFF",
                fontSize: "18px",
                cursor: "pointer",
              }}
            >
              ✕
            </button>

            <div style={{ background: "#1A241E", minHeight: "380px", display: "flex" }}>
              <video
                key={activeReel.fullVideoSrc}
                src={activeReel.fullVideoSrc}
                poster={activeReel.posterSrc || undefined}
                controls
                autoPlay
                playsInline
                style={{ width: "100%", maxHeight: "540px", objectFit: "cover" }}
              />
            </div>

            <div
              style={{
                padding: "28px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                gap: "16px",
              }}
            >
              <div>
                <span
                  style={{
                    color: "#00703C",
                    fontSize: "12px",
                    fontWeight: 800,
                    textTransform: "uppercase",
                    letterSpacing: "1px",
                  }}
                >
                  {activeReel.creator} · {activeReel.tag}
                </span>
                <h3 style={{ margin: "10px 0 12px", fontSize: "24px", color: "#1A241E" }}>
                  {activeReel.name}
                </h3>
                <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "16px" }}>
                  <span style={{ fontSize: "22px", fontWeight: 800, color: "#00703C" }}>
                    ₹{activeReel.price.toFixed(2)}
                  </span>
                  {activeReel.originalPrice > activeReel.price && (
                    <del style={{ color: "#94A3B8", fontSize: "15px" }}>
                      ₹{activeReel.originalPrice.toFixed(2)}
                    </del>
                  )}
                </div>
                <Image
                  src={activeReel.imageSrc}
                  alt={activeReel.name}
                  width={160}
                  height={160}
                  style={{ objectFit: "contain", borderRadius: "12px", background: "#FAF9F6" }}
                />
              </div>

              <div style={{ display: "grid", gap: "10px" }}>
                {addedMsg && (
                  <p style={{ color: "#00703C", fontWeight: 700, margin: 0 }}>{addedMsg}</p>
                )}
                <button
                  type="button"
                  className="btn-add-to-cart"
                  disabled={addingId === activeReel.productId}
                  onClick={() => void quickAdd(activeReel.productId)}
                  style={{ width: "100%" }}
                >
                  {addingId === activeReel.productId ? "Adding…" : "Add to Cart"}
                </button>
                <Link
                  href={`/product/${activeReel.productId}`}
                  className="btn-buy-now"
                  style={{ textAlign: "center", textDecoration: "none" }}
                >
                  View Product Details
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
