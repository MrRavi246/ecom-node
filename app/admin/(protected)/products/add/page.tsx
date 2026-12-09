import Link from "next/link";
import { ProductForm } from "../../../../../components/admin/ProductForm";

export default function AdminAddProductPage() {
  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Add New Product</h1>
          <span>Create a new product and configure pack-size variants.</span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/products" className="btn-ap-link">
            ← Back to Products
          </Link>
        </div>
      </header>
      <div className="admin-container">
        <ProductForm />
      </div>
    </>
  );
}
