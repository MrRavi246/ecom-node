"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { matchProductByHint, type MatchableProduct } from "@/lib/product-matching";

interface HeroSlide {
  id: number;
  productId: number;
  flavor: string;
  titleLine1: string;
  titleLine2: string;
  canImage: string;
  accentColor: string;
  textColor: string;
  ingredients: string[];
}

const SLIDES: HeroSlide[] = [
  {
    id: 1,
    productId: 1,
    flavor: "Red Chilli Flakes",
    titleLine1: "RED CHILLI",
    titleLine2: "FLAKES",
    canImage: "/assets/images/hero%20img/1.webp",
    accentColor: "#cd0d02",
    textColor: "#cd0d02",
    ingredients: [
      "/assets/images/hero_ingredients/red_chilli_1.webp",
      "/assets/images/hero_ingredients/red_chilli_2.webp",
      "/assets/images/hero_ingredients/red_chilli_3.webp",
      "/assets/images/hero_ingredients/red_chilli_4.webp",
      "/assets/images/hero_ingredients/red_chilli_1.webp",
      "/assets/images/hero_ingredients/red_chilli_2.webp",
    ],
  },
  {
    id: 2,
    productId: 2,
    flavor: "Oregano Seasoning",
    titleLine1: "OREGANO",
    titleLine2: "HERBS",
    canImage: "/assets/images/hero%20img/2.webp",
    accentColor: "#00b762",
    textColor: "#4F5C0D",
    ingredients: [
      "/assets/images/hero_ingredients/oregano_1.webp",
      "/assets/images/hero_ingredients/oregano_2.webp",
      "/assets/images/hero_ingredients/oregano_3.webp",
      "/assets/images/hero_ingredients/oregano_1.webp",
      "/assets/images/hero_ingredients/oregano_2.webp",
      "/assets/images/hero_ingredients/oregano_3.webp",
    ],
  },
  {
    id: 3,
    productId: 8,
    flavor: "Mix Herbs Seasoning",
    titleLine1: "MIX HERBS",
    titleLine2: "",
    canImage: "/assets/images/hero%20img/3.webp",
    accentColor: "#2E7D32",
    textColor: "#2E7D32",
    ingredients: [
      "/assets/images/hero_ingredients/mix_herbs_1.webp",
      "/assets/images/hero_ingredients/mix_herbs_2.webp",
      "/assets/images/hero_ingredients/mix_herbs_3.webp",
      "/assets/images/hero_ingredients/mix_herbs_4.webp",
      "/assets/images/hero_ingredients/mix_herbs_1.webp",
      "/assets/images/hero_ingredients/mix_herbs_2.webp",
    ],
  },
  {
    id: 4,
    productId: 3,
    flavor: "Pizza Blend",
    titleLine1: "PIZZA",
    titleLine2: "BLEND",
    canImage: "/assets/images/hero%20img/4.webp",
    accentColor: "#D32F2F",
    textColor: "#D32F2F",
    ingredients: [
      "/assets/images/hero_ingredients/pizza_blend%20(1).webp",
      "/assets/images/hero_ingredients/pizza_blend%20(2).webp",
      "/assets/images/hero_ingredients/pizza_blend%20(3).webp",
      "/assets/images/hero_ingredients/pizza_blend%20(4).webp",
      "/assets/images/hero_ingredients/pizza_blend%20(1).webp",
      "/assets/images/hero_ingredients/pizza_blend%20(2).webp",
    ],
  },
  {
    id: 5,
    productId: 7,
    flavor: "Peri Peri Seasoning",
    titleLine1: "PERI PERI",
    titleLine2: "",
    canImage: "/assets/images/hero%20img/5.webp",
    accentColor: "#E65100",
    textColor: "#E65100",
    ingredients: [
      "/assets/images/hero_ingredients/peri_peri_1.webp",
      "/assets/images/hero_ingredients/peri_peri_2.webp",
      "/assets/images/hero_ingredients/peri_peri_3.webp",
      "/assets/images/hero_ingredients/peri_peri_4.webp",
      "/assets/images/hero_ingredients/peri_peri_1.webp",
      "/assets/images/hero_ingredients/peri_peri_2.webp",
    ],
  },
  {
    id: 6,
    productId: 5,
    flavor: "Sri Lankan Cinnamon",
    titleLine1: "CINNAMON",
    titleLine2: "POWDER",
    canImage: "/assets/images/hero%20img/6.webp",
    accentColor: "#8D4E2A",
    textColor: "#8D4E2A",
    ingredients: [
      "/assets/images/hero_ingredients/cinnamon_powder_1.webp",
      "/assets/images/hero_ingredients/cinnamon_powder_2.webp",
      "/assets/images/hero_ingredients/cinnamon_powder_3.webp",
      "/assets/images/hero_ingredients/cinnamon_powder_1.webp",
      "/assets/images/hero_ingredients/cinnamon_powder_2.webp",
      "/assets/images/hero_ingredients/cinnamon_powder_3.webp",
    ],
  },
  {
    id: 7,
    productId: 4,
    flavor: "Sab Ka Baap Masala",
    titleLine1: "SAB KA",
    titleLine2: "BAAP",
    canImage: "/assets/images/hero%20img/7.webp",
    accentColor: "#D49A26",
    textColor: "#D49A26",
    ingredients: [
      "/assets/images/hero_ingredients/sab_ka_baap_masala_1.webp",
      "/assets/images/hero_ingredients/sab_ka_baap_masala_2.webp",
      "/assets/images/hero_ingredients/sab_ka_baap_masala_3.webp",
      "/assets/images/hero_ingredients/sab_ka_baap_masala_4.webp",
      "/assets/images/hero_ingredients/sab_ka_baap_masala_5.webp",
      "/assets/images/hero_ingredients/sab_ka_baap_masala_1.webp",
    ],
  },
  {
    id: 8,
    productId: 9,
    flavor: "Onion Powder",
    titleLine1: "ONION",
    titleLine2: "POWDER",
    canImage: "/assets/images/hero%20img/8.webp",
    accentColor: "#880E4F",
    textColor: "#880E4F",
    ingredients: [
      "/assets/images/hero_ingredients/onion_powder_1.webp",
      "/assets/images/hero_ingredients/onion_powder_2.webp",
      "/assets/images/hero_ingredients/onion_powder_3.webp",
      "/assets/images/hero_ingredients/onion_powder_1.webp",
      "/assets/images/hero_ingredients/onion_powder_2.webp",
      "/assets/images/hero_ingredients/onion_powder_3.webp",
    ],
  },
  {
    id: 9,
    productId: 6,
    flavor: "Garlic Powder",
    titleLine1: "GARLIC",
    titleLine2: "POWDER",
    canImage: "/assets/images/hero%20img/9.webp",
    accentColor: "#6D4C41",
    textColor: "#682002",
    ingredients: [
      "/assets/images/hero_ingredients/garlic_powder_1.webp",
      "/assets/images/hero_ingredients/garlic_powder_2.webp",
      "/assets/images/hero_ingredients/garlic_powder_3.webp",
      "/assets/images/hero_ingredients/garlic_powder_4.webp",
      "/assets/images/hero_ingredients/garlic_powder_1.webp",
      "/assets/images/hero_ingredients/garlic_powder_2.webp",
    ],
  },
  {
    id: 10,
    productId: 10,
    flavor: "Onion Flakes",
    titleLine1: "ONION",
    titleLine2: "FLAKES",
    canImage: "/assets/images/hero%20img/12.webp",
    accentColor: "#790A43",
    textColor: "#790A43",
    ingredients: [
      "/assets/images/hero_ingredients/onion_flakes_1.webp",
      "/assets/images/hero_ingredients/onion_flakes_2.webp",
      "/assets/images/hero_ingredients/onion_flakes_3.webp",
      "/assets/images/hero_ingredients/onion_flakes_4.webp",
      "/assets/images/hero_ingredients/onion_flakes_5.webp",
      "/assets/images/hero_ingredients/onion_flakes_1.webp",
    ],
  },
  {
    id: 11,
    productId: 11,
    flavor: "Garlic Flakes",
    titleLine1: "GARLIC",
    titleLine2: "FLAKES",
    canImage: "/assets/images/hero%20img/13.webp",
    accentColor: "#F57F17",
    textColor: "#ce611d",
    ingredients: [
      "/assets/images/hero_ingredients/garlic_flakes_1.webp",
      "/assets/images/hero_ingredients/garlic_flakes_2.webp",
      "/assets/images/hero_ingredients/garlic_flakes_3.webp",
      "/assets/images/hero_ingredients/garlic_flakes_4.webp",
      "/assets/images/hero_ingredients/garlic_flakes_1.webp",
      "/assets/images/hero_ingredients/garlic_flakes_2.webp",
    ],
  },
];

export function HeroSlider({ products = [] }: { products?: MatchableProduct[] }) {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    let timer: number | undefined;
    const start = () => {
      if (timer !== undefined) window.clearInterval(timer);
      timer = window.setInterval(() => {
        if (!document.hidden) {
          setActiveIndex((prev) => (prev + 1) % SLIDES.length);
        }
      }, 5500);
    };
    const onVisibility = () => {
      if (document.hidden && timer !== undefined) {
        window.clearInterval(timer);
        timer = undefined;
      } else if (!document.hidden && timer === undefined) {
        start();
      }
    };
    start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      if (timer !== undefined) window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      event.preventDefault();
      setActiveIndex((prev) =>
        event.key === "ArrowRight"
          ? (prev + 1) % SLIDES.length
          : (prev - 1 + SLIDES.length) % SLIDES.length,
      );
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <section className="hero-slider" id="hero-slider">
      <div id="slider-container">
        {SLIDES.map((slide, idx) => {
          const isActive = idx === activeIndex;
          const matchedProduct = matchProductByHint(products, slide.flavor, slide.canImage);
          const targetProductId = matchedProduct?.id ?? slide.productId;
          return (
            <div
              key={slide.id}
              className={`slide${isActive ? " active" : ""}`}
              data-index={idx}
              data-accent={slide.accentColor}
            >
              <div className="slide-title-bg" style={{ color: slide.textColor }}>
                <span className="title-line">{slide.titleLine1}</span>
                {slide.titleLine2 && <span className="title-line">{slide.titleLine2}</span>}
              </div>

              <div className="slide-can-container">
                <Link href={`/product/${targetProductId}`} aria-label={`Pure Era ${slide.flavor}`}>
                  <Image
                    src={slide.canImage}
                    alt={`Pure Era ${slide.flavor}`}
                    width={520}
                    height={620}
                    priority={idx === 0}
                    fetchPriority={idx === 0 ? "high" : undefined}
                    loading={idx === 0 ? undefined : "lazy"}
                    sizes="(max-width: 700px) 70vw, 520px"
                  />
                </Link>
              </div>

              {slide.ingredients.map((src, ingIdx) => (
                <div className={`fruit-decoration fruit-deco-${ingIdx + 1}`} key={ingIdx}>
                  <Image
                    src={src}
                    alt=""
                    width={120}
                    height={120}
                    sizes="120px"
                    loading={idx === 0 && ingIdx < 3 ? "eager" : "lazy"}
                  />
                </div>
              ))}
            </div>
          );
        })}
      </div>

      <div className="slider-dots" id="slider-dots">
        {SLIDES.map((slide, idx) => (
          <button
            key={slide.id}
            type="button"
            className={`slider-dot${idx === activeIndex ? " active" : ""}`}
            aria-label={`Go to slide ${idx + 1}: ${slide.flavor}`}
            data-index={idx}
            onClick={() => setActiveIndex(idx)}
          />
        ))}
      </div>
    </section>
  );
}
