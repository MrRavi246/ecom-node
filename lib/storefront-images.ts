export function storefrontImagePath(value: string | null | undefined): string {
  if (!value?.trim()) return "/assets/images/hero%20img/1.webp";

  const candidate = value.trim();
  if (/^https?:\/\/pureera\.co\.in\//i.test(candidate)) {
    return candidate.replace(/^http:/i, "https:");
  }
  if (/^https?:\/\//i.test(candidate)) {
    return "/assets/images/hero%20img/1.webp";
  }

  const normalized = candidate.replace(/^\/+/, "");
  const path = normalized
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");
  return normalized.startsWith("assets/") ? `/${path}` : `/media/${path}`;
}

export function absoluteStorefrontImageUrl(value: string | null | undefined): string {
  const image = storefrontImagePath(value);
  return image.startsWith("http") ? image : `https://pureera.co.in${image}`;
}

export function assetPath(value: string): string {
  return `/${value
    .replace(/^\/+/, "")
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/")}`;
}

