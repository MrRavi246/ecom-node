import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { z } from "zod";
import { auth } from "@/auth";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import { prisma } from "@/lib/prisma";
import { formatRupees, toPaise } from "@/services/checkout/money";

export const metadata: Metadata = {
  title: { absolute: "Order Status | Pure Era Spices" },
  robots: { index: false, follow: false },
};

const orderNumberSchema = z.string().min(1).max(50).regex(/^PE-[A-F0-9]+$/);

export default function OrderSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  return (
    <Suspense fallback={<SiteFrame><main className="cart-main-section">Loading order status...</main></SiteFrame>}>
      <OrderStatusContent searchParams={searchParams} />
    </Suspense>
  );
}

async function OrderStatusContent({
  searchParams,
}: {
  searchParams: Promise<{ order?: string }>;
}) {
  await connection();
  const session = await auth();
  if (session?.user?.accountType !== "customer" || !session.user.id) {
    redirect("/login?next=%2Forder-success");
  }
  const userId = Number(session.user.id);
  if (!Number.isSafeInteger(userId) || userId <= 0) notFound();

  const { order: orderNumber } = await searchParams;
  const parsed = orderNumberSchema.safeParse(orderNumber);
  if (!parsed.success) notFound();

  const order = await prisma.orders.findFirst({
    where: { user_id: userId, order_number: parsed.data },
    select: {
      order_number: true,
      total_amount: true,
      status: true,
      awb_number: true,
      payment_status: true,
      payment_method: true,
      has_free_jar: true,
      shipping_name: true,
      shipping_address_line1: true,
      shipping_address_line2: true,
      shipping_city: true,
      shipping_state: true,
      shipping_pincode: true,
      created_at: true,
      users: {
        select: {
          first_name: true,
          last_name: true,
          customer_loyalty: {
            select: { points_balance: true },
          },
        },
      },
      lorrigo_shipments: {
        select: { awb_number: true },
        take: 1,
      },
      order_items: {
        select: {
          product_name: true,
          quantity: true,
          price: true,
          unit_size: true,
        },
      },
    },
  });
  if (!order) notFound();

  const paid = order.payment_status === "Paid";
  const placed =
    (order.status === "Placed" || order.status === "Packed" || order.status === "In_Transit" || order.status === "Out_for_Delivery" || order.status === "Delivered") &&
    (paid || order.payment_method === "Cash on Delivery");

  const customerName =
    [order.users?.first_name, order.users?.last_name].filter(Boolean).join(" ").trim() ||
    order.shipping_name ||
    "Valued Customer";
  const awb = order.lorrigo_shipments[0]?.awb_number || order.awb_number || "Pending Assignment";
  const shippingAddress = [
    order.shipping_address_line1,
    order.shipping_address_line2,
    order.shipping_city,
    order.shipping_state,
    order.shipping_pincode,
  ]
    .filter(Boolean)
    .join(", ");
  const freeItem = order.has_free_jar
    ? order.order_items.find((item) => Number(item.price) === 0)
    : undefined;
  const whatsappText = encodeURIComponent(`Hi Pure Era, I placed Order #${order.order_number}`);

  return (
    <SiteFrame>
      <main className="order-success-page">
        <section className="order-success-section">
          <div className="order-success-card">
            <div className={`success-icon-wrap${placed ? "" : " is-pending"}`}>
              {placed ? (
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ) : (
                <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              )}
            </div>

            <h1 className="success-title">
              {placed ? "Order Placed Successfully!" : "Order Payment Status"}
            </h1>
            <p className="success-subtitle">
              Thank you <strong>{customerName}</strong>!{" "}
              {placed
                ? "Your order has been confirmed and is being freshly packed at our warehouse."
                : "Your order has been created and is awaiting payment confirmation."}
            </p>

            <div className="order-details-box">
              <div className="detail-row">
                <span>Order Number</span>
                <strong>#{order.order_number}</strong>
              </div>

              {order.has_free_jar && (
                <div className="detail-row detail-row-gift">
                  <span className="gift-label">🎁 First Order Gift</span>
                  <strong className="gift-value">
                    {freeItem ? `1 × ${freeItem.product_name}` : "1 × Organic Spice Jar"}
                    <span className="gift-free-pill">₹0 / FREE</span>
                  </strong>
                </div>
              )}

              <div className="detail-row">
                <span>AWB Tracking No.</span>
                <strong>{awb}</strong>
              </div>
              <div className="detail-row">
                <span>Order Status</span>
                <strong>{(order.status ?? "Pending_Payment").replaceAll("_", " ")}</strong>
              </div>
              <div className="detail-row">
                <span>Payment Method</span>
                <strong>{order.payment_method}</strong>
              </div>
              <div className="detail-row">
                <span>Payment Status</span>
                <strong>{order.payment_status ?? "Pending"}</strong>
              </div>
              <div className="detail-row">
                <span>Total Amount</span>
                <strong className="detail-total">{formatRupees(toPaise(order.total_amount))}</strong>
              </div>

              {order.users?.customer_loyalty && (
                <div className="loyalty-success-box">
                  <div className="loyalty-success-eyebrow">Pure Era Circle</div>
                  <div className="loyalty-success-balance">
                    Current balance: {order.users.customer_loyalty.points_balance.toLocaleString("en-IN")} Pure Points
                  </div>
                </div>
              )}

              {order.order_items.length > 0 && (
                <div className="detail-row detail-row-items">
                  <span>Items ({order.order_items.length})</span>
                  <ul className="detail-items-list">
                    {order.order_items.map((item, index) => (
                      <li key={`${item.product_name}:${index}`}>
                        {item.product_name} — {item.quantity ?? 1} × {item.unit_size ?? "100g"}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="detail-row">
                <span>Estimated Delivery</span>
                <strong>Within 2-4 Business Days</strong>
              </div>

              {shippingAddress && (
                <div className="detail-row">
                  <span>Delivery Address</span>
                  <strong className="detail-address">{shippingAddress}</strong>
                </div>
              )}
            </div>

            <Link href="/profile?tab=orders#tab-orders" className="btn-success-profile">
              Track Order Status in Profile →
            </Link>

            <div className="order-success-secondary-links">
              <a
                href={`https://wa.me/?text=${whatsappText}`}
                target="_blank"
                rel="noopener noreferrer"
                className="whatsapp-track-btn"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981z" />
                </svg>
                <span>Receive Live WhatsApp Shipping Updates</span>
              </a>
              <Link href="/shop" className="order-success-shop-link">
                Continue Shopping →
              </Link>
            </div>
          </div>
        </section>
      </main>
    </SiteFrame>
  );
}
