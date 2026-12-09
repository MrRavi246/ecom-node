import Link from "next/link";
import { CouponForm } from "../../../../../components/admin/CouponForm";

export default function AdminAddCouponPage() {
  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Create Coupon</h1>
          <span>Add a new discount code for Pure Era customers.</span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/coupons" className="btn-ap-link">
            ← Back to Coupons
          </Link>
        </div>
      </header>
      <div className="admin-container">
        <CouponForm />
      </div>
    </>
  );
}
