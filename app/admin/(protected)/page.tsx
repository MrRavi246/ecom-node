import { connection } from "next/server";
import Link from "next/link";
import { prisma } from "../../../lib/prisma";
import { DeleteProductButton } from "../../../components/admin/DeleteProductButton";

export default async function AdminDashboardPage() {
  await connection();
  const [totalProducts, totalOrders, totalUsers, totalDistributors, revenueAgg, recentProducts] =
    await Promise.all([
      prisma.products.count(),
      prisma.orders.count(),
      prisma.users.count(),
      prisma.distributors.count(),
      prisma.orders.aggregate({
        where: { status: { not: "Cancelled" } },
        _sum: { total_amount: true },
      }),
      prisma.products.findMany({
        orderBy: { id: "desc" },
        take: 5,
        select: {
          id: true,
          name: true,
          category: true,
          price: true,
          original_price: true,
          image_url: true,
          stock_status: true,
          badge: true,
          rating: true,
          reviews_count: true,
        },
      }),
    ]);

  const totalRevenue = Number(revenueAgg._sum.total_amount ?? 0);

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Dashboard Overview</h1>
          <span>Manage products, track active orders, and monitor store analytics.</span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/products/add" className="btn-topbar-add">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
            + Add New Product
          </Link>
        </div>
      </header>

      <div className="admin-container">
        <div className="admin-stats-grid" style={{ gridTemplateColumns: "repeat(5, 1fr)" }}>
          <div className="astat-card">
            <div className="astat-icon" style={{ background: "#F0FDF4", color: "#00703C" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                <polyline points="3.29 7 12 12 20.71 7" />
                <line x1="12" y1="22" x2="12" y2="12" />
              </svg>
            </div>
            <div className="astat-info">
              <span className="astat-num">{totalProducts}</span>
              <span className="astat-label">Active Products</span>
            </div>
          </div>

          <div className="astat-card">
            <div className="astat-icon" style={{ background: "#FFFBEB", color: "#D97706" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
            </div>
            <div className="astat-info">
              <span className="astat-num">{totalOrders}</span>
              <span className="astat-label">Total Orders</span>
            </div>
          </div>

          <div className="astat-card">
            <div className="astat-icon" style={{ background: "#EFF6FF", color: "#2563EB" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
              </svg>
            </div>
            <div className="astat-info">
              <span className="astat-num">{totalUsers}</span>
              <span className="astat-label">Registered Customers</span>
            </div>
          </div>

          <div className="astat-card">
            <div className="astat-icon" style={{ background: "#FDF2F8", color: "#DB2777" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <div className="astat-info">
              <span className="astat-num">{totalDistributors}</span>
              <span className="astat-label">Distributor Leads</span>
            </div>
          </div>

          <div className="astat-card">
            <div className="astat-icon" style={{ background: "#F3E8FF", color: "#9333EA" }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="1" x2="12" y2="23" />
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
              </svg>
            </div>
            <div className="astat-info">
              <span className="astat-num">₹{totalRevenue.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              <span className="astat-label">Total Revenue</span>
            </div>
          </div>
        </div>

        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Recently Added Products</h2>
            <Link href="/admin/products" className="btn-ap-link">
              View All Products →
            </Link>
          </div>

          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>MRP (Strikethrough)</th>
                  <th>Stock Status</th>
                  <th>Rating</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {recentProducts.length > 0 ? (
                  recentProducts.map((p) => {
                    const imgSrc = p.image_url
                      ? p.image_url.startsWith("/")
                        ? p.image_url
                        : `/${p.image_url}`
                      : "/assets/images/hero img/1.webp";
                    return (
                      <tr key={p.id}>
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
                          <span className="cat-pill">{p.category ?? "Uncategorized"}</span>
                        </td>
                        <td>
                          <strong className="price-green">₹{Number(p.price ?? 0).toFixed(2)}</strong>
                        </td>
                        <td>
                          <span className="strike-price">
                            ₹{Number(p.original_price ?? 0).toFixed(2)}
                          </span>
                        </td>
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
                          ★ {String(p.rating ?? "5.0")} ({p.reviews_count ?? 0})
                        </td>
                        <td>
                          <div className="action-btns">
                            <Link
                              href={`/admin/products/${p.id}/edit`}
                              className="btn-act btn-act-edit"
                              title="Edit Product"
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
                    <td colSpan={7} style={{ textAlign: "center", padding: "30px", color: "#94A3B8" }}>
                      No products found.{" "}
                      <Link href="/admin/products/add">Add your first product</Link>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
