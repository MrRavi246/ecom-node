import { describe, expect, it } from "vitest";
import imageLoader from "./image-loader";

describe("storefront image loader", () => {
  it("serves static assets through the local optimizer", () => {
    expect(
      imageLoader({
        src: "/assets/images/hero%20img/1.webp",
        width: 640,
        quality: 75,
      }),
    ).toBe("/media/assets/images/hero%20img/1.webp?w=640&q=75");
  });

  it("maps existing Pure Era image URLs to local assets", () => {
    expect(
      imageLoader({
        src: "https://pureera.co.in/assets/images/product.webp",
        width: 560,
        quality: 80,
      }),
    ).toBe("/media/assets/images/product.webp?w=560&q=80");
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
