import { connection } from "next/server";
import { AdminLoginForm } from "../../../components/auth/login-form";

export const instant = false;

export default async function AdminLoginPage() {
  await connection();
  return (
    <div className="admin-login-page">
      <div className="admin-login-card">
        <div className="admin-login-header">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/images/logo/Pure%20Era.webp"
            alt="Pure Era Admin Logo"
            className="admin-logo"
          />
          <span className="admin-badge">CONTROL CENTER</span>
          <h2>Pure Era Admin Sign In</h2>
          <p>Enter your credentials to manage products and orders.</p>
        </div>

        <AdminLoginForm />
      </div>
    </div>
  );
}
