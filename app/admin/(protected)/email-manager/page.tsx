import { connection } from "next/server";
import { ProcessQueueButton } from "../../../../components/admin/ProcessQueueButton";
import { prisma } from "../../../../lib/prisma";

export default async function AdminEmailManagerPage() {
  await connection();
  const [pendingCount, sentCount, failedCount, queueRows, logRows] = await Promise.all([
    prisma.mail_queue.count({ where: { status: "pending" } }),
    prisma.mail_logs.count({ where: { status: "sent" } }),
    prisma.mail_logs.count({ where: { status: "failed" } }),
    prisma.mail_queue.findMany({ orderBy: { id: "desc" }, take: 30 }),
    prisma.mail_logs.findMany({ orderBy: { id: "desc" }, take: 30 }),
  ]);

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Email Manager</h1>
          <span>Monitor queued emails, delivery logs, and manually process pending jobs.</span>
        </div>
        <div className="topbar-actions">
          <ProcessQueueButton />
        </div>
      </header>

      <div className="admin-container" style={{ display: "grid", gap: "20px" }}>
        <div className="admin-stats-grid" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
          <div className="astat-card">
            <div className="astat-info">
              <span className="astat-num">{pendingCount}</span>
              <span className="astat-label">Pending in Queue</span>
            </div>
          </div>
          <div className="astat-card">
            <div className="astat-info">
              <span className="astat-num">{sentCount}</span>
              <span className="astat-label">Total Sent</span>
            </div>
          </div>
          <div className="astat-card">
            <div className="astat-info">
              <span className="astat-num">{failedCount}</span>
              <span className="astat-label">Failed Deliveries</span>
            </div>
          </div>
        </div>

        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Recent Queue ({queueRows.length})</h2>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Recipient</th>
                  <th>Template</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Attempts</th>
                </tr>
              </thead>
              <tbody>
                {queueRows.map((q) => (
                  <tr key={q.id}>
                    <td>#{q.id}</td>
                    <td>{q.recipient_email}</td>
                    <td>
                      <span className="cat-pill">{q.template_name}</span>
                    </td>
                    <td>{q.subject}</td>
                    <td>{q.status}</td>
                    <td>
                      {q.attempts ?? 0} / {q.max_attempts ?? 3}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Recent Delivery Logs ({logRows.length})</h2>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Recipient</th>
                  <th>Template</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Sent At</th>
                </tr>
              </thead>
              <tbody>
                {logRows.map((l) => (
                  <tr key={l.id}>
                    <td>{l.recipient_email}</td>
                    <td>{l.template_name}</td>
                    <td>{l.subject}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          l.status === "sent" ? "stock-in" : "stock-out"
                        }`}
                      >
                        {l.status}
                      </span>
                    </td>
                    <td>{l.sent_at ? new Date(l.sent_at).toLocaleString("en-IN") : "—"}</td>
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
