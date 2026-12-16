"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export interface AdminSidebarProps {
  username: string;
  role: string;
  pendingDistributors: number;
  crmDueFollowups: number;
  crmPendingSamples: number;
  onSignOut: () => Promise<void>;
  onHideDesktop?: () => void;
  onCloseMobile?: () => void;
}

export function AdminSidebar({
  username,
  role,
  pendingDistributors,
  crmDueFollowups,
  crmPendingSamples,
  onSignOut,
  onHideDesktop,
  onCloseMobile,
}: AdminSidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string, exact = false) => {
    if (exact) {
      return pathname === href;
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <aside className="admin-sidebar">
      <div className="sidebar-brand">
        <div className="sidebar-brand-row">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/images/logo/Pure%20Era.webp"
            alt="Pure Era Logo"
            className="sidebar-logo"
          />
          <div className="sidebar-toggle-actions">
            {onHideDesktop && (
              <button
                type="button"
                className="sidebar-collapse-btn desktop-only"
                aria-label="Hide sidebar"
                title="Hide sidebar"
                onClick={onHideDesktop}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
                  <rect x="3" y="3" width="18" height="18" rx="3" />
                  <line x1="9" y1="3" x2="9" y2="21" />
                  <polyline points="16 9 13 12 16 15" />
                </svg>
              </button>
            )}
            {onCloseMobile && (
              <button
                type="button"
                className="sidebar-collapse-btn mobile-only"
                aria-label="Close sidebar"
                title="Close sidebar"
                onClick={onCloseMobile}
              >
                ✕
              </button>
            )}
          </div>
        </div>
        <span className="sidebar-badge">ADMIN PANEL</span>
      </div>

      <div className="sidebar-user-info">
        <div className="s-avatar">{(username || "AP").slice(0, 2).toUpperCase()}</div>
        <div className="s-user-text">
          <strong>{username || "Admin"}</strong>
          <span>{role || "Super Admin"}</span>
        </div>
      </div>

      <nav
        className="sidebar-nav"
        onClick={(e) => {
          if (onCloseMobile && (e.target as HTMLElement).closest("a")) {
            onCloseMobile();
          }
        }}
      >
        <div className="nav-section-title">MAIN MENU</div>
        <ul className="nav-list">
          <li className={isActive("/admin", true) ? "active" : ""}>
            <Link href="/admin" title="Dashboard Overview">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
              </svg>
              <span>Dashboard Overview</span>
            </Link>
          </li>
          <li className={isActive("/admin/products") ? "active" : ""}>
            <Link href="/admin/products" title="Products Manager">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                <polyline points="3.29 7 12 12 20.71 7" />
                <line x1="12" y1="22" x2="12" y2="12" />
              </svg>
              <span>Products Manager</span>
            </Link>
          </li>
          <li className={isActive("/admin/blogs") ? "active" : ""}>
            <Link href="/admin/blogs" title="Blog Posts Manager">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              <span>Blog Posts Manager</span>
            </Link>
          </li>
          <li className={isActive("/admin/orders") ? "active" : ""}>
            <Link href="/admin/orders" title="Orders & Shipments">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>
              <span>Orders &amp; Shipments</span>
            </Link>
          </li>
          <li className={isActive("/admin/loyalty") ? "active" : ""}>
            <Link href="/admin/loyalty" title="Loyalty Program">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
              <span>Loyalty Program</span>
            </Link>
          </li>
          <li className={isActive("/admin/coupons") ? "active" : ""}>
            <Link href="/admin/coupons" title="Coupons & Discounts">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
                <line x1="7" y1="7" x2="7.01" y2="7" />
              </svg>
              <span>Coupons &amp; Discounts</span>
            </Link>
          </li>
          <li className={isActive("/admin/users") ? "active" : ""}>
            <Link href="/admin/users" title="Registered Customers">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span>Registered Customers</span>
            </Link>
          </li>
          <li className={isActive("/admin/distributors") ? "active" : ""}>
            <Link
              href="/admin/distributors"
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
                <span>Distributor Requests</span>
              </div>
              {pendingDistributors > 0 && (
                <span
                  style={{
                    background: "#EF4444",
                    color: "#FFF",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: "12px",
                    marginLeft: "auto",
                  }}
                >
                  {pendingDistributors}
                </span>
              )}
            </Link>
          </li>
          <li className={isActive("/admin/password-reset-logs") ? "active" : ""}>
            <Link href="/admin/password-reset-logs">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>
              <span>Password Reset Logs</span>
            </Link>
          </li>
          <li className={isActive("/admin/email-manager") ? "active" : ""}>
            <Link href="/admin/email-manager" title="Email Manager">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                <polyline points="22,6 12,13 2,6" />
              </svg>
              <span>Email Manager</span>
            </Link>
          </li>
        </ul>

        <div className="nav-section-title">CRM MANAGEMENT</div>
        <ul className="nav-list">
          <li className={isActive("/admin/crm", true) ? "active" : ""}>
            <Link href="/admin/crm" title="CRM Dashboard">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M3 3v18h18" />
                <path d="m19 9-5 5-4-4-3 3" />
              </svg>
              <span>CRM Dashboard</span>
            </Link>
          </li>
          <li
            className={
              isActive("/admin/crm/leads") && !isActive("/admin/crm/leads/add", true)
                ? "active"
                : ""
            }
          >
            <Link href="/admin/crm/leads" title="All Leads Directory">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span>All Leads Directory</span>
            </Link>
          </li>
          <li className={isActive("/admin/crm/leads/add", true) ? "active" : ""}>
            <Link href="/admin/crm/leads/add" title="Add New DM Lead">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Add New DM Lead</span>
            </Link>
          </li>
          <li className={isActive("/admin/crm/followups") ? "active" : ""}>
            <Link
              href="/admin/crm/followups"
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>Follow-ups Engine</span>
              </div>
              {crmDueFollowups > 0 && (
                <span
                  style={{
                    background: "#EF4444",
                    color: "#FFF",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: "12px",
                    marginLeft: "auto",
                  }}
                >
                  {crmDueFollowups}
                </span>
              )}
            </Link>
          </li>
          <li className={isActive("/admin/crm/samples") ? "active" : ""}>
            <Link
              href="/admin/crm/samples"
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                </svg>
                <span>Sample Tracking</span>
              </div>
              {crmPendingSamples > 0 && (
                <span
                  style={{
                    background: "#F59E0B",
                    color: "#FFF",
                    fontSize: "11px",
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: "12px",
                    marginLeft: "auto",
                  }}
                >
                  {crmPendingSamples}
                </span>
              )}
            </Link>
          </li>
          <li className={isActive("/admin/crm/customers") ? "active" : ""}>
            <Link href="/admin/crm/customers" title="Converted Customers">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span>Converted Customers</span>
            </Link>
          </li>
          <li className={isActive("/admin/crm/reports") ? "active" : ""}>
            <Link href="/admin/crm/reports" title="CRM Analytics & Reports">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
              <span>CRM Analytics &amp; Reports</span>
            </Link>
          </li>
        </ul>

        <div className="nav-section-title">QUICK ACTIONS</div>
        <ul className="nav-list">
          <li>
            <Link href="/" target="_blank" title="View Live Website">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                <polyline points="15 3 21 3 21 9" />
                <line x1="10" y1="14" x2="21" y2="3" />
              </svg>
              <span>View Live Website</span>
            </Link>
          </li>
          <li>
            <form action={onSignOut} style={{ margin: 0, width: "100%" }}>
              <button
                type="submit"
                className="sidebar-logout-btn"
                title="Log Out"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                  <polyline points="16 17 21 12 16 7" />
                  <line x1="21" y1="12" x2="9" y2="12" />
                </svg>
                <span>Log Out</span>
              </button>
            </form>
          </li>
        </ul>
      </nav>
    </aside>
  );
}
