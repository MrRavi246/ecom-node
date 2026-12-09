import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "../../../../../lib/prisma";

export default async function AdminViewCouponPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const couponId = Number.parseInt(id, 10);
  if (!Number.isInteger(couponId) || couponId <= 0) notFound();

  const [coupon, usages] = await Promise.all([
    prisma.coupons.findUnique({ where: { id: couponId } }),
    prisma.coupon_usage.findMany({
      where: { coupon_id: couponId },
      orderBy: { id: "desc" },
      take: 50,
    }),
  ]);

  if (!coupon) notFound();

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Coupon: {coupon.code}</h1>
          <span>{coupon.name}</span>
        </div>
        <div className="topbar-actions" style={{ display: "flex", gap: "10px" }}>
          <Link href={`/admin/coupons/${coupon.id}/edit`} className="btn-topbar-add">
            Edit Coupon
          </Link>
          <Link href="/admin/coupons" className="btn-ap-link">
            ← Back to Coupons
          </Link>
        </div>
      </header>

      <div className="admin-container" style={{ display: "grid", gap: "20px" }}>
        <div className="admin-panel-card" style={{ padding: "20px" }}>
          <p>
            <strong>Discount:</strong>{" "}
            {coupon.discount_type === "percentage"
              ? `${Number(coupon.discount_value)}%`
              : `₹${Number(coupon.discount_value).toFixed(2)}`}
          </p>
          <p>
            <strong>Min Order:</strong> ₹{Number(coupon.min_order_amount).toFixed(2)}
          </p>
          <p>
            <strong>Status:</strong> {coupon.status ?? "active"}
          </p>
          {coupon.description && (
            <p>
              <strong>Description:</strong> {coupon.description}
            </p>
          )}
        </div>

        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Recent Usage ({usages.length})</h2>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Usage ID</th>
                  <th>User ID</th>
                  <th>Order ID</th>
                  <th>Discount Applied</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {usages.length > 0 ? (
                  usages.map((u) => (
                    <tr key={u.id}>
                      <td>#{u.id}</td>
                      <td>#{u.user_id}</td>
                      <td>
                        <Link href={`/admin/orders/${u.order_id}`}>Order #{u.order_id}</Link>
                      </td>
                      <td>₹{Number(u.discount_amount).toFixed(2)}</td>
                      <td>
                        {u.created_at ? new Date(u.created_at).toLocaleString("en-IN") : "—"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "24px", color: "#94A3B8" }}>
                      No redemptions yet.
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
