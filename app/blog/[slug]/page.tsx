import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import sanitizeHtml from "sanitize-html";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { JsonLd } from "@/components/storefront/JsonLd";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import { getBlogDetails, getCatalogProducts } from "@/lib/storefront";
import { matchProductByHint } from "@/lib/product-matching";
import {
  absoluteStorefrontImageUrl,
  storefrontImagePath,
} from "@/lib/storefront-images";

type RouteProps = { params: Promise<{ slug: string }> };
const siteUrl = "https://pureera.co.in";

async function postFromParams(params: RouteProps["params"]) {
  const { slug } = await params;
  return getBlogDetails(slug);
}

function stripTags(value: string): string {
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function excerpt(value: string | null): string {
  const text = stripTags(value ?? "");
  const points = [...text];
  return points.length > 160 ? `${points.slice(0, 157).join("")}...` : text;
}

const blogSanitizerOptions: sanitizeHtml.IOptions = {
  allowedTags: [
    "a",
    "b",
    "blockquote",
    "br",
    "caption",
    "div",
    "em",
    "figcaption",
    "figure",
    "h2",
    "h3",
    "h4",
    "hr",
    "i",
    "img",
    "li",
    "ol",
    "p",
    "span",
    "strong",
    "table",
    "tbody",
    "td",
    "th",
    "thead",
    "tr",
    "u",
    "ul",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel", "title", "class"],
    img: ["src", "alt", "title", "width", "height", "loading", "class"],
    "*": ["class"],
  },
  allowedSchemes: ["https", "http", "mailto"],
  allowedSchemesByTag: { img: ["https", "http"] },
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }, true),
  },
};

export async function generateMetadata({ params }: RouteProps): Promise<Metadata> {
  const result = await postFromParams(params);
  if (!result) {
    return {
      title: { absolute: "Article Not Found | Pure Era Journal" },
      robots: { index: false, follow: false },
    };
  }
  const { blog } = result;
  const title = blog.meta_title || `${blog.title} | Pure Era Journal`;
  const description = blog.meta_description || excerpt(blog.excerpt);
  const canonical =
    blog.canonical_url || `${siteUrl}/blog/${encodeURIComponent(blog.slug)}`;
  const image = storefrontImagePath(blog.image_path);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "article",
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default function BlogPostPage({ params }: RouteProps) {
  return (
    <Suspense fallback={<SiteFrame><main className="article-page" /></SiteFrame>}>
      <BlogPostContent params={params} />
    </Suspense>
  );
}

async function BlogPostContent({ params }: RouteProps) {
  await connection();
  const [result, catalogProducts] = await Promise.all([
    postFromParams(params),
    getCatalogProducts(),
  ]);
  if (!result) notFound();

  const { blog, related } = result;
  const featuredProduct =
    (blog.spice_tag ? matchProductByHint(catalogProducts, blog.spice_tag) : undefined) ??
    matchProductByHint(catalogProducts, blog.title) ??
    catalogProducts[0];
  const canonical =
    blog.canonical_url || `${siteUrl}/blog/${encodeURIComponent(blog.slug)}`;
  const description = blog.meta_description || excerpt(blog.excerpt);
  const image = storefrontImagePath(blog.image_path);
  const imageUrl = absoluteStorefrontImageUrl(blog.image_path);
  const sanitizedContent = sanitizeHtml(blog.content, blogSanitizerOptions);
  const headings = [...sanitizedContent.matchAll(/<h2\b[^>]*>(.*?)<\/h2>/gi)].map(
    (match) => stripTags(match[1] ?? ""),
  );
  const publishedAt = blog.publishedAt ?? blog.createdAt;
  const modifiedAt = blog.updatedAt ?? blog.createdAt;

  return (
    <SiteFrame>
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          "@id": `${canonical}#article`,
          mainEntityOfPage: { "@type": "WebPage", "@id": canonical },
          headline: blog.title,
          description,
          image: imageUrl,
          articleSection: blog.category ?? "Spice Guides",
          author: {
            "@type": "Person",
            name: blog.author ?? "Pure Era Culinary Team",
          },
          publisher: {
            "@type": "Organization",
            name: "Pure Era",
            url: `${siteUrl}/`,
            logo: {
              "@type": "ImageObject",
              url: `${siteUrl}/assets/images/logo/Pure%20Era.webp`,
            },
          },
          datePublished: publishedAt,
          dateModified: modifiedAt,
        }}
      />
      <div className="blog-detail-wrapper">
        <div className="blog-detail-container">
          <nav className="blog-breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link> <span>›</span> <Link href="/blog">Blog Journal</Link>{" "}
            <span>›</span>{" "}
            <Link href={`/blog?cat=${encodeURIComponent(blog.category ?? "")}`}>
              {blog.category ?? "Spice Guides"}
            </Link>{" "}
            <span>›</span> <span>{blog.title}</span>
          </nav>
          <header className="article-header">
            <div className="article-header-meta">
              <span className="article-cat-badge">{blog.category}</span>
              <span className="dot">•</span>
              <span>{blog.read_time ?? "5 min read"}</span>
            </div>
            <h1 className="article-main-title">{blog.title}</h1>
            <div className="article-meta-bar">
              <div className="author-box">
                <span className="author-avatar-img" aria-hidden="true">
                  👤
                </span>
                <div>
                  <strong style={{ display: "block" }}>
                    {blog.author ?? "Pure Era Culinary Team"}
                  </strong>
                  {publishedAt && (
                    <small style={{ color: "#64748B", fontSize: "12.5px" }}>
                      Published on{" "}
                      {new Date(publishedAt).toLocaleDateString("en-IN", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </small>
                  )}
                </div>
              </div>
            </div>
          </header>
          <div className="article-layout-grid">
            <main className="article-main-card">
              <div className="featured-img-box">
                <Image
                  src={image}
                  alt={blog.title}
                  width={1000}
                  height={560}
                  priority
                  sizes="(max-width: 760px) 100vw, 820px"
                />
              </div>
              {headings.length > 0 && (
                <nav className="toc-box" aria-label="Table of contents">
                  <h2>Table of Contents</h2>
                  <ol>
                    {headings.map((heading, index) => (
                      <li key={`${heading}-${index}`}>{heading}</li>
                    ))}
                  </ol>
                </nav>
              )}
              <article
                className="blog-content-card article-body-content"
                dangerouslySetInnerHTML={{ __html: sanitizedContent }}
              />
              <div className="blog-post-nav">
                <Link href="/blog">← Back to Pure Era Journal</Link>
              </div>
            </main>
            <aside className="sidebar-sticky-box blog-sidebar">
              <div className="promo-product-card">
                <span className="promo-badge-tag">PURE &amp; NATURAL</span>
                <Link
                  href={featuredProduct ? `/product/${featuredProduct.id}` : "/shop"}
                  aria-label={featuredProduct ? `View ${featuredProduct.name}` : "Explore Pure Era Spices"}
                >
                  <Image
                    src={
                      featuredProduct
                        ? storefrontImagePath(featuredProduct.image)
                        : "/assets/images/hero%20img/1.webp"
                    }
                    alt={featuredProduct ? `Pure Era ${featuredProduct.name}` : "Pure Era Red Chilli Flakes"}
                    width={160}
                    height={190}
                    loading="lazy"
                  />
                </Link>
                <h2 className="promo-title">
                  {featuredProduct ? featuredProduct.name.replace(/\s*\([^)]*\)\s*$/, "") : "Explore Pure Era Spices"}
                </h2>
                <p className="promo-desc">
                  {featuredProduct
                    ? `₹${featuredProduct.price.toFixed(0)} • 100% pure, farm-fresh & preservative-free.`
                    : "Discover clean-label herbs, spices, and signature seasonings."}
                </p>
                <Link
                  href={featuredProduct ? `/product/${featuredProduct.id}` : "/shop"}
                  className="btn-buy-now"
                >
                  {featuredProduct ? "View Product →" : "Shop Pure Era"}
                </Link>
              </div>
              {related.length > 0 && (
                <div className="promo-product-card related-articles-card">
                  <h2 className="related-card-header">Related Articles</h2>
                  {related.map((post) => (
                    <div className="related-post-item" key={post.id}>
                      <span className="rel-cat">{post.category}</span>
                      <Link
                        href={`/blog/${encodeURIComponent(post.slug)}`}
                        className="rel-title"
                      >
                        {post.title}
                      </Link>
                    </div>
                  ))}
                </div>
              )}
            </aside>
          </div>
        </div>
      </div>
    </SiteFrame>
  );
}

