import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";

const productIdSchema = z.coerce.number().int().positive().safe();

export function GET(request: NextRequest) {
  const parsed = productIdSchema.safeParse(request.nextUrl.searchParams.get("id"));
  if (!parsed.success) {
    return NextResponse.redirect(new URL("/shop", request.url), 301);
  }
  return NextResponse.redirect(
    new URL(`/product/${parsed.data}`, request.url),
    301,
  );
}

export const HEAD = GET;

