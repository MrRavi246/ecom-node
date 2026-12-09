import { connection } from "next/server";
import Link from "next/link";
import { prisma } from "../../../../../lib/prisma";
import { isCrmTableMissingError } from "../../../../../services/crm/crm-service";

export default async function CrmCustomersPage() {
  await connection();
  let leads: Array<{
    id: number;
    name: string;
    category: string;
    stage: string | null;
    mobile: string | null;
    email: string | null;
    updated_at: Date | null;
  }> = [];

  try {
    leads = await prisma.crm_leads.findMany({
      where: { stage: { in: ["Converted Customer", "Completed Collab"] } },
      orderBy: { updated_at: "desc" },
      take: 100,
    });
  } catch (err) {
    if (!isCrmTableMissingError(err)) throw err;
  }

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Converted Customers</h1>
          <span>Leads that converted into paying customers or completed collaborations.</span>
        </div>
      </header>

      <div className="admin-container">
        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Converted &amp; Completed ({leads.length})</h2>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Stage</th>
                  <th>Contact</th>
                  <th>Updated</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {leads.length > 0 ? (
                  leads.map((l) => (
                    <tr key={l.id}>
                      <td>
                        <strong>{l.name}</strong>
                      </td>
                      <td>
                        <span className="cat-pill">{l.category.replace("_", " ")}</span>
                      </td>
                      <td>{l.stage}</td>
                      <td>{[l.mobile, l.email].filter(Boolean).join(" · ") || "—"}</td>
                      <td>
                        {l.updated_at ? new Date(l.updated_at).toLocaleDateString("en-IN") : "—"}
                      </td>
                      <td>
                        <Link href={`/admin/crm/leads/${l.id}`} className="btn-act btn-act-edit">
                          Open
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "30px", color: "#94A3B8" }}>
                      No converted customers yet.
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
