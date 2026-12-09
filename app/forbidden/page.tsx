import Link from "next/link";
import { SiteFrame } from "../../components/storefront/SiteFrame";

export default function ForbiddenPage() {
  return (
    <SiteFrame>
      <main className="policy-page-wrapper" style={{ textAlign: "center", padding: "80px 20px" }}>
        <div className="policy-card" style={{ maxWidth: "520px", margin: "0 auto" }}>
          <h1>Access Denied</h1>
          <p>Your account or admin role does not grant access to this page.</p>
          <p style={{ marginTop: "20px" }}>
            <Link href="/" className="btn-auth-submit" style={{ display: "inline-block", textDecoration: "none", padding: "12px 24px" }}>
              ← Return to Home
            </Link>
          </p>
        </div>
      </main>
    </SiteFrame>
  );
}
