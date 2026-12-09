import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";
import { signOut } from "../../../auth";
import { AdminShell } from "../../../components/admin/AdminShell";
import { requireAdmin } from "../../../lib/auth/authorization";
import { prisma } from "../../../lib/prisma";

export const instant = false;

export default async function ProtectedAdminLayout({ children }: { children: ReactNode }) {
  await connection();
  const admin = await requireAdmin("admin:access");

  let pendingDistributors = 0;
  let crmDueFollowups = 0;
  let crmPendingSamples = 0;

  try {
    pendingDistributors = await prisma.distributors.count({
      where: { status: "Pending" },
    });
  } catch {
    pendingDistributors = 0;
  }

  try {
    [crmDueFollowups, crmPendingSamples] = await Promise.all([
      prisma.crm_followups.count({
        where: { status: "Pending", due_date: { lte: new Date() } },
      }),
      prisma.crm_samples.count({
        where: {
          OR: [{ approval_status: "Pending" }, { delivery_status: "Dispatched" }],
        },
      }),
    ]);
  } catch {
    crmDueFollowups = 0;
    crmPendingSamples = 0;
  }

  async function handleSignOut() {
    "use server";
    await signOut({ redirectTo: "/admin/login" });
  }

  return (
    <AdminShell
      username={admin.username ?? "Admin"}
      role={admin.role ?? "Super Admin"}
      pendingDistributors={pendingDistributors}
      crmDueFollowups={crmDueFollowups}
      crmPendingSamples={crmPendingSamples}
      onSignOut={handleSignOut}
    >
      <Suspense fallback={<div style={{ padding: "24px" }}>Loading...</div>}>
        {children}
      </Suspense>
    </AdminShell>
  );
}
