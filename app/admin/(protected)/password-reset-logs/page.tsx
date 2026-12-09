import { connection } from "next/server";
import { prisma } from "../../../../lib/prisma";

export default async function AdminPasswordResetLogsPage() {
  await connection();
  const logs = await prisma.password_reset_logs.findMany({
    orderBy: { id: "desc" },
    take: 100,
    select: {
      id: true,
      email: true,
      ip_address: true,
      status: true,
      created_at: true,
    },
  });

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Password Reset Logs</h1>
          <span>Audit trail of password reset requests (tokens are never displayed).</span>
        </div>
      </header>

      <div className="admin-container">
        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Recent Events ({logs.length})</h2>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Email</th>
                  <th>IP Address</th>
                  <th>Status</th>
                  <th>Timestamp</th>
                </tr>
              </thead>
              <tbody>
                {logs.length > 0 ? (
                  logs.map((log) => (
                    <tr key={log.id}>
                      <td>#{log.id}</td>
                      <td>{log.email}</td>
                      <td>{log.ip_address}</td>
                      <td>
                        <span className="cat-pill">{log.status}</span>
                      </td>
                      <td>
                        {log.created_at
                          ? new Date(log.created_at).toLocaleString("en-IN")
                          : "—"}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "30px", color: "#94A3B8" }}>
                      No password reset logs recorded.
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
