"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, type MouseEvent } from "react";
import { storefrontImagePath } from "@/lib/storefront-images";

export function ProductCardImage({
  href,
  name,
  mainImage,
  galleryImages = [],
}: {
  href: string;
  name: string;
  mainImage: string;
  galleryImages?: string[];
}) {
  const images = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = [];
    for (const raw of [mainImage, ...galleryImages]) {
      const trimmed = raw?.trim();
      if (!trimmed) continue;
      const normalized = storefrontImagePath(trimmed);
      if (seen.has(normalized)) continue;
      seen.add(normalized);
      list.push(trimmed);
    }
    return list.length > 0 ? list : [mainImage];
  }, [galleryImages, mainImage]);

  const [index, setIndex] = useState(0);
  const safeIndex = index < images.length ? index : 0;
  const activeSrc = images[safeIndex] ?? mainImage;

  function step(delta: number, event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIndex((current) => (current + delta + images.length) % images.length);
  }

  function selectIndex(nextIndex: number, event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setIndex(nextIndex);
  }

  return (
    <>
      <Link href={href} aria-label={name}>
        <Image
          src={storefrontImagePath(activeSrc)}
          alt={`Pure Era ${name}`}
          width={280}
          height={280}
          loading="lazy"
          decoding="async"
          sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 280px"
        />
      </Link>
      {images.length > 1 && (
        <>
          <button
            type="button"
            aria-label={`Previous ${name} image`}
            onClick={(event) => step(-1, event)}
            style={{
              position: "absolute",
              left: "8px",
              top: "50%",
              transform: "translateY(-50%)",
              zIndex: 3,
              width: "28px",
              height: "28px",
              borderRadius: "999px",
              border: "1px solid rgba(15, 23, 42, 0.12)",
              background: "rgba(255, 255, 255, 0.9)",
              color: "#1e293b",
              fontSize: "16px",
              lineHeight: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            ‹
          </button>
          <button
            type="button"
            aria-label={`Next ${name} image`}
            onClick={(event) => step(1, event)}
            style={{
              position: "absolute",
              right: "8px",
              top: "50%",
              transform: "translateY(-50%)",
              zIndex: 3,
              width: "28px",
              height: "28px",
              borderRadius: "999px",
              border: "1px solid rgba(15, 23, 42, 0.12)",
              background: "rgba(255, 255, 255, 0.9)",
              color: "#1e293b",
              fontSize: "16px",
              lineHeight: 1,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            ›
          </button>
          <div
            style={{
              position: "absolute",
              bottom: "8px",
              left: "50%",
              transform: "translateX(-50%)",
              zIndex: 3,
              display: "flex",
              gap: "5px",
              padding: "4px 8px",
              borderRadius: "999px",
              background: "rgba(255, 255, 255, 0.88)",
              boxShadow: "0 1px 4px rgba(0,0,0,0.08)",
            }}
          >
            {images.map((img, idx) => (
              <button
                key={`${img}-${idx}`}
                type="button"
                aria-label={`Show image ${idx + 1} of ${images.length}`}
                aria-current={idx === safeIndex ? "true" : undefined}
                onClick={(event) => selectIndex(idx, event)}
                style={{
                  width: idx === safeIndex ? "14px" : "6px",
                  height: "6px",
                  padding: 0,
                  border: "none",
                  borderRadius: "999px",
                  background: idx === safeIndex ? "#2e6930" : "#cbd5e1",
                  cursor: "pointer",
                  transition: "width 0.15s ease, background-color 0.15s ease",
                }}
              />
            ))}
          </div>
        </>
      )}
    </>
  );
}
