import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CouponForm } from "../../../../../../components/admin/CouponForm";
import { prisma } from "../../../../../../lib/prisma";

function toLocalDateTimeInput(d: Date | null): string {
  if (!d) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default async function AdminEditCouponPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const couponId = Number.parseInt(id, 10);
  if (!Number.isInteger(couponId) || couponId <= 0) notFound();

  const c = await prisma.coupons.findUnique({ where: { id: couponId } });
  if (!c) notFound();

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Edit Coupon: {c.code}</h1>
          <span>Update coupon rules, limits, and active status.</span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/coupons" className="btn-ap-link">
            ← Back to Coupons
          </Link>
        </div>
      </header>
      <div className="admin-container">
        <CouponForm
          initial={{
            id: c.id,
            code: c.code,
            name: c.name,
            description: c.description ?? "",
            discount_type: c.discount_type,
            discount_value: String(c.discount_value),
            max_discount_amount: c.max_discount_amount ? String(c.max_discount_amount) : "",
            min_order_amount: String(c.min_order_amount),
            start_date: toLocalDateTimeInput(c.start_date),
            expiry_date: toLocalDateTimeInput(c.expiry_date),
            total_usage_limit: c.total_usage_limit ? String(c.total_usage_limit) : "",
            customer_usage_limit: c.customer_usage_limit ? String(c.customer_usage_limit) : "",
            first_order_only: Boolean(c.first_order_only),
            status: c.status ?? "active",
          }}
        />
      </div>
    </>
  );
}
