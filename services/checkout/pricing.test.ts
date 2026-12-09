import { describe, expect, it } from "vitest";
import {
  calculateCartPricing,
  getPetJarDiscountPercentage,
  type CatalogProduct,
} from "./pricing";

const garlic: CatalogProduct = {
  id: 1,
  name: "Garlic Flakes",
  category: "Spices",
  pricePaise: 10000,
  imagePath: "/garlic.webp",
  stockStatus: "In_Stock",
  unitSizes: "100g",
  variants: [{ id: 11, unitSize: "500g PET Jar", pricePaise: 10000, imagePath: "" }],
};

describe("server cart pricing", () => {
  it("applies the PHP PET-jar bulk tiers to the trusted database price", () => {
    expect(getPetJarDiscountPercentage("Garlic Flakes", "500g PET Jar", 2)).toBe(15);
    expect(getPetJarDiscountPercentage("Garlic Flakes", "500g PET Jar", 3)).toBe(20);
    expect(getPetJarDiscountPercentage("Turmeric", "500g PET Jar", 5)).toBe(30);
    expect(getPetJarDiscountPercentage("Turmeric", "500g pouch", 5)).toBe(0);

    const quote = calculateCartPricing(
      [{ productId: 1, variantId: 11, quantity: 2 }],
      [garlic],
    );
    expect(quote.items[0]?.unitPricePaise).toBe(8500);
    expect(quote.subtotalPaise).toBe(17000);
  });

  it("rejects unknown variants and invalid quantities instead of trusting browser prices", () => {
    expect(() =>
      calculateCartPricing([{ productId: 1, variantId: 99, quantity: 1 }], [garlic]),
    ).toThrow("selected product option is unavailable");
    expect(() =>
      calculateCartPricing([{ productId: 1, variantId: 11, quantity: 100 }], [garlic]),
    ).toThrow("Cart details are invalid");
  });
});
