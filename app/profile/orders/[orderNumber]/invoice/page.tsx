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
        <section className="profile-dashboard-section">
          <div className="profile-dashboard-container">
            <article className="order-history-card">
              <header className="panel-header">
                <div>
                  <h1 className="panel-title">Pure Era Order Invoice</h1>
                  <p>Order #{order.order_number} · {date}</p>
                </div>
                <PrintInvoiceButton />
              </header>
              <div className="invoice-address">
                <h2>Delivery address</h2>
                <p>{order.shipping_name}</p>
                <p>
                  {order.shipping_address_line1}
                  {order.shipping_address_line2 ? `, ${order.shipping_address_line2}` : ""}
                </p>
                <p>{order.shipping_city}, {order.shipping_state} {order.shipping_pincode}</p>
                <p>{order.shipping_phone}</p>
              </div>
              <div className="invoice-status">
                <span>Order status: {order.status ?? "Pending Payment"}</span>
                <span>Payment: {order.payment_method} · {order.payment_status ?? "Pending"}</span>
              </div>
              <div className="invoice-items">
                <div className="invoice-row invoice-header">
                  <strong>Item</strong><strong>Qty</strong><strong>Unit price</strong><strong>Amount</strong>
                </div>
                {order.order_items.map((item, index) => {
                  const quantity = item.quantity ?? 1;
                  const unitPaise = toPaise(item.price);
                  return (
                    <div className="invoice-row" key={`${item.product_name}:${index}`}>
                      <span>{item.product_name}{item.unit_size ? ` · ${item.unit_size}` : ""}</span>
                      <span>{quantity}</span>
                      <span>{formatRupees(unitPaise)}</span>
                      <span>{formatRupees(unitPaise * quantity)}</span>
                    </div>
                  );
                })}
              </div>
              <div className="invoice-totals">
                <p><span>Subtotal</span><strong>{formatRupees(toPaise(order.subtotal_amount ?? order.total_amount))}</strong></p>
                <p><span>Shipping</span><strong>{formatRupees(toPaise(order.shipping_amount ?? 0))}</strong></p>
                {order.coupon_code && Number(order.coupon_discount_amount ?? 0) > 0 && (
                  <p><span>Coupon ({order.coupon_code})</span><strong>−{formatRupees(toPaise(order.coupon_discount_amount ?? 0))}</strong></p>
                )}
                <p className="invoice-total"><span>Order total</span><strong>{formatRupees(toPaise(order.total_amount))}</strong></p>
              </div>
              <Link href="/profile?tab=orders#tab-orders" className="btn-prof-shop no-print">Back to your orders</Link>
            </article>
          </div>
        </section>
      </main>
      <style>{`
        @media print {
          .site-header, .site-footer, .preloader, .no-print, button { display: none !important; }
          .order-invoice-page, .profile-dashboard-section, .profile-dashboard-container { margin: 0 !important; padding: 0 !important; }
          .order-history-card { box-shadow: none !important; border: 0 !important; }
        }
        .invoice-row { display: grid; grid-template-columns: minmax(0, 1fr) 60px 120px 120px; gap: 12px; padding: 12px 0; border-bottom: 1px solid #E2E8F0; }
        .invoice-header { border-bottom: 2px solid #1A241E; }
        .invoice-address, .invoice-status, .invoice-totals { margin: 24px 0; }
        .invoice-totals { max-width: 420px; margin-left: auto; }
        .invoice-totals p { display: flex; justify-content: space-between; gap: 16px; }
        .invoice-total { border-top: 2px solid #1A241E; padding-top: 12px; font-size: 1.15rem; }
        @media (max-width: 640px) {
          .invoice-row { grid-template-columns: minmax(0, 1fr) 38px 80px 84px; gap: 6px; font-size: 12px; }
        }
      `}</style>
    </SiteFrame>
  );
}
