import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderActionsPanel } from "../../../../../components/admin/OrderActionsPanel";
import { prisma } from "../../../../../lib/prisma";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const orderId = Number.parseInt(id, 10);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    notFound();
  }

  const order = await prisma.orders.findUnique({
    where: { id: orderId },
    include: {
      users: { select: { first_name: true, last_name: true, email: true, phone: true } },
      order_items: true,
      lorrigo_shipments: { take: 1 },
    },
  });

  if (!order) {
    notFound();
  }

  const shipment = order.lorrigo_shipments[0] ?? null;

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Order {order.order_number}</h1>
          <span>
            Placed on{" "}
            {order.created_at ? new Date(order.created_at).toLocaleString("en-IN") : "—"}
          </span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/orders" className="btn-ap-link">
            ← Back to Orders
          </Link>
        </div>
      </header>

      <div className="admin-container" style={{ display: "grid", gap: "20px" }}>
        <div className="admin-form-grid">
          <div className="admin-panel-card" style={{ padding: "20px" }}>
            <h3 style={{ marginTop: 0 }}>Customer &amp; Shipping</h3>
            <p>
              <strong>Name:</strong>{" "}
              {order.shipping_name || `${order.users.first_name} ${order.users.last_name}`}
            </p>
            <p>
              <strong>Email:</strong> {order.users.email}
            </p>
            <p>
              <strong>Phone:</strong> {order.shipping_phone || order.users.phone}
            </p>
            <p>
              <strong>Address:</strong> {order.shipping_address_line1}
              {order.shipping_address_line2 ? `, ${order.shipping_address_line2}` : ""}
              <br />
              {order.shipping_city}, {order.shipping_state} - {order.shipping_pincode}
            </p>
          </div>

          <div className="admin-panel-card" style={{ padding: "20px" }}>
            <h3 style={{ marginTop: 0 }}>Payment &amp; Totals</h3>
            <p>
              <strong>Payment Method:</strong> {order.payment_method}
            </p>
            <p>
              <strong>Payment Status:</strong> {order.payment_status}
            </p>
            <p>
              <strong>Subtotal:</strong> ₹{Number(order.subtotal_amount ?? 0).toFixed(2)}
            </p>
            <p>
              <strong>Shipping:</strong> ₹{Number(order.shipping_amount ?? 0).toFixed(2)}
            </p>
            {order.coupon_code && (
              <p>
                <strong>Coupon ({order.coupon_code}):</strong> -₹
                {Number(order.coupon_discount_amount ?? 0).toFixed(2)}
              </p>
            )}
            <p style={{ fontSize: "18px", fontWeight: 800, color: "#00703C" }}>
              Total: ₹{Number(order.total_amount).toFixed(2)}
            </p>
          </div>
        </div>

        <OrderActionsPanel
          orderId={order.id}
          initialStatus={order.status ?? "Placed"}
          initialAwb={order.awb_number ?? ""}
          hasShipment={Boolean(shipment)}
          shipmentAwb={shipment?.awb_number ?? null}
          shipmentStatus={shipment?.shipment_status ?? null}
          labelUrl={shipment?.label_url ?? null}
        />

        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Order Items ({order.order_items.length})</h2>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Size</th>
                  <th>Quantity</th>
                  <th>Unit Price</th>
                  <th>Line Total</th>
                </tr>
              </thead>
              <tbody>
                {order.order_items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.product_name}</strong>
                    </td>
                    <td>{item.unit_size}</td>
                    <td>{item.quantity}</td>
                    <td>₹{Number(item.price).toFixed(2)}</td>
                    <td>
                      <strong>₹{(Number(item.price) * (item.quantity ?? 1)).toFixed(2)}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
