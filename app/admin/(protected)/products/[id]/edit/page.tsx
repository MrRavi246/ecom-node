import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductForm } from "../../../../../../components/admin/ProductForm";
import { prisma } from "../../../../../../lib/prisma";

export default async function AdminEditProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const productId = Number.parseInt(id, 10);
  if (!Number.isInteger(productId) || productId <= 0) {
    notFound();
  }

  const product = await prisma.products.findUnique({
    where: { id: productId },
    include: { product_variants: { orderBy: { id: "asc" } } },
  });

  if (!product) {
    notFound();
  }

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Edit Product: {product.name}</h1>
          <span>Update details, pricing, images, and pack-size variants.</span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/products" className="btn-ap-link">
            ← Back to Products
          </Link>
        </div>
      </header>
      <div className="admin-container">
        <ProductForm
          initial={{
            id: product.id,
            name: product.name,
            category: product.category,
            price: String(product.price),
            original_price: String(product.original_price),
            unit_sizes: product.unit_sizes,
            badge: product.badge ?? "",
            rating: String(product.rating ?? "4.9"),
            reviews_count: String(product.reviews_count ?? 0),
            short_description: product.short_description ?? "",
            full_description: product.full_description ?? "",
            ingredients: product.ingredients ?? "",
            usage_instructions: product.usage_instructions ?? "",
            shelf_life: product.shelf_life ?? "12 Months",
            why_love_it: product.why_love_it ?? "",
            stock_status: product.stock_status ?? "In_Stock",
            image_url: product.image_url,
            gallery_images: product.gallery_images ?? "",
            variants: product.product_variants.map((v) => ({
              unit_size: v.unit_size,
              price: String(v.price),
              original_price: String(v.original_price ?? 0),
              image_url: v.image_url ?? "",
              images: v.images ?? "",
            })),
          }}
        />
      </div>
    </>
  );
}
