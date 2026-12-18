import { realpath, readFile, stat } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { z } from "zod";
import { loadEnv } from "@/lib/env";

const allowedTypes: Record<string, string> = {
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const MAX_CACHE_BYTES = 32 * 1024 * 1024;

type CachedImage = {
  body: Buffer;
  contentType: string;
  size: number;
};

const transformedCache = new Map<string, CachedImage>();
let transformedCacheBytes = 0;

function getCachedImage(key: string): CachedImage | undefined {
  const hit = transformedCache.get(key);
  if (!hit) return undefined;
  transformedCache.delete(key);
  transformedCache.set(key, hit);
  return hit;
}

function setCachedImage(key: string, entry: CachedImage): void {
  if (entry.size > 4 * 1024 * 1024) return;
  const existing = transformedCache.get(key);
  if (existing) {
    transformedCacheBytes -= existing.size;
    transformedCache.delete(key);
  }
  while (transformedCacheBytes + entry.size > MAX_CACHE_BYTES && transformedCache.size > 0) {
    const oldestKey = transformedCache.keys().next().value;
    if (!oldestKey) break;
    const oldest = transformedCache.get(oldestKey);
    transformedCache.delete(oldestKey);
    if (oldest) transformedCacheBytes -= oldest.size;
  }
  transformedCache.set(key, entry);
  transformedCacheBytes += entry.size;
}
const imageTransformSchema = z.object({
  w: z.coerce.number().int().min(1).max(4096),
  q: z.coerce.number().int().min(1).max(100).default(75),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path: rawSegments } = await context.params;
  const segments = rawSegments.map((segment) => {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  });
  const extension = path.extname(segments.at(-1) ?? "").toLowerCase();
  const contentType = allowedTypes[extension];
  if (
    !contentType ||
    segments.some(
      (segment) =>
        !segment || segment === "." || segment === ".." || segment === "images_raw_backup",
    )
  ) {
    return new Response("Not found", { status: 404 });
  }

  const params = new URL(request.url).searchParams;
  const transformRequested = params.has("w") || params.has("q");
  const transform = transformRequested
    ? imageTransformSchema.safeParse({
        w: params.get("w"),
        q: params.get("q") ?? undefined,
      })
    : null;
  if (transform && !transform.success) {
    return new Response("Invalid image transform", { status: 400 });
  }

  const env = loadEnv();
  const publicRoot = path.resolve(/*turbopackIgnore: true*/ process.cwd(), "public");
  const staticAsset =
    segments[0] === "assets" || segments[0] === "PureEra-CookBook";
  const candidateRoots = staticAsset
    ? [publicRoot]
    : [
        env.UPLOAD_DIR
          ? path.resolve(/*turbopackIgnore: true*/ process.cwd(), env.UPLOAD_DIR)
          : path.resolve(/*turbopackIgnore: true*/ process.cwd(), "../php"),
        publicRoot,
      ];

  try {
    let target: string | null = null;
    for (const candidateRoot of candidateRoots) {
      try {
        const root = await realpath(candidateRoot);
        const resolved = await realpath(path.resolve(root, ...segments));
        if (resolved.startsWith(`${root}${path.sep}`)) {
          target = resolved;
          break;
        }
      } catch {
        // Try next candidate root
      }
    }
    if (!target) {
      return new Response("Not found", { status: 404 });
    }

    const fileInfo = await stat(target);
    if (!fileInfo.isFile()) return new Response("Not found", { status: 404 });
    if (fileInfo.size > MAX_FILE_BYTES) {
      return new Response("Image exceeds the delivery size limit", { status: 413 });
    }

    const bytes = await readFile(target);
    const canTransform = extension !== ".svg" && extension !== ".gif";
    const acceptHeader = request.headers.get("accept") ?? "";
    const prefersAvif = acceptHeader.includes("image/avif");
    const targetFormat = prefersAvif ? "avif" : "webp";

    if (transform?.success && canTransform) {
      const { w: width, q: quality } = transform.data;
      const cacheKey = `${target}:${fileInfo.mtimeMs}:${width}:${quality}:${targetFormat}`;
      const cached = getCachedImage(cacheKey);
      if (cached) {
        return new Response(new Uint8Array(cached.body), {
          headers: {
            "Content-Type": cached.contentType,
            "Content-Length": String(cached.size),
            "Cache-Control": "public, max-age=604800, stale-while-revalidate=2592000",
            Vary: "Accept",
            "X-Content-Type-Options": "nosniff",
          },
        });
      }

      try {
        const pipeline = sharp(bytes, { limitInputPixels: 40_000_000 }).resize({
          width,
          withoutEnlargement: true,
        });
        const optimized =
          targetFormat === "avif"
            ? await pipeline.avif({ quality: Math.max(45, Math.min(80, quality - 10)) }).toBuffer()
            : await pipeline.webp({ quality }).toBuffer();
        const outType = targetFormat === "avif" ? "image/avif" : "image/webp";
        setCachedImage(cacheKey, {
          body: optimized,
          contentType: outType,
          size: optimized.byteLength,
        });
        return new Response(new Uint8Array(optimized), {
          headers: {
            "Content-Type": outType,
            "Content-Length": String(optimized.byteLength),
            "Cache-Control": "public, max-age=604800, stale-while-revalidate=2592000",
            Vary: "Accept",
            "X-Content-Type-Options": "nosniff",
          },
        });
      } catch {
        // Fall back to serving original bytes if sharp fails in production
      }
    }

    return new Response(bytes, {
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(bytes.byteLength),
        "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error: unknown) {
    const code =
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      typeof error.code === "string"
        ? error.code
        : "";
    if (code === "ENOENT" || code === "ENOTDIR") {
      return new Response("Not found", { status: 404 });
    }
    console.error("Could not serve storefront image", { code });
    return new Response("Image could not be served", { status: 500 });
  }
}

