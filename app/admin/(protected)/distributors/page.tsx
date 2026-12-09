import { connection } from "next/server";
import Link from "next/link";
import { DistributorRowActions } from "../../../../components/admin/DistributorRowActions";
import { prisma } from "../../../../lib/prisma";

export default async function AdminDistributorsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const pageSize = 20;

  const [total, rows] = await Promise.all([
    prisma.distributors.count(),
    prisma.distributors.findMany({
      orderBy: { id: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Distributor Requests</h1>
          <span>Review B2B distributor inquiries and update approval status.</span>
        </div>
      </header>

      <div className="admin-container">
        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Inquiries ({total})</h2>
          </div>

          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name / Company</th>
                  <th>Contact</th>
                  <th>Location</th>
                  <th>Type / Exp</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rows.length > 0 ? (
                  rows.map((d) => (
                    <tr key={d.id}>
                      <td>
                        <strong>{d.full_name}</strong>
                        {d.company_name && (
                          <div style={{ fontSize: "12px", color: "#64748B" }}>
                            {d.company_name}
                          </div>
                        )}
                      </td>
                      <td>
                        <div>{d.email}</div>
                        <small style={{ color: "#64748B" }}>{d.phone}</small>
                      </td>
                      <td>
                        {d.city}, {d.state}
                      </td>
                      <td>
                        <div>{d.business_type ?? "—"}</div>
                        <small style={{ color: "#64748B" }}>{d.experience_years ?? ""}</small>
                      </td>
                      <td>
                        <span className="cat-pill">{d.status ?? "Pending"}</span>
                      </td>
                      <td>
                        {d.created_at
                          ? new Date(d.created_at).toLocaleDateString("en-IN")
                          : "—"}
                      </td>
                      <td>
                        <DistributorRowActions id={d.id} initialStatus={d.status ?? "Pending"} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: "30px", color: "#94A3B8" }}>
                      No distributor inquiries yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div style={{ display: "flex", gap: "8px", padding: "16px", justifyContent: "flex-end" }}>
              {page > 1 && (
                <Link href={`/admin/distributors?page=${page - 1}`} className="btn-act btn-act-edit">
                  Previous
                </Link>
              )}
              <span style={{ alignSelf: "center", fontSize: "13px", color: "#64748B" }}>
                Page {page} of {totalPages}
              </span>
              {page < totalPages && (
                <Link href={`/admin/distributors?page=${page + 1}`} className="btn-act btn-act-edit">
                  Next
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
