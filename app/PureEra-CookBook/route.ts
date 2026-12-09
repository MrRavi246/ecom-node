import { cacheLife } from "next/cache";
import { readFile } from "node:fs/promises";
import path from "node:path";

async function getCookbookHtml() {
  "use cache";
  cacheLife({ stale: 300, revalidate: 120, expire: 3600 });
  const indexPath = path.join(
    process.cwd(),
    "public",
    "PureEra-CookBook",
    "index.html",
  );
  return readFile(indexPath, "utf8");
}

export async function GET() {
  const html = await getCookbookHtml();
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=120, stale-while-revalidate=300",
    },
  });
}

