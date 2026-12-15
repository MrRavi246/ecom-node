import { describe, expect, it } from "vitest";
import imageLoader from "./image-loader";

describe("storefront image loader", () => {
  it("serves static assets directly from public assets", () => {
    expect(
      imageLoader({
        src: "/assets/images/hero%20img/1.webp",
        width: 640,
        quality: 75,
      }),
    ).toBe("/assets/images/hero%20img/1.webp");
  });

  it("maps existing Pure Era image URLs to local assets", () => {
    expect(
      imageLoader({
        src: "https://pureera.co.in/assets/images/product.webp",
        width: 560,
        quality: 80,
      }),
    ).toBe("/assets/images/product.webp");
  });

  it("preserves upload paths under the media root", () => {
    expect(
      imageLoader({
        src: "/media/uploads/products/item.webp",
        width: 400,
      }),
    ).toBe("/media/uploads/products/item.webp?w=400&q=75");
  });

  it("rejects image paths that escape the approved root", () => {
    expect(() =>
      imageLoader({
        src: "/assets/images/%2e%2e/config/database.php",
        width: 640,
      }),
    ).toThrow("Invalid storefront image path");
  });

  it("rejects external image hosts", () => {
    expect(() =>
      imageLoader({
        src: "https://example.com/image.webp",
        width: 640,
      }),
    ).toThrow("Unsupported storefront image host");
  });
});
