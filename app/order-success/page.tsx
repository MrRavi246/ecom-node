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
      payment_status: true,
      payment_method: true,
      created_at: true,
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
  const placed = order.status === "Placed" && (paid || order.payment_method === "Cash on Delivery");

  return (
    <SiteFrame>
      <main className="order-success-page">
        <section className="cart-hero-section">
          <div className="cart-hero-container">
            <div className="cart-breadcrumb"><Link href="/">Home</Link> <span className="sep">›</span> <span className="current">Order Status</span></div>
            <h1 className="cart-page-title">{placed ? "Thank You for Your Order!" : "Payment Status"}</h1>
          </div>
        </section>
        <section className="cart-main-section">
          <div className="cart-main-container" style={{ display: "block", maxWidth: 850 }}>
            <div className="order-summary-card">
              <h2 className="summary-title">{placed ? "Your order has been received" : "Your order is being processed"}</h2>
              <p>Order number: <strong>{order.order_number}</strong></p>
              <p>Order status: <strong>{order.status ?? "Pending Payment"}</strong></p>
              <p>Payment status: <strong>{order.payment_status ?? "Pending"}</strong></p>
              <p>Payment method: <strong>{order.payment_method}</strong></p>
              <div className="summary-line">
                <span>Order total</span>
                <strong>{formatRupees(toPaise(order.total_amount))}</strong>
              </div>
              <h3>Items</h3>
              <ul>
                {order.order_items.map((item, index) => (
                  <li key={`${item.product_name}:${index}`}>
                    {item.product_name} — {item.quantity ?? 1} × {item.unit_size ?? "100g"}
                  </li>
                ))}
              </ul>
              <p>A confirmation email will be sent when the order is ready.</p>
              <div className="cart-action-btns">
                <Link href="/shop" className="btn-continue-shop">Continue Shopping</Link>
                <Link href="/profile#tab-orders" className="btn-continue-shop">View My Orders</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </SiteFrame>
  );
}
