import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/prisma";

const REVALIDATE_SECONDS = 120;
const CACHE_LIFE = {
  stale: 300,
  revalidate: REVALIDATE_SECONDS,
  expire: 3600,
} as const;

export type CatalogProduct = {
  id: number;
  name: string;
  category: string;
  price: number;
  originalPrice: number;
  badge: string | null;
  image: string;
  galleryImages?: string[];
  rating: number;
  reviewCount: number;
  stockStatus: string;
};

export type BlogCard = {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  category: string | null;
  excerpt: string | null;
  author: string | null;
  readTime: string | null;
  viewCount: number;
  image: string | null;
  createdAt: string | null;
};

export type ProductVariant = {
  id: number;
  unitSize: string;
  price: number;
  originalPrice: number | null;
  image: string | null;
  images: string | null;
};

export type ProductReview = {
  id: number;
  userName: string;
  rating: number;
  title: string | null;
  comment: string;
  createdAt: string | null;
};

export type ProductDetails = CatalogProduct & {
  unitSizes: string;
  shortDescription: string | null;
  fullDescription: string | null;
  ingredients: string | null;
  usageInstructions: string | null;
  shelfLife: string | null;
  whyLoveIt: string | null;
  galleryImages: string[];
  variants: ProductVariant[];
};

function nullableIsoDate(value: Date | null): string | null {
  return value?.toISOString() ?? null;
}

function parseImageList(value: string | null): string[] {
  if (!value?.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string" && item.trim() !== "");
    }
  } catch {
    return value
      .split(/[\r\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

function toCatalogProduct(product: {
  id: number;
  name: string;
  category: string;
  price: unknown;
  original_price: unknown;
  badge: string | null;
  image_url: string;
  gallery_images?: string | null;
  rating: unknown;
  reviews_count: number | null;
  stock_status: string | null;
}): CatalogProduct {
  return {
    id: product.id,
    name: product.name,
    category: product.category,
    price: Number(product.price),
    originalPrice: Number(product.original_price),
    badge: product.badge,
    image: product.image_url,
    galleryImages: parseImageList(product.gallery_images ?? null),
    rating: Number(product.rating ?? 0),
    reviewCount: product.reviews_count ?? 0,
    stockStatus: product.stock_status ?? "In_Stock",
  };
}

export async function getHomepageData() {
  "use cache";
  cacheLife(CACHE_LIFE);
  cacheTag("storefront-home", "catalog", "blogs");

  const [products, recipes] = await Promise.all([
    prisma.products.findMany({
      orderBy: { id: "desc" },
      take: 8,
      select: {
        id: true,
        name: true,
        category: true,
        price: true,
        original_price: true,
        badge: true,
        image_url: true,
        gallery_images: true,
        rating: true,
        reviews_count: true,
        stock_status: true,
      },
    }),
    prisma.blogs.findMany({
      where: { status: "published", category: "Recipes & Pairings" },
      orderBy: { id: "desc" },
      take: 3,
      select: {
        id: true,
        slug: true,
        title: true,
        meta_description: true,
        category: true,
        excerpt: true,
        author: true,
        read_time: true,
        view_count: true,
        image_path: true,
        created_at: true,
      },
    }),
  ]);

  return {
    products: products.map(toCatalogProduct),
    recipes: recipes.map(
      (recipe): BlogCard => ({
        id: recipe.id,
        slug: recipe.slug,
        title: recipe.title,
        description: recipe.meta_description,
        category: recipe.category,
        excerpt: recipe.excerpt,
        author: recipe.author,
        readTime: recipe.read_time,
        viewCount: recipe.view_count ?? 0,
        image: recipe.image_path,
        createdAt: nullableIsoDate(recipe.created_at),
      }),
    ),
  };
}

export async function getCatalogProducts(): Promise<CatalogProduct[]> {
  "use cache";
  cacheLife(CACHE_LIFE);
  cacheTag("catalog");

  const products = await prisma.products.findMany({
    orderBy: { id: "desc" },
    select: {
      id: true,
      name: true,
      category: true,
      price: true,
      original_price: true,
      badge: true,
      image_url: true,
      gallery_images: true,
      rating: true,
      reviews_count: true,
      stock_status: true,
    },
  });
  return products.map(toCatalogProduct);
}

export async function getSchemaPriceValidUntil(): Promise<string> {
  "use cache";
  cacheLife(CACHE_LIFE);
  return `${new Date().getFullYear() + 1}-12-31`;
}

type JoinedProductRow = {
  id: number;
  name: string;
  category: string;
  price: unknown;
  original_price: unknown;
  unit_sizes: string;
  badge: string | null;
  rating: unknown;
  reviews_count: number | null;
  short_description: string | null;
  full_description: string | null;
  ingredients: string | null;
  usage_instructions: string | null;
  shelf_life: string | null;
  why_love_it: string | null;
  stock_status: string | null;
  image_url: string;
  gallery_images: string | null;
  variant_id: number | null;
  variant_unit_size: string | null;
  variant_price: unknown;
  variant_original_price: unknown;
  variant_image_url: string | null;
  variant_images: string | null;
  actual_review_count: number | bigint | null;
  average_review_rating: unknown;
};

export async function getProductDetails(id: number): Promise<ProductDetails | null> {
  "use cache";
  cacheLife(CACHE_LIFE);
  cacheTag("catalog", `product-${id}`, `reviews-${id}`);

  const rows = await prisma.$queryRaw<JoinedProductRow[]>`
    SELECT
      p.id,
      p.name,
      p.category,
      p.price,
      p.original_price,
      p.unit_sizes,
      p.badge,
      p.rating,
      p.reviews_count,
      p.short_description,
      p.full_description,
      p.ingredients,
      p.usage_instructions,
      p.shelf_life,
      p.why_love_it,
      p.stock_status,
      p.image_url,
      p.gallery_images,
      v.id AS variant_id,
      v.unit_size AS variant_unit_size,
      v.price AS variant_price,
      v.original_price AS variant_original_price,
      v.image_url AS variant_image_url,
      v.images AS variant_images,
      review_summary.review_count AS actual_review_count,
      review_summary.average_rating AS average_review_rating
    FROM products AS p
    LEFT JOIN product_variants AS v ON v.product_id = p.id
    LEFT JOIN (
      SELECT product_id, COUNT(*) AS review_count, AVG(rating) AS average_rating
      FROM reviews
      WHERE product_id = ${id}
      GROUP BY product_id
    ) AS review_summary ON review_summary.product_id = p.id
    WHERE p.id = ${id}
    ORDER BY v.id ASC
  `;

  const first = rows[0];
  if (!first) return null;

  const actualReviewCount =
    first.actual_review_count === null
      ? first.reviews_count ?? 0
      : Number(first.actual_review_count);
  const actualRating =
    first.average_review_rating === null
      ? Number(first.rating ?? 0)
      : Number(first.average_review_rating);

  return {
    ...toCatalogProduct({
      ...first,
      rating: actualRating,
      reviews_count: actualReviewCount,
    }),
    unitSizes: first.unit_sizes,
    shortDescription: first.short_description,
    fullDescription: first.full_description,
    ingredients: first.ingredients,
    usageInstructions: first.usage_instructions,
    shelfLife: first.shelf_life,
    whyLoveIt: first.why_love_it,
    galleryImages: parseImageList(first.gallery_images),
    variants: rows.flatMap((row): ProductVariant[] =>
      row.variant_id === null
        ? []
        : [
            {
              id: row.variant_id,
              unitSize: row.variant_unit_size ?? "",
              price: Number(row.variant_price),
              originalPrice:
                row.variant_original_price === null
                  ? null
                  : Number(row.variant_original_price),
              image: row.variant_image_url,
              images: row.variant_images,
            },
          ],
    ),
  };
}

export async function getProductReviews(
  productId: number,
  page = 1,
  pageSize = 5,
): Promise<ProductReview[]> {
  "use cache";
  cacheLife(CACHE_LIFE);
  cacheTag(`reviews-${productId}`);

  const reviews = await prisma.reviews.findMany({
    where: { product_id: productId },
    orderBy: { id: "desc" },
    skip: (page - 1) * pageSize,
    take: pageSize,
    select: {
      id: true,
      user_name: true,
      rating: true,
      title: true,
      comment: true,
      created_at: true,
    },
  });

  return reviews.map((review) => ({
    id: review.id,
    userName: review.user_name,
    rating: review.rating,
    title: review.title,
    comment: review.comment,
    createdAt: nullableIsoDate(review.created_at),
  }));
}

export async function getRelatedProducts(
  productId: number,
  limit = 8,
): Promise<CatalogProduct[]> {
  "use cache";
  cacheLife(CACHE_LIFE);
  cacheTag("catalog");

  const products = await prisma.products.findMany({
    where: { id: { not: productId } },
    orderBy: [{ rating: "desc" }, { id: "desc" }],
    take: limit,
    select: {
      id: true,
      name: true,
      category: true,
      price: true,
      original_price: true,
      badge: true,
      image_url: true,
      gallery_images: true,
      rating: true,
      reviews_count: true,
      stock_status: true,
    },
  });
  return products.map(toCatalogProduct);
}

export async function getBlogListing(input: {
  category: string;
  search: string;
  page: number;
  pageSize?: number;
}) {
  "use cache";
  cacheLife(CACHE_LIFE);
  cacheTag("blogs");

  const pageSize = input.pageSize ?? 9;
  const where = {
    status: "published" as const,
    ...(input.category && input.category !== "All Posts"
      ? { category: input.category }
      : {}),
    ...(input.search
      ? {
          OR: [
            { title: { contains: input.search } },
            { meta_description: { contains: input.search } },
            { content: { contains: input.search } },
            { focus_keyword: { contains: input.search } },
          ],
        }
      : {}),
  };

  const [total, blogs] = await Promise.all([
    prisma.blogs.count({ where }),
    prisma.blogs.findMany({
      where,
      orderBy: { id: "desc" },
      skip: (input.page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        slug: true,
        title: true,
        meta_description: true,
        category: true,
        excerpt: true,
        author: true,
        read_time: true,
        view_count: true,
        image_path: true,
        created_at: true,
      },
    }),
  ]);

  return {
    total,
    totalPages: Math.max(1, Math.ceil(total / pageSize)),
    blogs: blogs.map(
      (blog): BlogCard => ({
        id: blog.id,
        slug: blog.slug,
        title: blog.title,
        description: blog.meta_description,
        category: blog.category,
        excerpt: blog.excerpt,
        author: blog.author,
        readTime: blog.read_time,
        viewCount: blog.view_count ?? 0,
        image: blog.image_path,
        createdAt: nullableIsoDate(blog.created_at),
      }),
    ),
  };
}

export async function getBlogDetails(slug: string) {
  "use cache";
  cacheLife(CACHE_LIFE);
  cacheTag("blogs", `blog-${slug}`);

  const blog = await prisma.blogs.findFirst({
    where: { slug, status: "published" },
    select: {
      id: true,
      slug: true,
      title: true,
      meta_title: true,
      meta_description: true,
      category: true,
      excerpt: true,
      content: true,
      author: true,
      read_time: true,
      image_path: true,
      published_at: true,
      created_at: true,
      canonical_url: true,
      updated_at: true,
    },
  });
  if (!blog) return null;

  const related = await prisma.blogs.findMany({
    where: {
      id: { not: blog.id },
      status: "published",
      ...(blog.category ? { category: blog.category } : {}),
    },
    orderBy: { id: "desc" },
    take: 3,
    select: {
      id: true,
      slug: true,
      title: true,
      meta_description: true,
      category: true,
      excerpt: true,
      author: true,
      read_time: true,
      view_count: true,
      image_path: true,
      created_at: true,
    },
  });

  return {
    blog: {
      ...blog,
      createdAt: nullableIsoDate(blog.created_at),
      publishedAt: nullableIsoDate(blog.published_at),
      updatedAt: nullableIsoDate(blog.updated_at),
    },
    related: related.map(
      (post): BlogCard => ({
        id: post.id,
        slug: post.slug,
        title: post.title,
        description: post.meta_description,
        category: post.category,
        excerpt: post.excerpt,
        author: post.author,
        readTime: post.read_time,
        viewCount: post.view_count ?? 0,
        image: post.image_path,
        createdAt: nullableIsoDate(post.created_at),
      }),
    ),
  };
}

export async function getPublishedBlogSlugs(): Promise<{ slug: string }[]> {
  return prisma.blogs.findMany({
    where: { status: "published" },
    orderBy: { id: "desc" },
    select: { slug: true },
  });
}

export async function getLoyaltyTiers() {
  "use cache";
  cacheLife(CACHE_LIFE);
  cacheTag("loyalty-tiers");

  const tiers = await prisma.loyalty_tiers.findMany({
    where: { status: "active" },
    orderBy: [{ level: "asc" }, { sort_order: "asc" }, { id: "asc" }],
    select: {
      id: true,
      name: true,
      level: true,
      minimum_spend: true,
      points_per_100: true,
      description: true,
    },
  });
  const mappedTiers = tiers.map((tier) => ({
    ...tier,
    minimum_spend: Number(tier.minimum_spend),
    points_per_100:
      tier.points_per_100 === null ? null : Number(tier.points_per_100),
    minimumSpend: Number(tier.minimum_spend),
    pointsPer100:
      tier.points_per_100 === null ? null : Number(tier.points_per_100),
  }));
  return mappedTiers.length
    ? mappedTiers
    : [
        {
          id: 1,
          name: "Pure Explorer",
          level: 1,
          minimum_spend: 0,
          points_per_100: 3,
          description: "Automatically unlocked after the first completed purchase.",
          minimumSpend: 0,
          pointsPer100: 3,
        },
        {
          id: 2,
          name: "Pure Insider",
          level: 2,
          minimum_spend: 2500,
          points_per_100: 5,
          description:
            "Automatically unlocked after cumulative completed purchases reach ₹2,500.",
          minimumSpend: 2500,
          pointsPer100: 5,
        },
        {
          id: 3,
          name: "Pure Era Elite",
          level: 3,
          minimum_spend: 5000,
          points_per_100: null,
          description: "Elite points earning rate is configurable from the admin panel.",
          minimumSpend: 5000,
          pointsPer100: null,
        },
      ];
}

export async function getSitemapData() {
  "use cache";
  cacheLife(CACHE_LIFE);
  cacheTag("catalog", "blogs");

  const [products, blogs] = await Promise.all([
    prisma.products.findMany({
      orderBy: { id: "asc" },
      select: { id: true, updated_at: true, created_at: true },
    }),
    prisma.blogs.findMany({
      where: { status: "published" },
      orderBy: { id: "desc" },
      select: { slug: true, updated_at: true, published_at: true, created_at: true },
    }),
  ]);
  return { products, blogs };
}

const reelDefinitions = [
  {
    id: 1,
    creator: "Rashmi K.",
    tag: "Italian Foodie",
    fullVideo: "assets/videos/Girl Final Qulity.mp4",
    loopVideo: "assets/videos/loop/Rashmi_Loop.mp4",
    poster: "assets/videos/posters/Girl Final Qulity.webp",
    match: "Pizza & Pasta",
  },
  {
    id: 2,
    creator: "Manav P.",
    tag: "Snack Lover",
    fullVideo: "assets/videos/Man 12.mp4",
    loopVideo: "assets/videos/loop/Man_Loop.mp4",
    poster: "assets/videos/posters/Man 12.webp",
    match: "Sab Ka Baap",
  },
  {
    id: 3,
    creator: "Hasti C.",
    tag: "Home Chef",
    fullVideo: "assets/videos/Hasti C.mp4",
    loopVideo: "assets/videos/loop/Hasti_Loop.mp4",
    poster: "assets/videos/posters/Hasti C.webp",
    match: "Mix Herb",
  },
  {
    id: 4,
    creator: "Niraj S.",
    tag: "Everyday Cook",
    fullVideo: "assets/videos/Niraj Final.mp4",
    loopVideo: "assets/videos/loop/Niraj Loop.mp4",
    poster: "assets/videos/posters/Niraj Final.webp",
    match: "Sab Ka Baap",
  },
  {
    id: 5,
    creator: "Krupa D.",
    tag: "Smart Cooking",
    fullVideo: "assets/videos/FD 1 .mp4",
    loopVideo: "assets/videos/loop/Hasti_FDLoop.mp4",
    poster: "assets/videos/posters/FD 1 .webp",
    match: "Onion Flake",
  },
  {
    id: 6,
    creator: "Twinkle M.",
    tag: "Midnight Snacker",
    fullVideo: "assets/videos/Twinkal રંગ પૂરતી .mp4",
    loopVideo: "assets/videos/loop/Twinkle_Loop.mp4",
    poster: "assets/videos/posters/Twinkal રંગ પૂરતી .webp",
    match: "Peri Peri",
  },
  {
    id: 7,
    creator: "Hasti M.",
    tag: "Mediterranean Lover",
    fullVideo: "assets/videos/Hasti FD 2.mp4",
    loopVideo: "assets/videos/loop/Hasti FD2_Loop.mp4",
    poster: "assets/videos/posters/Hasti FD 2.webp",
    match: "Mix Herb",
  },
] as const;

export async function getCustomerReels() {
  "use cache";
  cacheLife(CACHE_LIFE);
  cacheTag("catalog");

  const products = await prisma.products.findMany({
    where: {
      OR: reelDefinitions.map((definition) => ({
        name: { contains: definition.match },
      })),
    },
    select: {
      id: true,
      name: true,
      category: true,
      price: true,
      original_price: true,
      badge: true,
      image_url: true,
      gallery_images: true,
      rating: true,
      reviews_count: true,
      stock_status: true,
      short_description: true,
      full_description: true,
      why_love_it: true,
    },
  });
  const matched = reelDefinitions.flatMap((definition) => {
    const product = products.find((candidate) =>
      candidate.name.toLowerCase().includes(definition.match.toLowerCase()),
    );
    return product ? [{ definition, product }] : [];
  });
  const productIds = [...new Set(matched.map(({ product }) => product.id))];
  if (!productIds.length) return [];

  const variants = await prisma.product_variants.findMany({
    where: { product_id: { in: productIds } },
    orderBy: { id: "asc" },
    select: {
      id: true,
      product_id: true,
      unit_size: true,
      price: true,
      original_price: true,
      image_url: true,
    },
  });
  const variantsByProduct = new Map<number, typeof variants>();
  for (const variant of variants) {
    const current = variantsByProduct.get(variant.product_id) ?? [];
    current.push(variant);
    variantsByProduct.set(variant.product_id, current);
  }

  return matched.map(({ definition, product }) => {
    const productVariants = variantsByProduct.get(product.id) ?? [];
    const featuredVariant = productVariants.find((variant) =>
      /pet|jar/i.test(variant.unit_size),
    );
    const name = product.name.replace(/\s*\(.*?\)/, "").trim();
    const price = Number(featuredVariant?.price ?? product.price);
    const originalPrice = Number(
      featuredVariant?.original_price ?? product.original_price,
    );
    return {
      id: definition.id,
      creator: definition.creator,
      tag: definition.tag,
      fullVideo: definition.fullVideo,
      loopVideo: definition.loopVideo,
      poster: definition.poster,
      name,
      fullName: product.name,
      productId: product.id,
      image: featuredVariant?.image_url ?? product.image_url,
      price,
      originalPrice,
      description:
        product.short_description ??
        product.full_description ??
        product.why_love_it ??
        "Made with 100% natural spices and herbs.",
      whyLoveIt: product.why_love_it,
      variants: productVariants.map((variant) => ({
        id: variant.id,
        unitSize: variant.unit_size,
        price: Number(variant.price),
        originalPrice:
          variant.original_price === null ? null : Number(variant.original_price),
        image: variant.image_url,
      })),
    };
  });
}

