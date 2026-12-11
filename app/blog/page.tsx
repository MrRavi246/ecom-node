import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/storefront/JsonLd";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import { getBlogListing } from "@/lib/storefront";
import { storefrontImagePath } from "@/lib/storefront-images";
import { z } from "zod";

const BLOG_CATEGORIES = [
  "All Posts",
  "Spice Guides",
  "Recipes & Pairings",
  "Health Benefits",
  "Farm & Purity",
  "Buying Guides",
  "Comparisons",
  "Cooking & Storage Tips",
  "Seasonal Cooking",
] as const;

const querySchema = z.object({
  cat: z.string().trim().max(100).default("All Posts"),
  search: z.string().trim().max(200).default(""),
  page: z.coerce.number().int().min(1).max(1000).default(1),
});

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function parseSearchParams(searchParams: SearchParams) {
  const values = await searchParams;
  const first = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;
  return querySchema.safeParse({
    cat: first(values.cat),
    search: first(values.search),
    page: first(values.page),
  });
}

function pageDescription(category: string, search: string): string {
  if (category && category !== "All Posts") {
    return `Explore expert culinary articles, recipes, and guides on ${category} from the Pure Era Journal.`;
  }
  if (search) {
    return (
      "Search results for " +
      search +
      " across 250+ spice and culinary guides in the Pure Era Journal."
    );
  }
  return "Pure Era Journal - Explore 250+ expert culinary recipes, spice buying guides, farm purity stories, and health benefits of 100% natural seasonings.";
}

function encodeQueryValue(value: string): string {
  return new URLSearchParams([["value", value]]).toString().slice("value=".length);
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchParams;
}): Promise<Metadata> {
  const parsed = await parseSearchParams(searchParams);
  if (!parsed.success) {
    return { title: { absolute: "Blog & Culinary Journal | Pure Era" } };
  }
  const { cat, search, page } = parsed.data;
  const title =
    cat !== "All Posts"
      ? `${cat} Guides & Articles | Pure Era Journal`
      : search
        ? `Search: ${search} | Pure Era Journal`
        : "Blog & Culinary Journal (250+ Articles) | Pure Era Spices";
  const description = pageDescription(cat, search);
  const canonical =
    cat !== "All Posts"
      ? `https://pureera.co.in/blog${page > 1 ? `?page=${page}&cat=${encodeQueryValue(cat)}` : `?cat=${encodeQueryValue(cat)}`}`
      : search
        ? "https://pureera.co.in/blog"
        : `https://pureera.co.in/blog${page > 1 ? `?page=${page}` : ""}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    robots: search ? { index: false, follow: true } : undefined,
    openGraph: {
      title,
      description,
      url: canonical,
      type: "website",
      images: ["/assets/images/hero%20img/1.webp"],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/assets/images/hero%20img/1.webp"],
    },
  };
}

async function BlogListing({ searchParams }: { searchParams: SearchParams }) {
  await connection();
  const parsed = await parseSearchParams(searchParams);
  if (!parsed.success) {
    return <p className="storefront-empty-state">Invalid blog filters.</p>;
  }
  const { cat, search, page } = parsed.data;
  const result = await getBlogListing({ category: cat, search, page });
  const categoryHref = (category: string) => {
    const qs = new URLSearchParams();
    if (category !== "All Posts") qs.set("cat", category);
    if (search) qs.set("search", search);
    const suffix = qs.toString();
    return suffix ? `/blog?${suffix}` : "/blog";
  };

  return (
    <main className="blog-page">
      <section className="blog-hero-section">
        <div className="blog-hero-container">
          <span className="blog-subtitle">The Pure Era Journal</span>
          <h1 className="blog-hero-title">Culinary Stories &amp; 250+ Spice Guides</h1>
          <p className="blog-hero-desc">
            Discover expert cooking tips, authentic farm stories, health benefits, buying guides,
            and mouth-watering recipes using 100% natural seasonings.
          </p>

          <form action="/blog" method="get" className="blog-search-bar">
            {cat !== "All Posts" && <input type="hidden" name="cat" value={cat} />}
            <label className="sr-only" htmlFor="blog-search">
              Search articles
            </label>
            <input
              id="blog-search"
              name="search"
              type="search"
              defaultValue={search}
              placeholder="Search 250+ spice articles, recipes, buying guides..."
            />
            <button type="submit">Search</button>
          </form>
        </div>
      </section>

      <section className="blog-catalog-section">
        <div className="blog-catalog-container">
          <nav className="blog-category-tabs" aria-label="Blog categories">
            {BLOG_CATEGORIES.map((category) => (
              <Link
                key={category}
                href={categoryHref(category)}
                className={`tab-btn${cat === category ? " active" : ""}`}
              >
                {category}
              </Link>
            ))}
          </nav>

          <div className="blog-count-info">
            Showing {result.blogs.length} of {result.total} articles
            {search ? (
              <>
                {" "}
                for &ldquo;<strong>{search}</strong>&rdquo;
              </>
            ) : null}
            {cat !== "All Posts" ? (
              <>
                {" "}
                in <strong>{cat}</strong>
              </>
            ) : null}
          </div>

          <div className="articles-grid">
            {result.blogs.length ? (
              result.blogs.map((blog) => (
                <article className="article-card" key={blog.id}>
                  <div className="article-img-box" style={{ backgroundColor: "#F7F8F0" }}>
                    <span className="art-category">{blog.category}</span>
                    <Image
                      src={storefrontImagePath(blog.image)}
                      alt={blog.title}
                      width={420}
                      height={280}
                      loading="lazy"
                      sizes="(max-width: 680px) 100vw, 33vw"
                    />
                  </div>
                  <div className="article-body">
                    <div className="art-meta">
                      <span>
                        {blog.createdAt
                          ? new Date(blog.createdAt).toLocaleDateString("en-IN", {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })
                          : ""}
                      </span>
                      <span className="dot">•</span>
                      <span>{blog.readTime ?? "5 min read"}</span>
                    </div>
                    <h2 className="art-title">
                      <Link href={`/blog/${encodeURIComponent(blog.slug)}`}>{blog.title}</Link>
                    </h2>
                    <p className="art-excerpt">{blog.excerpt ?? blog.description}</p>
                    <Link
                      href={`/blog/${encodeURIComponent(blog.slug)}`}
                      className="read-more-link"
                    >
                      Read Article →
                    </Link>
                  </div>
                </article>
              ))
            ) : (
              <div className="no-results-box">
                <h2>No articles found</h2>
                <p>
                  We couldn&apos;t find any blog posts matching your current search or category
                  filter.
                </p>
                <Link href="/blog" className="tab-btn active">
                  View All Articles
                </Link>
              </div>
            )}
          </div>

          {result.totalPages > 1 && (
            <nav className="storefront-pagination" aria-label="Blog pages">
              {Array.from({ length: result.totalPages }, (_, index) => index + 1)
                .filter(
                  (n) =>
                    n === 1 ||
                    n === result.totalPages ||
                    (n >= page - 2 && n <= page + 2),
                )
                .map((number) => {
                  const url = new URLSearchParams();
                  if (search) url.set("search", search);
                  if (cat !== "All Posts") url.set("cat", cat);
                  if (number > 1) url.set("page", String(number));
                  const suffix = url.toString();
                  return number === page ? (
                    <span className="current" aria-current="page" key={number}>
                      {number}
                    </span>
                  ) : (
                    <Link href={`/blog${suffix ? `?${suffix}` : ""}`} key={number}>
                      {number}
                    </Link>
                  );
                })}
            </nav>
          )}
        </div>
      </section>

      <section className="shop-cta-section">
        <div className="shop-cta-card">
          <span className="cta-subtitle">Ready to Season?</span>
          <h2 className="cta-title">Don&apos;t Wait – Purchase Now!</h2>
          <p className="cta-desc">
            Experience the perfect mix of bold spices and fresh aroma with every jar of Pure Era.
            Whether you&apos;re cooking at home or creating gourmet dishes, there&apos;s a flavor
            waiting to brighten your kitchen.
          </p>
          <Link href="/shop" className="btn-cta-action">
            View Products
          </Link>
        </div>
      </section>

      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: "https://pureera.co.in/" },
            { "@type": "ListItem", position: 2, name: "Journal", item: "https://pureera.co.in/blog" },
          ],
        }}
      />
    </main>
  );
}

export default function BlogPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <SiteFrame>
      <Suspense fallback={<main className="storefront-content-section">Loading articles…</main>}>
        <BlogListing searchParams={searchParams} />
      </Suspense>
    </SiteFrame>
  );
}
