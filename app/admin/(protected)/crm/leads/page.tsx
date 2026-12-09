import { connection } from "next/server";
import Link from "next/link";
import type { crm_leads_category } from "../../../../../generated/prisma/client";
import { prisma } from "../../../../../lib/prisma";
import { isCrmTableMissingError } from "../../../../../services/crm/crm-service";

export default async function CrmLeadsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string; page?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const query = (sp.q ?? "").trim();
  const category = (sp.category ?? "").trim();
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const pageSize = 25;

  const where = {
    ...(category === "Normal_Person" || category === "Creator" || category === "Business"
      ? { category: category as crm_leads_category }
      : {}),
    ...(query
      ? {
          OR: [
            { name: { contains: query } },
            { instagram_username: { contains: query } },
            { mobile: { contains: query } },
            { email: { contains: query } },
          ],
        }
      : {}),
  };

  let total = 0;
  let leads: Array<{
    id: number;
    name: string;
    instagram_username: string | null;
    mobile: string | null;
    email: string | null;
    category: crm_leads_category;
    stage: string | null;
    assigned_admin: string | null;
    created_at: Date | null;
  }> = [];

  try {
    [total, leads] = await Promise.all([
      prisma.crm_leads.count({ where }),
      prisma.crm_leads.findMany({
        where,
        orderBy: { id: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true,
          name: true,
          instagram_username: true,
          mobile: true,
          email: true,
          category: true,
          stage: true,
          assigned_admin: true,
          created_at: true,
        },
      }),
    ]);
  } catch (err) {
    if (!isCrmTableMissingError(err)) throw err;
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>All Leads Directory</h1>
          <span>Manage Instagram DM, Creator, and B2B leads.</span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/crm/leads/add" className="btn-topbar-add">
            + Add New DM Lead
          </Link>
        </div>
      </header>

      <div className="admin-container">
        <div className="admin-panel-card">
          <div className="ap-card-header" style={{ flexWrap: "wrap", gap: "12px" }}>
            <h2>Leads ({total})</h2>
            <form method="GET" style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
              <input
                type="text"
                name="q"
                defaultValue={query}
                placeholder="Name, IG, phone, email..."
                style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #CBD5E1" }}
              />
              <select
                name="category"
                defaultValue={category}
                style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #CBD5E1" }}
              >
                <option value="">All Categories</option>
                <option value="Normal_Person">Normal Person</option>
                <option value="Creator">Creator</option>
                <option value="Business">Business</option>
              </select>
              <button type="submit" className="btn-act btn-act-edit">
                Filter
              </button>
            </form>
          </div>

          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Instagram / Contact</th>
                  <th>Category</th>
                  <th>Stage</th>
                  <th>Owner</th>
                  <th>Created</th>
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
                        {l.instagram_username && <div>@{l.instagram_username}</div>}
                        <small style={{ color: "#64748B" }}>
                          {[l.mobile, l.email].filter(Boolean).join(" · ") || "—"}
                        </small>
                      </td>
                      <td>
                        <span className="cat-pill">{l.category.replace("_", " ")}</span>
                      </td>
                      <td>{l.stage ?? "New DM"}</td>
                      <td>{l.assigned_admin ?? "Admin"}</td>
                      <td>
                        {l.created_at
                          ? new Date(l.created_at).toLocaleDateString("en-IN")
                          : "—"}
                      </td>
                      <td>
                        <div className="action-btns">
                          <Link href={`/admin/crm/leads/${l.id}`} className="btn-act btn-act-edit">
                            Open
                          </Link>
                          <Link
                            href={`/admin/crm/leads/${l.id}/edit`}
                            className="btn-act btn-act-edit"
                          >
                            Edit
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} style={{ textAlign: "center", padding: "30px", color: "#94A3B8" }}>
                      No leads found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div style={{ display: "flex", gap: "8px", padding: "16px", justifyContent: "flex-end" }}>
              {page > 1 && (
                <Link
                  href={`/admin/crm/leads?page=${page - 1}`}
                  className="btn-act btn-act-edit"
                >
                  Previous
                </Link>
              )}
              <span style={{ alignSelf: "center", fontSize: "13px", color: "#64748B" }}>
                Page {page} of {totalPages}
              </span>
              {page < totalPages && (
                <Link
                  href={`/admin/crm/leads?page=${page + 1}`}
                  className="btn-act btn-act-edit"
                >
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
