import { randomUUID } from "node:crypto";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { loadEnv } from "../env";

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MiB
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
  "image/avif",
]);

export async function saveValidatedImageBuffer(
  buffer: Buffer,
  mimeType: string,
  subdir: "products" | "blogs" = "products",
): Promise<string> {
  if (!buffer || buffer.length === 0) {
    throw new Error("Empty file provided.");
  }
  if (buffer.length > MAX_UPLOAD_BYTES) {
    throw new Error("Image exceeds maximum size of 10 MB.");
  }
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new Error("Unsupported image type. Allowed: JPEG, PNG, WebP, GIF, AVIF.");
  }

  const image = sharp(buffer, { limitInputPixels: 40_000_000 });
  const metadata = await image.metadata();
  if (!metadata.format || !metadata.width || !metadata.height) {
    throw new Error("File could not be decoded as a valid image.");
  }

  const env = loadEnv();
  const baseDir = env.UPLOAD_DIR
    ? path.resolve(/*turbopackIgnore: true*/ env.UPLOAD_DIR)
    : path.join(process.cwd(), "public", "assets", "images", "uploads");
  const targetDir = path.join(/*turbopackIgnore: true*/ baseDir, subdir);
  await mkdir(targetDir, { recursive: true });

  const filename = `${randomUUID()}.webp`;
  const targetPath = path.join(targetDir, filename);

  await image
    .resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 85 })
    .toFile(targetPath);

  if (env.UPLOAD_DIR) {
    return `/media/uploads/${subdir}/${filename}`;
  }
  return `/assets/images/uploads/${subdir}/${filename}`;
}

export async function saveValidatedImageUpload(
  file: File,
  subdir: "products" | "blogs" = "products",
): Promise<string> {
  if (!file || file.size === 0) {
    throw new Error("Empty file provided.");
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  return saveValidatedImageBuffer(buffer, file.type, subdir);
}
