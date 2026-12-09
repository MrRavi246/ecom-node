import { connection } from "next/server";
import Link from "next/link";
import { prisma } from "../../../../lib/prisma";
import { DeleteProductButton } from "../../../../components/admin/DeleteProductButton";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const query = (sp.q ?? "").trim();
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const pageSize = 20;

  const where = query
    ? {
        OR: [{ name: { contains: query } }, { category: { contains: query } }],
      }
    : {};

  const [total, products] = await Promise.all([
    prisma.products.count({ where }),
    prisma.products.findMany({
      where,
      orderBy: { id: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { product_variants: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Products Manager</h1>
          <span>Manage your Pure Era product catalog, variants, and pricing.</span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/products/add" className="btn-topbar-add">
            + Add New Product
          </Link>
        </div>
      </header>

      <div className="admin-container">
        <div className="admin-panel-card">
          <div className="ap-card-header" style={{ flexWrap: "wrap", gap: "12px" }}>
            <h2>All Products ({total})</h2>
            <form method="GET" style={{ display: "flex", gap: "8px" }}>
              <input
                type="text"
                name="q"
                defaultValue={query}
                placeholder="Search products..."
                style={{
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #CBD5E1",
                }}
              />
              <button type="submit" className="btn-act btn-act-edit">
                Search
              </button>
            </form>
          </div>

          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>MRP</th>
                  <th>Variants</th>
                  <th>Stock</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.length > 0 ? (
                  products.map((p) => {
                    const imgSrc = p.image_url.startsWith("/")
                      ? p.image_url
                      : `/${p.image_url}`;
                    return (
                      <tr key={p.id}>
                        <td>#{p.id}</td>
                        <td>
                          <div className="table-product-item">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={imgSrc} alt={p.name} className="tbl-p-img" />
                            <div>
                              <strong>{p.name}</strong>
                              <span className="tbl-badge-tag">{p.badge ?? "100% PURE"}</span>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="cat-pill">{p.category}</span>
                        </td>
                        <td>
                          <strong className="price-green">₹{Number(p.price).toFixed(2)}</strong>
                        </td>
                        <td>
                          <span className="strike-price">
                            ₹{Number(p.original_price).toFixed(2)}
                          </span>
                        </td>
                        <td>{p.product_variants.length}</td>
                        <td>
                          <span
                            className={`status-badge ${
                              p.stock_status === "In_Stock" ? "stock-in" : "stock-out"
                            }`}
                          >
                            {p.stock_status === "In_Stock" ? "In Stock" : "Out of Stock"}
                          </span>
                        </td>
                        <td>
                          <div className="action-btns">
                            <Link
                              href={`/admin/products/${p.id}/edit`}
                              className="btn-act btn-act-edit"
                            >
                              Edit
                            </Link>
                            <DeleteProductButton productId={p.id} />
                          </div>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "30px", color: "#94A3B8" }}>
                      No products found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div style={{ display: "flex", gap: "8px", padding: "16px", justifyContent: "flex-end" }}>
              {page > 1 && (
                <Link
                  href={`/admin/products?page=${page - 1}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                  className="btn-act btn-act-edit"
                >
                  Previous
                </Link>
              )}
              <span style={{ alignSelf: "center", fontSize: "13px", color: "#64748B" }}>
                Page {page} of {totalPages}
              </span>
              {page < totalPages && (
                <Link
                  href={`/admin/products?page=${page + 1}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                  className="btn-act btn-act-edit"
                >
                  Next
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
