import Link from "next/link";
import { connection } from "next/server";
import { getCrmDashboardStats } from "../../../../services/crm/crm-service";

export default async function CrmDashboardPage() {
  await connection();
  const stats = await getCrmDashboardStats();

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>CRM Dashboard</h1>
          <span>Track Instagram DM leads, creator collaborations, B2B deals, and follow-ups.</span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/crm/leads/add" className="btn-topbar-add">
            + Add New DM Lead
          </Link>
        </div>
      </header>

      <div className="admin-container" style={{ display: "grid", gap: "20px" }}>
        {!stats.tablesReady && (
          <div
            className="admin-panel-card"
            style={{
              padding: "16px 20px",
              background: "#FEF3C7",
              color: "#92400E",
              border: "1px solid #F59E0B",
            }}
          >
            <strong>CRM tables not found in local database.</strong> Run the CRM table DDL from{" "}
            <code>php/setup_crm_db.php</code> (or <code>node/DB_CHANGES.sql</code>) to enable live
            CRM storage.
          </div>
        )}

        <div className="admin-stats-grid" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
          <div className="astat-card">
            <div className="astat-info">
              <span className="astat-num">{stats.totalLeads}</span>
              <span className="astat-label">Active Leads</span>
            </div>
          </div>
          <div className="astat-card">
            <div className="astat-info">
              <span className="astat-num">{stats.creatorLeads}</span>
              <span className="astat-label">Active Creators</span>
            </div>
          </div>
          <div className="astat-card">
            <div className="astat-info">
              <span className="astat-num">{stats.businessLeads}</span>
              <span className="astat-label">B2B / Business Leads</span>
            </div>
          </div>
          <div className="astat-card">
            <div className="astat-info">
              <span className="astat-num">{stats.convertedCustomers}</span>
              <span className="astat-label">Converted / Completed</span>
            </div>
          </div>
          <div className="astat-card">
            <div className="astat-info">
              <span className="astat-num">{stats.newLeadsToday}</span>
              <span className="astat-label">New Leads Today</span>
            </div>
          </div>
          <div className="astat-card">
            <div className="astat-info">
              <span className="astat-num">{stats.samplesPending}</span>
              <span className="astat-label">Samples Pending</span>
            </div>
          </div>
          <div className="astat-card">
            <div className="astat-info">
              <span className="astat-num">{stats.samplesDispatched}</span>
              <span className="astat-label">Samples In Transit</span>
            </div>
          </div>
          <div className="astat-card">
            <div className="astat-info">
              <span className="astat-num" style={{ color: stats.overdueFollowups > 0 ? "#DC2626" : undefined }}>
                {stats.followupsDueToday} ({stats.overdueFollowups} overdue)
              </span>
              <span className="astat-label">Follow-ups Due</span>
            </div>
          </div>
        </div>

        <div className="admin-panel-card" style={{ padding: "20px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
          <Link href="/admin/crm/leads" className="btn-act btn-act-edit">
            View All Leads
          </Link>
          <Link href="/admin/crm/followups" className="btn-act btn-act-edit">
            Follow-ups Engine
          </Link>
          <Link href="/admin/crm/samples" className="btn-act btn-act-edit">
            Sample Tracking
          </Link>
          <Link href="/admin/crm/customers" className="btn-act btn-act-edit">
            Converted Customers
          </Link>
          <Link href="/admin/crm/reports" className="btn-act btn-act-edit">
            CRM Reports
          </Link>
        </div>
      </div>
    </>
  );
}
