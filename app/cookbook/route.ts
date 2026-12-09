import { NextResponse } from "next/server";

export function GET(request: Request) {
  return NextResponse.redirect(new URL("/PureEra-CookBook/", request.url), 301);
}

export const HEAD = GET;

