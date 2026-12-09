import type { ReactNode } from "react";
import { AdminSidebar, type AdminSidebarProps } from "./AdminSidebar";

export function AdminShell({
  children,
  ...sidebarProps
}: AdminSidebarProps & { children: ReactNode }) {
  return (
    <div className="admin-body">
      <AdminSidebar {...sidebarProps} />
      <main className="admin-main">{children}</main>
    </div>
  );
}
