import { connection } from "next/server";
import Link from "next/link";
import type { orders_status } from "../../../../generated/prisma/client";
import { prisma } from "../../../../lib/prisma";

const STATUS_LABELS: Record<string, string> = {
  Pending_Payment: "Pending Payment",
  Placed: "Placed",
  Packed: "Packed",
  In_Transit: "In Transit",
  Out_for_Delivery: "Out for Delivery",
  Delivered: "Delivered",
  Cancelled: "Cancelled",
};

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; page?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const query = (sp.q ?? "").trim();
  const statusFilter = (sp.status ?? "").trim();
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const pageSize = 20;

  const where = {
    ...(statusFilter && statusFilter in STATUS_LABELS
      ? { status: statusFilter as orders_status }
      : {}),
    ...(query
      ? {
          OR: [
            { order_number: { contains: query } },
            { shipping_name: { contains: query } },
            { shipping_phone: { contains: query } },
            { users: { email: { contains: query } } },
          ],
        }
      : {}),
  };

  const [total, orders] = await Promise.all([
    prisma.orders.count({ where }),
    prisma.orders.findMany({
      where,
      orderBy: { id: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        users: { select: { first_name: true, last_name: true, email: true } },
        lorrigo_shipments: { take: 1, select: { awb_number: true, shipment_status: true } },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Orders &amp; Shipments</h1>
          <span>View customer orders, update fulfillment status, and manage Lorrigo shipments.</span>
        </div>
      </header>

      <div className="admin-container">
        <div className="admin-panel-card">
          <div className="ap-card-header" style={{ flexWrap: "wrap", gap: "12px" }}>
            <h2>All Orders ({total})</h2>
            <form method="GET" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <input
                type="text"
                name="q"
                defaultValue={query}
                placeholder="Order #, name, email, phone..."
                style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #CBD5E1" }}
              />
              <select
                name="status"
                defaultValue={statusFilter}
                style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #CBD5E1" }}
              >
                <option value="">All Statuses</option>
                {Object.entries(STATUS_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
              <button type="submit" className="btn-act btn-act-edit">
                Filter
              </button>
            </form>
          </div>

          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order #</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>AWB</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.length > 0 ? (
                  orders.map((order) => {
                    const customerName =
                      order.shipping_name ||
                      `${order.users.first_name} ${order.users.last_name}`.trim();
                    const awb = order.awb_number || order.lorrigo_shipments[0]?.awb_number || "—";
                    return (
                      <tr key={order.id}>
                        <td>
                          <strong>{order.order_number}</strong>
                        </td>
                        <td>
                          <div>{customerName}</div>
                          <small style={{ color: "#64748B" }}>{order.users.email}</small>
                        </td>
                        <td>
                          <strong className="price-green">
                            ₹{Number(order.total_amount).toFixed(2)}
                          </strong>
                        </td>
                        <td>
                          <div>{order.payment_method}</div>
                          <small style={{ color: "#64748B" }}>{order.payment_status}</small>
                        </td>
                        <td>
                          <span className="cat-pill">
                            {STATUS_LABELS[order.status ?? "Placed"] ?? order.status}
                          </span>
                        </td>
                        <td>{awb}</td>
                        <td>
                          {order.created_at
                            ? new Date(order.created_at).toLocaleDateString("en-IN")
                            : "—"}
                        </td>
                        <td>
                          <Link
                            href={`/admin/orders/${order.id}`}
                            className="btn-act btn-act-edit"
                          >
                            View / Manage
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} style={{ textAlign: "center", padding: "30px", color: "#94A3B8" }}>
                      No orders found.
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
                  href={`/admin/orders?page=${page - 1}${query ? `&q=${encodeURIComponent(query)}` : ""}${statusFilter ? `&status=${encodeURIComponent(statusFilter)}` : ""}`}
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
                  href={`/admin/orders?page=${page + 1}${query ? `&q=${encodeURIComponent(query)}` : ""}${statusFilter ? `&status=${encodeURIComponent(statusFilter)}` : ""}`}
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
