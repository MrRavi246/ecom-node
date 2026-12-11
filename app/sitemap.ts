import type { MetadataRoute } from "next";
import { getSitemapData } from "@/lib/storefront";

const siteUrl = "https://pureera.co.in";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const corePages: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/blog`, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${siteUrl}/loyalty`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${siteUrl}/shipping-policy`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/refund-policy`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/privacy-policy`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${siteUrl}/terms-conditions`, changeFrequency: "monthly", priority: 0.5 },
  ];

  if (!process.env.DATABASE_URL) {
    return corePages;
  }

  let products: Awaited<ReturnType<typeof getSitemapData>>["products"] = [];
  let blogs: Awaited<ReturnType<typeof getSitemapData>>["blogs"] = [];
  try {
    ({ products, blogs } = await getSitemapData());
  } catch {
    return corePages;
  }

  const productPages: MetadataRoute.Sitemap = products.map((product) => ({
    url: `${siteUrl}/product/${product.id}`,
    lastModified: product.updated_at ?? product.created_at ?? new Date(),
    changeFrequency: "weekly",
    priority: 0.85,
  }));

  const blogPages: MetadataRoute.Sitemap = blogs.map((blog) => ({
    url: `${siteUrl}/blog/${encodeURIComponent(blog.slug)}`,
    lastModified:
      blog.updated_at ?? blog.published_at ?? blog.created_at ?? new Date(),
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  return [...corePages, ...productPages, ...blogPages];
}

