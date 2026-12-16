"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { AdminSidebar, type AdminSidebarProps } from "./AdminSidebar";

const STORAGE_KEY = "pureera_admin_sidebar_hidden";
const SIDEBAR_EVENT = "pureera-admin-sidebar-change";

function subscribeSidebar(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(SIDEBAR_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(SIDEBAR_EVENT, callback);
  };
}

function getSidebarSnapshot() {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function AdminShell({
  children,
  ...sidebarProps
}: AdminSidebarProps & { children: ReactNode }) {
  const sidebarHidden = useSyncExternalStore(
    subscribeSidebar,
    getSidebarSnapshot,
    () => false,
  );
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && mobileOpen) {
        setMobileOpen(false);
      } else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "b") {
        event.preventDefault();
        if (window.innerWidth <= 768) {
          setMobileOpen((prev) => !prev);
        } else {
          toggleDesktopSidebar();
        }
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  function toggleDesktopSidebar() {
    const next = !getSidebarSnapshot();
    try {
      window.localStorage.setItem(STORAGE_KEY, next ? "1" : "0");
    } catch {
      // Ignore storage access issues
    }
    window.dispatchEvent(new Event(SIDEBAR_EVENT));
  }

  return (
    <div
      className={`admin-body${sidebarHidden ? " is-sidebar-hidden" : ""}${
        mobileOpen ? " is-mobile-sidebar-open" : ""
      }`}
    >
      {mobileOpen && (
        <div
          className="admin-sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setMobileOpen(false)}
        />
      )}

      <AdminSidebar
        {...sidebarProps}
        onHideDesktop={toggleDesktopSidebar}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <button
        type="button"
        className="admin-sidebar-open-btn"
        aria-label="Show sidebar"
        title="Show sidebar"
        onClick={() => {
          if (window.innerWidth <= 768) {
            setMobileOpen(true);
          } else {
            toggleDesktopSidebar();
          }
        }}
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="3" />
          <line x1="9" y1="3" x2="9" y2="21" />
          <polyline points="13 9 16 12 13 15" />
        </svg>
        <span className="open-btn-label">Menu</span>
      </button>

      <main className="admin-main">{children}</main>
    </div>
  );
}
