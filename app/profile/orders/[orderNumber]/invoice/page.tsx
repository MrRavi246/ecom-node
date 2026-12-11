import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { z } from "zod";
import { auth } from "@/auth";
import { PrintInvoiceButton } from "@/components/account/PrintInvoiceButton";
import { SiteFrame } from "@/components/storefront/SiteFrame";
import { prisma } from "@/lib/prisma";
import { formatRupees, toPaise } from "@/services/checkout/money";

export const metadata: Metadata = {
  title: { absolute: "Order Invoice | Pure Era Spices" },
  robots: { index: false, follow: false },
};

const orderNumberSchema = z.string().regex(/^PE-[A-F0-9]{32}$/);

export default async function InvoicePage({
  params,
}: {
  params: Promise<{ orderNumber: string }>;
}) {
  const session = await auth();
  const userId = Number(session?.user.id);
  if (session?.user.accountType !== "customer" || !Number.isSafeInteger(userId) || userId <= 0) {
    redirect("/login");
  }

  const { orderNumber } = await params;
  const parsedOrderNumber = orderNumberSchema.safeParse(orderNumber);
  if (!parsedOrderNumber.success) notFound();

  const order = await prisma.orders.findFirst({
    where: { user_id: userId, order_number: parsedOrderNumber.data },
    select: {
      order_number: true,
      total_amount: true,
      subtotal_amount: true,
      shipping_amount: true,
      coupon_code: true,
      coupon_discount_amount: true,
      status: true,
      payment_method: true,
      payment_status: true,
      created_at: true,
      shipping_name: true,
      shipping_address_line1: true,
      shipping_address_line2: true,
      shipping_city: true,
      shipping_state: true,
      shipping_pincode: true,
      shipping_phone: true,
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

  const date = order.created_at
    ? new Intl.DateTimeFormat("en-IN", { dateStyle: "long" }).format(order.created_at)
    : "—";

  return (
    <SiteFrame>
      <main className="order-invoice-page">
        <section className="order-invoice-section">
          <div className="order-invoice-container">
            <article className="order-invoice-card">
              <header className="order-invoice-header">
                <div className="order-invoice-brand">
                  <span className="order-invoice-logo">Pure Era</span>
                  <span className="order-invoice-tagline">100% Pure &amp; Natural Spices</span>
                </div>
                <div className="order-invoice-meta">
                  <h1 className="order-invoice-title">TAX INVOICE</h1>
                  <p className="order-invoice-number"><strong>Order #:</strong> {order.order_number}</p>
                  <p className="order-invoice-date"><strong>Date:</strong> {date}</p>
                </div>
              </header>

              <div className="order-invoice-info-grid">
                <div className="order-invoice-box">
                  <h2>Delivery Address</h2>
                  <p className="order-invoice-name">{order.shipping_name}</p>
                  <p>
                    {order.shipping_address_line1}
                    {order.shipping_address_line2 ? `, ${order.shipping_address_line2}` : ""}
                  </p>
                  <p>{order.shipping_city}, {order.shipping_state} {order.shipping_pincode}</p>
                  <p>{order.shipping_phone}</p>
                </div>

                <div className="order-invoice-box">
                  <h2>Order &amp; Payment</h2>
                  <p>
                    <span>Order Status:</span>{" "}
                    <strong>{(order.status ?? "Pending_Payment").replaceAll("_", " ")}</strong>
                  </p>
                  <p>
                    <span>Payment Method:</span>{" "}
                    <strong>{order.payment_method}</strong>
                  </p>
                  <p>
                    <span>Payment Status:</span>{" "}
                    <strong>{order.payment_status ?? "Pending"}</strong>
                  </p>
                </div>
              </div>

              <div className="order-invoice-table-wrap">
                <table className="order-invoice-table">
                  <thead>
                    <tr>
                      <th>Description</th>
                      <th className="col-qty">Qty</th>
                      <th className="col-price">Unit Price</th>
                      <th className="col-total">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.order_items.map((item, index) => {
                      const quantity = item.quantity ?? 1;
                      const unitPaise = toPaise(item.price);
                      return (
                        <tr key={`${item.product_name}:${index}`}>
                          <td>
                            <span className="invoice-item-name">{item.product_name}</span>
                            {item.unit_size && <span className="invoice-item-unit"> · {item.unit_size}</span>}
                          </td>
                          <td className="col-qty">{quantity}</td>
                          <td className="col-price">{formatRupees(unitPaise)}</td>
                          <td className="col-total">{formatRupees(unitPaise * quantity)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="order-invoice-totals">
                <p>
                  <span>Subtotal</span>
                  <strong>{formatRupees(toPaise(order.subtotal_amount ?? order.total_amount))}</strong>
                </p>
                <p>
                  <span>Shipping</span>
                  <strong>{formatRupees(toPaise(order.shipping_amount ?? 0))}</strong>
                </p>
                {order.coupon_code && Number(order.coupon_discount_amount ?? 0) > 0 && (
                  <p className="invoice-discount-row">
                    <span>Coupon ({order.coupon_code})</span>
                    <strong>−{formatRupees(toPaise(order.coupon_discount_amount ?? 0))}</strong>
                  </p>
                )}
                <p className="order-invoice-grand-total">
                  <span>Order Total</span>
                  <strong>{formatRupees(toPaise(order.total_amount))}</strong>
                </p>
              </div>

              <footer className="order-invoice-footer no-print">
                <Link href="/profile?tab=orders#tab-orders" className="btn-prof-shop prof-btn-outline">
                  ← Back to Your Orders
                </Link>
                <PrintInvoiceButton />
              </footer>
            </article>
          </div>
        </section>
      </main>
    </SiteFrame>
  );
}
