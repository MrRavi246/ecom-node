import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import { getBlogListing } from "@/lib/storefront";
import { storefrontImagePath } from "@/lib/storefront-images";
import { z } from "zod";

const recipesDesc =
  "Discover chef-crafted recipes, spice pairings, everyday meals, and gourmet cooking tips made with Pure Era spices and herbs.";

export const metadata: Metadata = {
  title: { absolute: "Recipes & Pairings | Pure Era" },
  description: recipesDesc,
  alternates: { canonical: "https://pureera.co.in/recipes" },
  openGraph: {
    title: "Recipes & Pairings | Pure Era",
    description: recipesDesc,
    url: "https://pureera.co.in/recipes",
    type: "website",
    images: ["/assets/images/hero%20img/4.webp"],
  },
  twitter: {
    card: "summary_large_image",
    title: "Recipes & Pairings | Pure Era",
    description: recipesDesc,
    images: ["/assets/images/hero%20img/4.webp"],
  },
};

const querySchema = z.object({
  search: z.string().trim().max(200).default(""),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function RecipesListing({ searchParams }: { searchParams: SearchParams }) {
  const raw = await searchParams;
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;
  const parsed = querySchema.safeParse({
    search: first(raw.search),
    page: first(raw.page),
  });
  if (!parsed.success) return <p className="storefront-empty-state">Invalid recipe filter.</p>;
  const result = await getBlogListing({
    category: "Recipes & Pairings",
    search: parsed.data.search,
    page: parsed.data.page,
  });

  return (
    <main>
      <section className="storefront-page-hero">
        <span className="collections-subtitle">Recipes &amp; Pairings</span>
        <h1>Cook with Pure Era</h1>
        <p>Chef-crafted recipes, pairings, and flavorful cooking tips.</p>
        <form className="storefront-blog-list-controls" action="/recipes" method="get">
          <input
            name="search"
            type="search"
            defaultValue={parsed.data.search}
            aria-label="Search recipes"
            placeholder="Search recipes..."
          />
          <button type="submit" className="storefront-cta">
            Search
          </button>
        </form>
      </section>
      <section className="storefront-content-section">
        <div className="storefront-recipe-grid">
          {result.blogs.map((recipe) => (
            <article className="storefront-recipe-card" key={recipe.id}>
              <Link href={`/blog/${encodeURIComponent(recipe.slug)}`}>
                <Image
                  src={storefrontImagePath(recipe.image)}
                  alt={recipe.title}
                  width={420}
                  height={280}
                  loading="lazy"
                  sizes="(max-width: 680px) 100vw, 33vw"
                />
              </Link>
              <div className="storefront-recipe-card-content">
                <span className="recipe-time-badge">{recipe.readTime ?? "5 min read"}</span>
                <h2>
                  <Link href={`/blog/${encodeURIComponent(recipe.slug)}`}>
                    {recipe.title}
                  </Link>
                </h2>
                <p>{recipe.excerpt ?? recipe.description}</p>
              </div>
            </article>
          ))}
          {!result.blogs.length && (
            <p className="storefront-empty-state">No recipes matched your search.</p>
          )}
        </div>
        {result.totalPages > 1 && (
          <nav className="storefront-pagination" aria-label="Recipe pages">
            {Array.from({ length: result.totalPages }, (_, index) => index + 1).map(
              (page) => (
                <Link
                  className={page === parsed.data.page ? "current" : ""}
                  href={`/recipes?${new URLSearchParams({
                    ...(parsed.data.search ? { search: parsed.data.search } : {}),
                    page: String(page),
                  }).toString()}`}
                  key={page}
                  aria-current={page === parsed.data.page ? "page" : undefined}
                >
                  {page}
                </Link>
              ),
            )}
          </nav>
        )}
      </section>
    </main>
  );
}

export default function RecipesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <SiteFrame>
      <Suspense fallback={<main className="storefront-content-section">Loading recipes…</main>}>
        <RecipesListing searchParams={searchParams} />
      </Suspense>
    </SiteFrame>
  );
}

