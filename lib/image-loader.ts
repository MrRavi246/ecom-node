import type { ImageLoaderProps } from "next/image";

type LoaderInput = Pick<ImageLoaderProps, "src" | "width" | "quality">;

export default function imageLoader({
  src,
  width,
  quality,
}: LoaderInput): string {
  let source = src;
  if (/^https?:\/\//i.test(source)) {
    const url = new URL(source);
    if (url.protocol !== "https:" || url.hostname !== "pureera.co.in") {
      throw new Error("Unsupported storefront image host");
    }
    source = url.pathname;
  }

  const relativePath = decodeURIComponent(
    source.startsWith("/media/")
      ? source.slice("/media/".length)
      : source.replace(/^\/+/, ""),
  );
  const segments = relativePath.split("/");
  if (
    !relativePath ||
    segments.some((segment) => !segment || segment === "." || segment === "..")
  ) {
    throw new Error("Invalid storefront image path");
  }

  const encodedPath = segments.map((segment) => encodeURIComponent(segment)).join("/");
  if (segments[0] === "assets" || segments[0] === "PureEra-CookBook") {
    return `/${encodedPath}`;
  }

  const params = new URLSearchParams({
    w: String(width),
    q: String(quality ?? 75),
  });
  return `/media/${encodedPath}?${params.toString()}`;
}
