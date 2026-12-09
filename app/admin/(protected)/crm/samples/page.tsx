import { connection } from "next/server";
import Link from "next/link";
import { CrmSampleActions } from "../../../../../components/admin/CrmSampleActions";
import { prisma } from "../../../../../lib/prisma";
import { isCrmTableMissingError } from "../../../../../services/crm/crm-service";

export default async function CrmSamplesPage() {
  await connection();
  let samples: Array<{
    id: number;
    lead_id: number;
    products_sent: string;
    quantity: number | null;
    approval_status: string | null;
    delivery_status: string | null;
    tracking_number: string | null;
    crm_leads: { name: string; category: string };
  }> = [];

  try {
    samples = await prisma.crm_samples.findMany({
      orderBy: { id: "desc" },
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
          <h1>Sample Tracking</h1>
          <span>Approve and track creator &amp; B2B product sample dispatches.</span>
        </div>
      </header>

      <div className="admin-container">
        <div className="admin-panel-card">
          <div className="ap-card-header">
            <h2>Sample Requests ({samples.length})</h2>
          </div>
          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Products</th>
                  <th>Qty</th>
                  <th>Tracking</th>
                  <th>Approval &amp; Delivery</th>
                </tr>
              </thead>
              <tbody>
                {samples.length > 0 ? (
                  samples.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <Link href={`/admin/crm/leads/${s.lead_id}`}>
                          <strong>{s.crm_leads.name}</strong>
                        </Link>
                      </td>
                      <td>{s.products_sent}</td>
                      <td>{s.quantity ?? 1}</td>
                      <td>{s.tracking_number ?? "—"}</td>
                      <td>
                        <CrmSampleActions
                          sampleId={s.id}
                          initialApproval={s.approval_status ?? "Pending"}
                          initialDelivery={s.delivery_status ?? "Processing"}
                        />
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} style={{ textAlign: "center", padding: "30px", color: "#94A3B8" }}>
                      No sample requests found.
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
