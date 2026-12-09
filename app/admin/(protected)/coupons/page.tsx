import { connection } from "next/server";
import Link from "next/link";
import { DeleteCouponButton } from "../../../../components/admin/DeleteCouponButton";
import { prisma } from "../../../../lib/prisma";

export default async function AdminCouponsPage() {
  await connection();
  const coupons = await prisma.coupons.findMany({
    where: { deleted_at: null },
    orderBy: { id: "desc" },
  });

  const usageCounts = await prisma.coupon_usage.groupBy({
    by: ["coupon_id"],
    _count: { id: true },
  });
  const usageMap = new Map(usageCounts.map((u) => [u.coupon_id, u._count.id]));

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Coupons &amp; Discounts</h1>
          <span>Create and manage promotional codes, limits, and validity windows.</span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/coupons/add" className="btn-topbar-add">
            + Create Coupon
          </Link>
        </div>
      </header>

      <div className="admin-container">
        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Active &amp; Scheduled Coupons ({coupons.length})</h2>
          </div>

          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Discount</th>
                  <th>Min Order</th>
                  <th>Uses</th>
                  <th>Status</th>
                  <th>Expiry</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.length > 0 ? (
                  coupons.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <strong>{c.code}</strong>
                      </td>
                      <td>{c.name}</td>
                      <td>
                        {c.discount_type === "percentage"
                          ? `${Number(c.discount_value)}%`
                          : `₹${Number(c.discount_value).toFixed(2)}`}
                      </td>
                      <td>₹{Number(c.min_order_amount).toFixed(2)}</td>
                      <td>
                        {usageMap.get(c.id) ?? 0}
                        {c.total_usage_limit ? ` / ${c.total_usage_limit}` : ""}
                      </td>
                      <td>
                        <span
                          className={`status-badge ${
                            c.status === "active" ? "stock-in" : "stock-out"
                          }`}
                        >
                          {c.status ?? "active"}
                        </span>
                      </td>
                      <td>
                        {c.expiry_date
                          ? new Date(c.expiry_date).toLocaleDateString("en-IN")
                          : "No expiry"}
                      </td>
                      <td>
                        <div className="action-btns">
                          <Link href={`/admin/coupons/${c.id}`} className="btn-act btn-act-edit">
                            View
                          </Link>
                          <Link
                            href={`/admin/coupons/${c.id}/edit`}
                            className="btn-act btn-act-edit"
                          >
                            Edit
                          </Link>
                          <DeleteCouponButton couponId={c.id} />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "30px", color: "#94A3B8" }}>
                      No coupons found.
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
