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
  ".webp": "image/webp",
};
const MAX_FILE_BYTES = 15 * 1024 * 1024;
const imageTransformSchema = z.object({
  w: z.coerce.number().int().min(1).max(4096),
  q: z.coerce.number().int().min(1).max(100).default(75),
});

export async function GET(
  request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path: segments } = await context.params;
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
  const staticAsset =
    segments[0] === "assets" || segments[0] === "PureEra-CookBook";
  const configuredRoot = staticAsset
    ? path.resolve(/*turbopackIgnore: true*/ process.cwd(), "public")
    : env.UPLOAD_DIR
      ? path.resolve(/*turbopackIgnore: true*/ process.cwd(), env.UPLOAD_DIR)
      : path.resolve(/*turbopackIgnore: true*/ process.cwd(), "../php");

  try {
    const root = await realpath(configuredRoot);
    const target = await realpath(path.resolve(root, ...segments));
    if (!target.startsWith(`${root}${path.sep}`)) {
      return new Response("Not found", { status: 404 });
    }

    const fileInfo = await stat(target);
    if (!fileInfo.isFile()) return new Response("Not found", { status: 404 });
    if (fileInfo.size > MAX_FILE_BYTES) {
      return new Response("Image exceeds the delivery size limit", { status: 413 });
    }

    const bytes = await readFile(target);
    if (transform?.success) {
      const { w: width, q: quality } = transform.data;
      const resized = sharp(bytes, { limitInputPixels: 40_000_000 }).resize({
        width,
        withoutEnlargement: true,
      });
      const accept = request.headers.get("accept") ?? "";
      const format = accept.includes("image/avif") ? "avif" : "webp";
      const optimized =
        format === "avif"
          ? await resized.avif({ quality }).toBuffer()
          : await resized.webp({ quality }).toBuffer();
      return new Response(optimized, {
        headers: {
          "Content-Type": `image/${format}`,
          "Content-Length": String(optimized.byteLength),
          "Cache-Control": "public, max-age=300, stale-while-revalidate=600",
          "Vary": "Accept",
          "X-Content-Type-Options": "nosniff",
        },
      });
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

