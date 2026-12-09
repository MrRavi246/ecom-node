import Link from "next/link";
import { CrmLeadForm } from "../../../../../../components/admin/CrmLeadForm";

export default function CrmAddLeadPage() {
  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Add New DM Lead</h1>
          <span>Log a new Instagram DM, Creator, or B2B inquiry with duplicate detection.</span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/crm/leads" className="btn-ap-link">
            ← Back to Leads
          </Link>
        </div>
      </header>
      <div className="admin-container">
        <CrmLeadForm />
      </div>
    </>
  );
}
