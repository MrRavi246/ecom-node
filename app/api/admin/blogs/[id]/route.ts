import { NextRequest, NextResponse } from "next/server";
import sanitizeHtml from "sanitize-html";
import { z } from "zod";
import { getAuthorizedAdmin } from "../../../../../lib/auth/authorization";
import { hasSameOrigin } from "../../../../../lib/auth/origin";
import { loadEnv } from "../../../../../lib/env";
import { prisma } from "../../../../../lib/prisma";

const blogSchema = z.object({
  title: z.string().trim().min(1).max(255),
  slug: z.string().trim().min(1).max(255),
  meta_title: z.string().trim().max(255).optional().default(""),
  meta_description: z.string().optional().default(""),
  category: z.string().trim().max(100).default("Spice Guides"),
  spice_tag: z.string().trim().max(100).default("General"),
  excerpt: z.string().optional().default(""),
  content: z.string().min(1),
  author: z.string().trim().max(100).default("Chef Ananya Sharma"),
  read_time: z.string().trim().max(20).default("5 min read"),
  image_path: z.string().trim().max(255).default("assets/images/hero img/1.webp"),
  is_featured: z.boolean().default(false),
  status: z.enum(["published", "draft"]).default("published"),
  focus_keyword: z.string().trim().max(150).optional().default(""),
  secondary_keywords: z.string().optional().default(""),
  canonical_url: z.string().trim().max(255).optional().default(""),
});

function sanitizeBlogContent(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: sanitizeHtml.defaults.allowedTags.concat([
      "img",
      "h1",
      "h2",
      "h3",
      "h4",
      "figure",
      "figcaption",
      "table",
      "thead",
      "tbody",
      "tr",
      "th",
      "td",
    ]),
    allowedAttributes: {
      ...sanitizeHtml.defaults.allowedAttributes,
      img: ["src", "alt", "title", "width", "height", "loading"],
      a: ["href", "title", "target", "rel"],
    },
    allowedSchemes: ["http", "https", "mailto"],
  });
}

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasSameOrigin(request, loadEnv().APP_URL)) {
    return NextResponse.json({ success: false, message: "Invalid request origin" }, { status: 403 });
  }
  const authResult = await getAuthorizedAdmin("admin:access");
  if (!authResult.admin) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: authResult.status ?? 401 },
    );
  }
  const admin = authResult.admin;

  const { id } = await context.params;
  const blogId = Number.parseInt(id, 10);
  if (!Number.isInteger(blogId) || blogId <= 0) {
    return NextResponse.json({ success: false, message: "Invalid blog ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ success: false, message: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = blogSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ success: false, message: "Validation failed" }, { status: 400 });
  }

  const d = parsed.data;
  await prisma.blogs.update({
    where: { id: blogId },
    data: {
      title: d.title,
      slug: d.slug,
      meta_title: d.meta_title || null,
      meta_description: d.meta_description || null,
      category: d.category,
      spice_tag: d.spice_tag,
      excerpt: d.excerpt || null,
      content: sanitizeBlogContent(d.content),
      author: d.author,
      read_time: d.read_time,
      image_path: d.image_path,
      is_featured: d.is_featured,
      status: d.status,
      published_at: d.status === "published" ? new Date() : null,
      focus_keyword: d.focus_keyword || null,
      secondary_keywords: d.secondary_keywords || null,
      canonical_url: d.canonical_url || null,
      updated_at: new Date(),
    },
  });

  return NextResponse.json({ success: true });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!hasSameOrigin(request, loadEnv().APP_URL)) {
    return NextResponse.json({ success: false, message: "Invalid request origin" }, { status: 403 });
  }
  const authResult = await getAuthorizedAdmin("admin:access");
  if (!authResult.admin) {
    return NextResponse.json(
      { success: false, message: "Unauthorized" },
      { status: authResult.status ?? 401 },
    );
  }
  const admin = authResult.admin;

  const { id } = await context.params;
  const blogId = Number.parseInt(id, 10);
  if (!Number.isInteger(blogId) || blogId <= 0) {
    return NextResponse.json({ success: false, message: "Invalid blog ID" }, { status: 400 });
  }

  await prisma.blogs.delete({ where: { id: blogId } });
  return NextResponse.json({ success: true });
}
