import { connection } from "next/server";
import Link from "next/link";
import { DeleteUserButton } from "../../../../components/admin/DeleteUserButton";
import { prisma } from "../../../../lib/prisma";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const query = (sp.q ?? "").trim();
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const pageSize = 20;

  const where = query
    ? {
        OR: [
          { first_name: { contains: query } },
          { last_name: { contains: query } },
          { email: { contains: query } },
          { phone: { contains: query } },
        ],
      }
    : {};

  const [total, users] = await Promise.all([
    prisma.users.count({ where }),
    prisma.users.findMany({
      where,
      orderBy: { id: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        first_name: true,
        last_name: true,
        email: true,
        phone: true,
        vip_tier: true,
        email_verified: true,
        auth_provider: true,
        created_at: true,
        _count: { select: { orders: true } },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Registered Customers</h1>
          <span>View customer accounts, verification status, and order counts.</span>
        </div>
      </header>

      <div className="admin-container">
        <div className="admin-panel-card">
          <div className="ap-card-header" style={{ flexWrap: "wrap", gap: "12px" }}>
            <h2>Customers ({total})</h2>
            <form method="GET" style={{ display: "flex", gap: "8px" }}>
              <input
                type="text"
                name="q"
                defaultValue={query}
                placeholder="Name, email, phone..."
                style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #CBD5E1" }}
              />
              <button type="submit" className="btn-act btn-act-edit">
                Search
              </button>
            </form>
          </div>

          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Tier</th>
                  <th>Orders</th>
                  <th>Verified</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.length > 0 ? (
                  users.map((u) => (
                    <tr key={u.id}>
                      <td>#{u.id}</td>
                      <td>
                        <strong>
                          {u.first_name} {u.last_name}
                        </strong>
                      </td>
                      <td>{u.email}</td>
                      <td>{u.phone || "—"}</td>
                      <td>
                        <span className="cat-pill">{u.vip_tier ?? "Gold"}</span>
                      </td>
                      <td>{u._count.orders}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            u.email_verified ? "stock-in" : "stock-out"
                          }`}
                        >
                          {u.email_verified ? "Verified" : "Pending"}
                        </span>
                      </td>
                      <td>
                        {u.created_at
                          ? new Date(u.created_at).toLocaleDateString("en-IN")
                          : "—"}
                      </td>
                      <td>
                        <DeleteUserButton userId={u.id} />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={9} style={{ textAlign: "center", padding: "30px", color: "#94A3B8" }}>
                      No customers found.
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
                  href={`/admin/users?page=${page - 1}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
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
                  href={`/admin/users?page=${page + 1}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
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
