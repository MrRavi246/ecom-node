import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const slugSchema = z.string().trim().min(1).max(255);
const idSchema = z.coerce.number().int().positive().safe();

export async function GET(request: NextRequest) {
  const slugValue = request.nextUrl.searchParams.get("slug");
  if (slugValue) {
    const parsedSlug = slugSchema.safeParse(slugValue);
    if (parsedSlug.success) {
      const post = await prisma.blogs.findFirst({
        where: { slug: parsedSlug.data, status: "published" },
        select: { slug: true },
      });
      if (post) {
        return NextResponse.redirect(
          new URL(`/blog/${encodeURIComponent(post.slug)}`, request.url),
          301,
        );
      }
    }
    return NextResponse.redirect(new URL("/blog", request.url), 301);
  }

  const parsedId = idSchema.safeParse(request.nextUrl.searchParams.get("id"));
  if (parsedId.success) {
    const post = await prisma.blogs.findFirst({
      where: { id: parsedId.data, status: "published" },
      select: { slug: true },
    });
    if (post) {
      return NextResponse.redirect(
        new URL(`/blog/${encodeURIComponent(post.slug)}`, request.url),
        301,
      );
    }
  }
  return NextResponse.redirect(new URL("/blog", request.url), 301);
}

export const HEAD = GET;

