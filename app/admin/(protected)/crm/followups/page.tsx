import { connection } from "next/server";
import Link from "next/link";
import { CrmFollowupActions } from "../../../../../components/admin/CrmFollowupActions";
import { prisma } from "../../../../../lib/prisma";
import { isCrmTableMissingError } from "../../../../../services/crm/crm-service";

export default async function CrmFollowupsPage() {
  await connection();
  let followups: Array<{
    id: number;
    lead_id: number;
    followup_type: string | null;
    due_date: Date;
    priority: string | null;
    status: string | null;
    notes: string | null;
    crm_leads: { name: string; category: string };
  }> = [];

  try {
    followups = await prisma.crm_followups.findMany({
      orderBy: [{ status: "asc" }, { due_date: "asc" }],
      take: 100,
      include: { crm_leads: { select: { name: true, category: true } } },
    });
  } catch (err) {
    if (!isCrmTableMissingError(err)) throw err;
  }

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Follow-ups Engine</h1>
          <span>Track scheduled calls, DMs, and overdue follow-ups.</span>
        </div>
      </header>

      <div className="admin-container">
        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Follow-ups ({followups.length})</h2>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Type</th>
                  <th>Due Date</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Notes</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {followups.length > 0 ? (
                  followups.map((f) => (
                    <tr key={f.id}>
                      <td>
                        <Link href={`/admin/crm/leads/${f.lead_id}`}>
                          <strong>{f.crm_leads.name}</strong>
                        </Link>
                      </td>
                      <td>{f.followup_type ?? "Call"}</td>
                      <td>{new Date(f.due_date).toLocaleDateString("en-IN")}</td>
                      <td>
                        <span className="cat-pill">{f.priority ?? "Medium"}</span>
                      </td>
                      <td>{f.status ?? "Pending"}</td>
                      <td>{f.notes ?? "—"}</td>
                      <td>
                        {f.status === "Pending" || f.status === "Overdue" ? (
                          <CrmFollowupActions followupId={f.id} />
                        ) : (
                          "—"
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: "30px", color: "#94A3B8" }}>
                      No follow-ups scheduled.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
