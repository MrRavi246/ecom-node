import { connection } from "next/server";
import { prisma } from "../../../../../lib/prisma";
import { isCrmTableMissingError } from "../../../../../services/crm/crm-service";

export default async function CrmReportsPage() {
  await connection();
  let byCategory: Array<{ category: string; count: number }> = [];
  let byStage: Array<{ stage: string | null; count: number }> = [];

  try {
    const [catRows, stageRows] = await Promise.all([
      prisma.crm_leads.groupBy({ by: ["category"], _count: { id: true } }),
      prisma.crm_leads.groupBy({ by: ["stage"], _count: { id: true } }),
    ]);
    byCategory = catRows.map((r) => ({ category: r.category, count: r._count.id }));
    byStage = stageRows.map((r) => ({ stage: r.stage, count: r._count.id }));
  } catch (err) {
    if (!isCrmTableMissingError(err)) throw err;
  }

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>CRM Analytics &amp; Reports</h1>
          <span>Pipeline breakdown by lead category and stage.</span>
        </div>
      </header>

      <div className="admin-container" style={{ display: "grid", gap: "20px" }}>
        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Leads by Category</h2>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {byCategory.map((r) => (
                  <tr key={r.category}>
                    <td>{r.category.replace("_", " ")}</td>
                    <td>
                      <strong>{r.count}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Leads by Pipeline Stage</h2>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Stage</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {byStage.map((r, i) => (
                  <tr key={r.stage ?? i}>
                    <td>{r.stage ?? "Unassigned"}</td>
                    <td>
                      <strong>{r.count}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
