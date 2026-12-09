import { connection } from "next/server";
import { LoyaltySettingsForm } from "../../../../components/admin/LoyaltySettingsForm";
import { prisma } from "../../../../lib/prisma";

export default async function AdminLoyaltyPage() {
  await connection();
  const [settings, tiers, recentTx] = await Promise.all([
    prisma.loyalty_settings.findMany({ orderBy: { setting_key: "asc" } }),
    prisma.loyalty_tiers.findMany({ orderBy: { sort_order: "asc" } }),
    prisma.loyalty_transactions.findMany({
      orderBy: { id: "desc" },
      take: 30,
      include: {
        users_loyalty_transactions_customer_idTousers: {
          select: { first_name: true, last_name: true, email: true },
        },
      },
    }),
  ]);

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Loyalty Program</h1>
          <span>Manage loyalty settings, VIP tiers, and recent points ledger activity.</span>
        </div>
      </header>

      <div className="admin-container" style={{ display: "grid", gap: "20px" }}>
        <LoyaltySettingsForm
          initialSettings={settings.map((s) => ({
            key: s.setting_key,
            value: s.setting_value ?? "",
          }))}
        />

        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Loyalty Tiers ({tiers.length})</h2>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Level</th>
                  <th>Tier Name</th>
                  <th>Min Spend</th>
                  <th>Points / ₹100</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {tiers.map((t) => (
                  <tr key={t.id}>
                    <td>{t.level}</td>
                    <td>
                      <strong>{t.name}</strong>
                    </td>
                    <td>₹{Number(t.minimum_spend).toFixed(2)}</td>
                    <td>{t.points_per_100 ? String(t.points_per_100) : "—"}</td>
                    <td>
                      <span
                        className={`status-badge ${
                          t.status === "active" ? "stock-in" : "stock-out"
                        }`}
                      >
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Recent Points Transactions</h2>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Points</th>
                  <th>Balance After</th>
                  <th>Reason</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {recentTx.map((tx) => {
                  const u = tx.users_loyalty_transactions_customer_idTousers;
                  return (
                    <tr key={tx.id}>
                      <td>
                        <div>
                          <strong>
                            {u.first_name} {u.last_name}
                          </strong>
                        </div>
                        <small style={{ color: "#64748B" }}>{u.email}</small>
                      </td>
                      <td>
                        <span className="cat-pill">{tx.type}</span>
                      </td>
                      <td>
                        <strong>{tx.points}</strong>
                      </td>
                      <td>{tx.balance_after}</td>
                      <td>{tx.reference ?? "—"}</td>
                      <td>
                        {tx.created_at
                          ? new Date(tx.created_at).toLocaleDateString("en-IN")
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}
