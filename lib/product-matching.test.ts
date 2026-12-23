import { describe, expect, it } from "vitest";
import { matchProductByHint } from "./product-matching";

const CATALOG = [
  { id: 1, name: "Red Chilli Flakes (Authentic Crushed Red Flakes)", image: "assets/images/hero img/1.webp" },
  { id: 2, name: "Oregano Herbs (Aromatic Mediterranean Herb)", image: "assets/images/hero img/2.webp" },
  { id: 3, name: "Pizza & Pasta Seasoning (Signature Italian Blend)", image: "assets/images/hero img/4.webp" },
  { id: 4, name: "Sab Ka Baap Masala (Ultimate All-in-One Spice)", image: "assets/images/hero img/7.webp" },
  { id: 5, name: "Ceylon Cinnamon Powder (Pure Sweet Bark)", image: "assets/images/hero img/6.webp" },
  { id: 6, name: "Garlic Powder (Pure Farm Fresh Garlic)", image: "assets/images/hero img/9.webp" },
  { id: 7, name: "Peri Peri Seasoning (Fiery & Tangy Gourmet Blend)", image: "assets/images/hero img/5.webp" },
  { id: 8, name: "Mix Herbs Seasoning (Garden Fresh Mediterranean Blend)", image: "assets/images/hero img/3.webp" },
  { id: 9, name: "Onion Powder (Pure Farm Fresh Dehydrated)", image: "assets/images/hero img/8.webp" },
  { id: 10, name: "Onion Flakes (Sun-Dried Golden Onion Flakes)", image: "assets/images/hero img/12.webp" },
  { id: 11, name: "Garlic Flakes (Golden Toasted Garlic Crunch)", image: "assets/images/hero img/13.webp" },
];

describe("matchProductByHint", () => {
  it("resolves every hero slide label and image path to its exact product ID", () => {
    expect(matchProductByHint(CATALOG, "Red Chilli Flakes", "/assets/images/hero%20img/1.webp")?.id).toBe(1);
    expect(matchProductByHint(CATALOG, "Oregano Seasoning", "/assets/images/hero%20img/2.webp")?.id).toBe(2);
    expect(matchProductByHint(CATALOG, "Mix Herbs Seasoning", "/assets/images/hero%20img/3.webp")?.id).toBe(8);
    expect(matchProductByHint(CATALOG, "Pizza Blend", "/assets/images/hero%20img/4.webp")?.id).toBe(3);
    expect(matchProductByHint(CATALOG, "Peri Peri Seasoning", "/assets/images/hero%20img/5.webp")?.id).toBe(7);
    expect(matchProductByHint(CATALOG, "Sri Lankan Cinnamon", "/assets/images/hero%20img/6.webp")?.id).toBe(5);
    expect(matchProductByHint(CATALOG, "Sab Ka Baap Masala", "/assets/images/hero%20img/7.webp")?.id).toBe(4);
    expect(matchProductByHint(CATALOG, "Onion Powder", "/assets/images/hero%20img/8.webp")?.id).toBe(9);
    expect(matchProductByHint(CATALOG, "Garlic Powder", "/assets/images/hero%20img/9.webp")?.id).toBe(6);
    expect(matchProductByHint(CATALOG, "Onion Flakes", "/assets/images/hero%20img/12.webp")?.id).toBe(10);
    expect(matchProductByHint(CATALOG, "Garlic Flakes", "/assets/images/hero%20img/13.webp")?.id).toBe(11);
  });

  it("distinguishes powder vs flakes and matches blog/sachet aliases without confusion", () => {
    expect(matchProductByHint(CATALOG, "Garlic Powder")?.id).toBe(6);
    expect(matchProductByHint(CATALOG, "Garlic Flakes")?.id).toBe(11);
    expect(matchProductByHint(CATALOG, "Onion Powder")?.id).toBe(9);
    expect(matchProductByHint(CATALOG, "Onion Flakes")?.id).toBe(10);
    expect(matchProductByHint(CATALOG, "Mixed Herbs")?.id).toBe(8);
    expect(matchProductByHint(CATALOG, "Ceylon Cinnamon")?.id).toBe(5);
    expect(matchProductByHint(CATALOG, "Pizza Blend Seasoning")?.id).toBe(3);
    expect(matchProductByHint(CATALOG, "Sab Ka Bap")?.id).toBe(4);
  });

  it("returns undefined for unrelated generic strings", () => {
    expect(matchProductByHint(CATALOG, "Organic Spice Gift Jar")).toBeUndefined();
    expect(matchProductByHint([], "Garlic Powder")).toBeUndefined();
  });
});
