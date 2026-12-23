"use client";

import Image from "next/image";
import Link from "next/link";
import { signOut } from "next-auth/react";
import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { storefrontImagePath } from "@/lib/storefront-images";
import { formatRupees } from "@/services/checkout/money";
import type { getCustomerProfileData } from "@/services/account/profile-data";

type ProfileData = Awaited<ReturnType<typeof getCustomerProfileData>>;
type ProfileTab = "overview" | "orders" | "loyalty" | "wishlist" | "addresses" | "settings";

const tabLabels: Array<{ id: ProfileTab; label: string; icon: ReactNode }> = [
  {
    id: "overview",
    label: "Dashboard Overview",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="3" width="7" height="7" />
        <rect x="14" y="3" width="7" height="7" />
        <rect x="14" y="14" width="7" height="7" />
        <rect x="3" y="14" width="7" height="7" />
      </svg>
    ),
  },
  {
    id: "orders",
    label: "My Orders & Tracking",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
        <polyline points="3.29 7 12 12 20.71 7" />
        <line x1="12" y1="22" x2="12" y2="12" />
      </svg>
    ),
  },
  {
    id: "loyalty",
    label: "Pure Era Circle",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="8" r="7" />
        <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
      </svg>
    ),
  },
  {
    id: "wishlist",
    label: "My Wishlist",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
      </svg>
    ),
  },
  {
    id: "addresses",
    label: "Saved Addresses",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
        <circle cx="12" cy="10" r="3" />
      </svg>
    ),
  },
  {
    id: "settings",
    label: "Account Settings",
    icon: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="12" cy="12" r="3" />
        <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
      </svg>
    ),
  },
];

function rupees(amount: number): string {
  return formatRupees(Math.round(amount * 100));
}

function dateLabel(value: string | null, options?: Intl.DateTimeFormatOptions): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-IN", options ?? { dateStyle: "medium" }).format(date);
}

function trackingHref(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

async function mutate(url: string, method: "POST" | "DELETE", body: unknown): Promise<string> {
  const response = await fetch(url, {
    method,
    credentials: "same-origin",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  let result: { message?: string; error?: string };
  try {
    result = (await response.json()) as { message?: string; error?: string };
  } catch {
    throw new Error("The server returned an invalid response.");
  }
  if (!response.ok) throw new Error(result.error ?? "The request could not be completed.");
  return result.message ?? "Changes saved.";
}

function TrackingSteps({ status }: { status: string | null }) {
  const displayStatus = status?.replaceAll("_", " ") ?? null;
  const packed = ["Packed", "In Transit", "Out for Delivery", "Delivered"].includes(displayStatus ?? "");
  const transit = ["In Transit", "Out for Delivery", "Delivered"].includes(displayStatus ?? "");
  const delivered = displayStatus === "Delivered";
  return (
    <div className="tracking-steps-bar" aria-label={`Shipment status: ${displayStatus ?? "Pending"}`}>
      <div className="t-step done">
        <span className="t-icon">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
        <span className="t-label">Placed</span>
      </div>
      <div className={`t-line${packed ? " active" : ""}`} />
      <div className={`t-step${packed ? " done" : displayStatus === "Placed" ? " current" : ""}`}>
        <span className="t-icon">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </span>
        <span className="t-label">Packed</span>
      </div>
      <div className={`t-line${transit ? " active" : ""}`} />
      <div className={`t-step${displayStatus === "In Transit" || displayStatus === "Out for Delivery" ? " current" : delivered ? " done" : ""}`}>
        <span className="t-icon">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
            <polyline points="12 6 12 12 16 14" />
          </svg>
        </span>
        <span className="t-label">In Transit</span>
      </div>
      <div className={`t-line${delivered ? " active" : ""}`} />
      <div className={`t-step${delivered ? " done" : ""}`}>
        <span className="t-icon">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <circle cx="12" cy="12" r="10" />
          </svg>
        </span>
        <span className="t-label">Delivered</span>
      </div>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  bg,
  color,
}: {
  label: string;
  value: ReactNode;
  icon: ReactNode;
  bg: string;
  color: string;
}) {
  return (
    <div className="stat-card">
      <div className="stat-icon-wrap" style={{ backgroundColor: bg, color }}>
        {icon}
      </div>
      <div className="stat-data">
        <span className="stat-value">{value}</span>
        <span className="stat-label">{label}</span>
      </div>
    </div>
  );
}

function Pagination({
  current,
  count,
  parameter,
  tab,
  otherPage,
}: {
  current: number;
  count: number;
  parameter: "ordersPage" | "wishlistPage";
  tab: ProfileTab;
  otherPage: { name: "ordersPage" | "wishlistPage"; value: number };
}) {
  if (count <= 1) return null;
  return (
    <nav className="profile-pagination" aria-label={`${tab} pages`}>
      {current > 1 && (
        <Link href={`/profile?${parameter}=${current - 1}&${otherPage.name}=${otherPage.value}#tab-${tab}`}>
          Previous
        </Link>
      )}
      <span>Page {current} of {count}</span>
      {current < count && (
        <Link href={`/profile?${parameter}=${current + 1}&${otherPage.name}=${otherPage.value}#tab-${tab}`}>
          Next
        </Link>
      )}
    </nav>
  );
}

export function ProfileDashboard({
  data,
  initialTab,
}: {
  data: ProfileData;
  initialTab: ProfileTab;
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [feedback, setFeedback] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [showAddressForm, setShowAddressForm] = useState(false);

  function selectTab(tab: ProfileTab) {
    setActiveTab(tab);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", tab);
    url.hash = `tab-${tab}`;
    window.history.replaceState(null, "", url);
  }

  async function submitAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setFeedback("");
    const form = new FormData(event.currentTarget);
    try {
      const message = await mutate("/api/profile/addresses", "POST", {
        action: "add",
        addressTitle: form.get("address_title"),
        fullName: form.get("full_name"),
        phone: form.get("phone"),
        addressLine1: form.get("address_line1"),
        addressLine2: form.get("address_line2"),
        city: form.get("city"),
        state: form.get("state"),
        pincode: form.get("pincode"),
        isDefault: form.has("is_default"),
      });
      setFeedback(message);
      setShowAddressForm(false);
      router.refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "The address could not be saved.");
    } finally {
      setIsBusy(false);
    }
  }

  async function addressAction(action: "set-default" | "delete", id: number) {
    if (action === "delete" && !window.confirm("Remove this saved address?")) return;
    setIsBusy(true);
    setFeedback("");
    try {
      const method = action === "delete" ? "DELETE" : "POST";
      const message = await mutate("/api/profile/addresses", method, { action, id });
      setFeedback(message);
      router.refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "The address could not be updated.");
    } finally {
      setIsBusy(false);
    }
  }

  async function removeWishlistItem(id: number) {
    setIsBusy(true);
    setFeedback("");
    try {
      const message = await mutate("/api/profile/wishlist", "DELETE", { id });
      setFeedback(message);
      router.refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "The wishlist item could not be removed.");
    } finally {
      setIsBusy(false);
    }
  }

  async function updateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsBusy(true);
    setFeedback("");
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form).entries());
    try {
      const message = await mutate("/api/account/profile", "POST", values);
      setFeedback(message);
      for (const field of ["currentPassword", "newPassword", "confirmPassword"]) {
        const input = form.elements.namedItem(field);
        if (input instanceof HTMLInputElement) input.value = "";
      }
      router.refresh();
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : "Profile details could not be saved.");
    } finally {
      setIsBusy(false);
    }
  }

  const fullName = `${data.user.first_name} ${data.user.last_name}`.trim();
  const initials = fullName.split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase();
  const spotlight = data.orders[0];
  const activeOrder = data.orders.find((order) =>
    ["Placed", "Packed", "In_Transit", "Out_for_Delivery"].includes(order.status ?? ""),
  ) ?? spotlight;

  return (
    <main className="profile-page">
      <section className="profile-hero-section">
        <div className="profile-hero-container">
          <div className="profile-user-card">
            <div className="user-avatar-wrap">
              <span className="user-initials">{initials || "CU"}</span>
              <span className="user-status-dot" />
            </div>
            <div className="user-info-text">
              <div className="user-badge-row">
                <span className="vip-member-badge">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                  PURE ERA {data.vipTier.toUpperCase()} VIP
                </span>
                <span className="member-since">Member since {dateLabel(data.joinedAt, { month: "short", year: "numeric" })}</span>
              </div>
              <h1 className="user-name">{fullName}</h1>
              <p className="user-email">{data.user.email}{data.user.phone ? ` • ${data.user.phone}` : ""}</p>
            </div>
          </div>
          <div className="profile-header-actions">
            {data.user.is_admin && (
              <Link href="/admin" className="btn-prof-admin">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                  <rect x="3" y="3" width="7" height="7" />
                  <rect x="14" y="3" width="7" height="7" />
                  <rect x="14" y="14" width="7" height="7" />
                  <rect x="3" y="14" width="7" height="7" />
                </svg>
                ⚡ Enter Admin Control Center
              </Link>
            )}
            <Link href="/shop" className="btn-prof-shop">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
              Continue Shopping
            </Link>
            <button type="button" className="btn-prof-logout" onClick={() => void signOut({ redirectTo: "/login" })}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
              Log Out
            </button>
          </div>
        </div>
      </section>

      <section className="profile-dashboard-section">
        <div className="profile-dashboard-container">
          <aside className="profile-sidebar">
            <nav aria-label="Account sections">
              <ul className="prof-nav-tabs">
                {data.user.is_admin && (
                  <li className="prof-admin-nav-item">
                    <Link href="/admin" className="prof-admin-nav-link">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                        <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
                      </svg>
                      <span>Admin Control Center →</span>
                    </Link>
                  </li>
                )}
                {tabLabels.map((tab) => (
                  <li key={tab.id}>
                    <button
                      type="button"
                      className={`tab-item${activeTab === tab.id ? " active" : ""}`}
                      aria-current={activeTab === tab.id ? "page" : undefined}
                      aria-controls={`tab-${tab.id}`}
                      onClick={() => selectTab(tab.id)}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                      {tab.id === "orders" && data.activeOrderCount > 0 && (
                        <span className="badge-count">{data.activeOrderCount} Active</span>
                      )}
                      {tab.id === "loyalty" && <span className="badge-count">{data.loyalty.pointsBalance} pts</span>}
                      {tab.id === "wishlist" && <span className="badge-count">{data.wishlistCount}</span>}
                      {tab.id === "addresses" && data.addresses.length > 0 && (
                        <span className="badge-count">{data.addresses.length}</span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          <div className="profile-content-area" aria-live="polite">
            {feedback && <p role="status" className="profile-feedback">{feedback}</p>}

            <section id="tab-overview" className={`prof-tab-panel${activeTab === "overview" ? " active" : ""}`} hidden={activeTab !== "overview"}>
              <div className="panel-header">
                <h2 className="panel-title">Dashboard Overview</h2>
                <span className="panel-subtitle">Welcome back! Here is a summary of your account activity.</span>
              </div>
              <div className="overview-stats-grid">
                <StatCard
                  label="Total Orders Placed"
                  value={data.orderCount}
                  bg="#F0FDF4"
                  color="var(--accent-green)"
                  icon={
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z" />
                      <polyline points="3.29 7 12 12 20.71 7" />
                      <line x1="12" y1="22" x2="12" y2="12" />
                    </svg>
                  }
                />
                <StatCard
                  label="Active Shipments"
                  value={data.activeOrderCount}
                  bg="#FFFBEB"
                  color="#D97706"
                  icon={
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <rect x="1" y="3" width="15" height="13" />
                      <polygon points="16 8 20 8 23 11 23 16 16 16 16 8" />
                      <circle cx="5.5" cy="18.5" r="2.5" />
                      <circle cx="18.5" cy="18.5" r="2.5" />
                    </svg>
                  }
                />
                <StatCard
                  label="Saved Wishlist Items"
                  value={data.wishlistCount}
                  bg="#FEF2F2"
                  color="#EF4444"
                  icon={
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                  }
                />
                <StatCard
                  label="Pure Era Circle"
                  value={`${data.loyalty.pointsBalance} pts`}
                  bg="#F3E8FF"
                  color="#9333EA"
                  icon={
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <circle cx="12" cy="8" r="7" />
                      <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
                    </svg>
                  }
                />
              </div>
              {activeOrder ? (
                <div className="recent-order-spotlight">
                  <div className="ro-header">
                    <div>
                      <span className="ro-badge active-shipment">{activeOrder.status ?? "Pending Payment"}</span>
                      <h3>Order #{activeOrder.order_number}</h3>
                      <p className="ro-meta">
                        Placed {dateLabel(activeOrder.created_at)} · {activeOrder.order_items.length} items · Total: {rupees(activeOrder.total_amount)}
                      </p>
                    </div>
                    <button type="button" className="btn-ro-track" onClick={() => selectTab("orders")}>
                      Track Shipment →
                    </button>
                  </div>
                  <TrackingSteps status={activeOrder.status} />
                </div>
              ) : (
                <div className="prof-empty-card">
                  <div className="prof-empty-icon" aria-hidden="true">📦</div>
                  <h3>No Orders Placed Yet</h3>
                  <p>Explore our handcrafted organic spices and bring authentic restaurant-style flavors to your home kitchen.</p>
                  <Link href="/shop" className="prof-empty-cta">Explore Shop Collection →</Link>
                </div>
              )}
              <div className="overview-stats-grid" style={{ marginTop: "24px" }}>
                <StatCard
                  label="Total Spent"
                  value={rupees(data.totalSpent)}
                  bg="#F0FDF4"
                  color="#00703C"
                  icon={
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <line x1="12" y1="1" x2="12" y2="23" />
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                    </svg>
                  }
                />
                <StatCard
                  label="Qualifying Loyalty Spend"
                  value={rupees(data.loyalty.qualifyingSpend)}
                  bg="#FFF8EE"
                  color="#B45309"
                  icon={
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                  }
                />
              </div>
            </section>

            <section id="tab-orders" className={`prof-tab-panel${activeTab === "orders" ? " active" : ""}`} hidden={activeTab !== "orders"}>
              <div className="panel-header">
                <h2 className="panel-title">My Orders &amp; Live Tracking</h2>
                <span className="panel-subtitle">View your purchase history and delivery updates.</span>
              </div>
              {data.orders.length ? (
                <div className="orders-list-wrapper">
                  {data.orders.map((order) => {
                    const shipment = order.shipment;
                    const tracking = trackingHref(shipment?.tracking_url);
                    return (
                      <article className="order-history-card" key={order.id}>
                        <header className="oh-header">
                          <div className="oh-title-group">
                            <span className="oh-id">Order #{order.order_number}</span>
                            <span className={`oh-status-badge ${order.status === "Delivered" ? "status-delivered" : order.status === "Pending_Payment" ? "status-pending" : "status-in-transit"}`}>
                              {(order.status ?? "Pending Payment").replaceAll("_", " ").toUpperCase()}
                            </span>
                            {order.has_free_jar && <span className="oh-pill oh-pill-green">🎁 FREE FIRST ORDER GIFT</span>}
                            {shipment?.courier_name && (
                              <span className="oh-pill oh-pill-blue">Delivered by {shipment.courier_name}</span>
                            )}
                            {order.coupon_code && order.coupon_discount_amount > 0 && (
                              <span className="oh-pill oh-pill-green">🎟️ {order.coupon_code} (−{rupees(order.coupon_discount_amount)})</span>
                            )}
                          </div>
                          <div className="oh-date-cost">
                            <span>Placed on {dateLabel(order.created_at)}</span>
                            <strong className="oh-amount">{rupees(order.total_amount)}</strong>
                          </div>
                        </header>
                        <div className="oh-items-thumb-row">
                          {order.order_items.map((item, index) => {
                            const content = (
                              <>
                                <Image
                                  src={storefrontImagePath(item.image_path)}
                                  alt={item.product_name}
                                  width={64}
                                  height={64}
                                  loading="lazy"
                                />
                                <div className="oh-item-details">
                                  <h4>{item.product_name}</h4>
                                  <span>Qty: {item.quantity ?? 1} · {rupees(item.price)}</span>
                                </div>
                              </>
                            );
                            return item.productId ? (
                              <Link
                                href={`/product/${item.productId}`}
                                className="oh-item-preview"
                                style={{ textDecoration: "none", color: "inherit" }}
                                key={`${order.id}-${index}`}
                              >
                                {content}
                              </Link>
                            ) : (
                              <div className="oh-item-preview" key={`${order.id}-${index}`}>
                                {content}
                              </div>
                            );
                          })}
                        </div>
                        <TrackingSteps status={shipment?.shipment_status ?? order.status} />
                        <footer className="oh-footer-actions">
                          <Link
                            href={`/profile/orders/${encodeURIComponent(order.order_number)}/invoice`}
                            className="btn-oh-action btn-oh-secondary"
                          >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                              <polyline points="14 2 14 8 20 8" />
                              <line x1="16" y1="13" x2="8" y2="13" />
                              <line x1="16" y1="17" x2="8" y2="17" />
                            </svg>
                            Download Invoice
                          </Link>
                          {tracking ? (
                            <a
                              href={tracking}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-oh-action btn-oh-primary"
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                              </svg>
                              Track Shipment{shipment?.awb_number ? ` (AWB: ${shipment.awb_number})` : ""}
                            </a>
                          ) : (
                            <span className="btn-oh-action btn-oh-primary">
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                              </svg>
                              {shipment?.awb_number ?? order.awb_number ?? "Awaiting Shipment"}
                            </span>
                          )}
                        </footer>
                      </article>
                    );
                  })}
                  <Pagination
                    current={data.orderPage}
                    count={data.orderPageCount}
                    parameter="ordersPage"
                    tab="orders"
                    otherPage={{ name: "wishlistPage", value: data.wishlistPage }}
                  />
                </div>
              ) : (
                <div className="order-history-card">
                  <h3>No orders placed yet</h3>
                  <p>When you place an order, it will appear here with tracking updates.</p>
                  <Link href="/shop" className="btn-continue-shop">Explore Shop →</Link>
                </div>
              )}
            </section>

            <section id="tab-loyalty" className={`prof-tab-panel${activeTab === "loyalty" ? " active" : ""}`} hidden={activeTab !== "loyalty"}>
              <div className="panel-header prof-panel-header-row">
                <div>
                  <h2 className="panel-title">Pure Era Circle</h2>
                  <span className="panel-subtitle">Every purchase has its rewards.</span>
                </div>
                <Link href="/loyalty" className="btn-prof-shop prof-btn-outline">
                  View Public Program Page
                </Link>
              </div>

              <div className="prof-loyalty-hero">
                <div className="prof-loyalty-hero-grid">
                  <div className="prof-loyalty-hero-copy">
                    <span className="prof-loyalty-eyebrow">Pure Era Circle</span>
                    <h3>Join the rewards program built around your shopping journey.</h3>
                    <p>{data.loyalty.tierName || "Make your first purchase to unlock Pure Explorer."}</p>
                    <div className="prof-loyalty-metrics">
                      <div className="prof-loyalty-metric-box">
                        <span>Current Level</span>
                        <strong>{data.loyalty.tierName || "Not Yet Joined"}</strong>
                      </div>
                      <div className="prof-loyalty-metric-box">
                        <span>Pure Points</span>
                        <strong>{data.loyalty.pointsBalance.toLocaleString("en-IN")}</strong>
                      </div>
                      <div className="prof-loyalty-metric-box">
                        <span>Qualifying Spend</span>
                        <strong>{rupees(data.loyalty.qualifyingSpend)}</strong>
                      </div>
                    </div>
                  </div>
                  <div className="prof-loyalty-progress-card">
                    <div className="prof-loyalty-progress-head">
                      <strong>Progress to next level</strong>
                      <span>{data.loyalty.progressPercent}%</span>
                    </div>
                    <div className="prof-loyalty-progress-track">
                      <div
                        className="prof-loyalty-progress-fill"
                        style={{ width: `${Math.min(100, Math.max(0, data.loyalty.progressPercent))}%` }}
                      />
                    </div>
                    <p>{data.loyalty.progressMessage}</p>
                  </div>
                </div>
              </div>

              <div className="overview-stats-grid" style={{ marginBottom: "24px" }}>
                <StatCard
                  label="Lifetime Earned"
                  value={data.loyalty.lifetimePointsEarned.toLocaleString("en-IN")}
                  bg="#F0FDF4"
                  color="#00703C"
                  icon={
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                    </svg>
                  }
                />
                <StatCard
                  label="Lifetime Redeemed"
                  value={data.loyalty.lifetimePointsRedeemed.toLocaleString("en-IN")}
                  bg="#FEF2F2"
                  color="#DC2626"
                  icon={
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M12 8v8m-4-4h8" />
                    </svg>
                  }
                />
                <StatCard
                  label="Eligible Purchases"
                  value={data.loyalty.completedOrders}
                  bg="#EFF6FF"
                  color="#2563EB"
                  icon={
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                  }
                />
                <StatCard
                  label="Points Balance"
                  value={`${data.loyalty.pointsBalance.toLocaleString("en-IN")} pts`}
                  bg="#F3E8FF"
                  color="#9333EA"
                  icon={
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M12 2v20M2 12h20" />
                    </svg>
                  }
                />
              </div>

              <div className="panel-header" style={{ marginBottom: "18px" }}>
                <h2 className="panel-title" style={{ fontSize: "22px" }}>Membership Levels</h2>
                <span className="panel-subtitle">Your tier grows as your cumulative eligible spending increases.</span>
              </div>

              <div className="prof-loyalty-tiers-grid">
                {data.loyalty.tiers.map((tier) => {
                  const isCurrent = tier.name === data.loyalty.tierName;
                  return (
                    <article
                      className={`prof-loyalty-tier-card${isCurrent ? " is-current" : ""}`}
                      key={tier.id}
                    >
                      <div className="prof-loyalty-tier-top">
                        <div>
                          <div className="prof-loyalty-tier-level">Level {tier.level}</div>
                          <h3>{tier.name}</h3>
                        </div>
                        {isCurrent && <span className="prof-loyalty-current-pill">Current</span>}
                      </div>
                      <p>{tier.description}</p>
                      <div className="prof-loyalty-tier-row">
                        <span>Unlocks at</span>
                        <span>{rupees(tier.minimumSpend)}</span>
                      </div>
                      <div className="prof-loyalty-tier-row">
                        <span>Earn rate</span>
                        <span>{tier.pointsPer100 === null ? "Configured in admin" : `${tier.pointsPer100} pts / ₹100`}</span>
                      </div>
                    </article>
                  );
                })}
              </div>

              <div className="panel-header" style={{ marginBottom: "18px" }}>
                <h2 className="panel-title" style={{ fontSize: "22px" }}>Transaction History</h2>
                <span className="panel-subtitle">A ledger of points earned, redeemed, and adjusted.</span>
              </div>

              <div className="prof-loyalty-ledger">
                {data.loyalty.transactions.length ? (
                  data.loyalty.transactions.map((transaction) => (
                    <div className="prof-loyalty-ledger-row" key={transaction.id}>
                      <div className="prof-ledger-date">{dateLabel(transaction.created_at)}</div>
                      <div className="prof-ledger-desc">{transaction.description || transaction.type}</div>
                      <div className={`prof-ledger-pts ${transaction.points >= 0 ? "pos" : "neg"}`}>
                        {transaction.points >= 0 ? "+" : ""}{transaction.points.toLocaleString("en-IN")}
                      </div>
                      <div className="prof-ledger-bal">Bal. {transaction.balance_after.toLocaleString("en-IN")}</div>
                    </div>
                  ))
                ) : (
                  <div className="prof-loyalty-ledger-empty">
                    <h3>No loyalty activity yet</h3>
                    <p>Your Pure Era Circle history will appear here after your first eligible purchase.</p>
                  </div>
                )}
              </div>
            </section>

            <section id="tab-wishlist" className={`prof-tab-panel${activeTab === "wishlist" ? " active" : ""}`} hidden={activeTab !== "wishlist"}>
              <div className="panel-header">
                <h2 className="panel-title">My Wishlist ({data.wishlistCount} Items)</h2>
                <span className="panel-subtitle">Your saved favorite spices and seasonings ready to add to cart.</span>
              </div>
              {data.wishlist.length ? (
                <>
                  <div className="wishlist-grid">
                    {data.wishlist.map((item) => (
                      <article className="wishlist-card" key={item.id}>
                        <button
                          type="button"
                          className="btn-remove-wishlist"
                          title="Remove from Wishlist"
                          aria-label={`Remove ${item.name} from wishlist`}
                          disabled={isBusy}
                          onClick={() => void removeWishlistItem(item.id)}
                        >
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>
                        <Link href={item.productId ? `/product/${item.productId}` : "/shop"}>
                          <div className="w-img-box">
                            <Image
                              src={storefrontImagePath(item.image)}
                              alt={item.name}
                              width={220}
                              height={180}
                              loading="lazy"
                            />
                          </div>
                        </Link>
                        <div className="w-details">
                          <Link href={item.productId ? `/product/${item.productId}` : "/shop"}>
                            <h3 className="w-title">{item.name}</h3>
                          </Link>
                          <div className="w-price-row">
                            <span className="w-price">{rupees(item.price)}</span>
                            <span className="w-stock-status in-stock">In Stock</span>
                          </div>
                          <Link href={item.productId ? `/product/${item.productId}` : "/shop"} className="btn-w-add-cart">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                              <line x1="3" y1="6" x2="21" y2="6" />
                              <path d="M16 10a4 4 0 0 1-8 0" />
                            </svg>
                            {item.productId ? "View Product" : "Browse Shop"}
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                  <Pagination
                    current={data.wishlistPage}
                    count={data.wishlistPageCount}
                    parameter="wishlistPage"
                    tab="wishlist"
                    otherPage={{ name: "ordersPage", value: data.orderPage }}
                  />
                </>
              ) : (
                <div className="prof-empty-card">
                  <h3>Your Wishlist is Empty</h3>
                  <p>Save your favorite organic spices and seasonings for quick ordering anytime.</p>
                  <Link href="/shop" className="prof-empty-cta">Explore Pure Era Shop →</Link>
                </div>
              )}
            </section>

            <section id="tab-addresses" className={`prof-tab-panel${activeTab === "addresses" ? " active" : ""}`} hidden={activeTab !== "addresses"}>
              <div className="panel-header prof-panel-header-row">
                <div>
                  <h2 className="panel-title">Saved Shipping Addresses</h2>
                  <span className="panel-subtitle">Manage your delivery addresses for 1-click checkout.</span>
                </div>
                <button type="button" className="btn-add-new-addr" onClick={() => setShowAddressForm((visible) => !visible)}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                  </svg>
                  {showAddressForm ? "Cancel" : "Add New Address"}
                </button>
              </div>
              {showAddressForm && (
                <form className="prof-address-form-card" onSubmit={(event) => void submitAddress(event)}>
                  <h3>Add a New Delivery Address</h3>
                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="addrTitle">Address Tag *</label>
                      <select id="addrTitle" name="address_title" defaultValue="Home">
                        <option value="Home">🏠 Home</option>
                        <option value="Work">💼 Work / Office</option>
                        <option value="Other">📍 Other / Friend</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label htmlFor="addrFullName">Recipient Full Name *</label>
                      <input id="addrFullName" name="full_name" required maxLength={150} defaultValue={fullName} />
                    </div>
                  </div>
                  <div className="form-row-2">
                    <div className="form-group">
                      <label htmlFor="addrPhone">Mobile Number *</label>
                      <input id="addrPhone" name="phone" type="tel" required maxLength={20} defaultValue={data.user.phone} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="addrLine1">Flat, House No., Building Name *</label>
                      <input id="addrLine1" name="address_line1" required maxLength={255} />
                    </div>
                  </div>
                  <div className="form-group" style={{ marginBottom: "16px" }}>
                    <label htmlFor="addrLine2">Street, Area, Landmark (Optional)</label>
                    <input id="addrLine2" name="address_line2" maxLength={255} />
                  </div>
                  <div className="prof-addr-form-row-3">
                    <div className="form-group">
                      <label htmlFor="addrCity">City *</label>
                      <input id="addrCity" name="city" required maxLength={100} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="addrState">State *</label>
                      <input id="addrState" name="state" required maxLength={100} />
                    </div>
                    <div className="form-group">
                      <label htmlFor="addrPin">Pincode *</label>
                      <input id="addrPin" name="pincode" required maxLength={20} />
                    </div>
                  </div>
                  <label className="prof-addr-checkbox">
                    <input type="checkbox" name="is_default" defaultChecked />
                    <span>Set as my default delivery address</span>
                  </label>
                  <button type="submit" className="btn-save-settings" disabled={isBusy}>
                    {isBusy ? "Saving..." : "Save Address"}
                  </button>
                </form>
              )}
              <div className="addresses-grid">
                {data.addresses.length ? data.addresses.map((address) => (
                  <article className={`address-card${address.is_default ? " default-addr" : ""}`} key={address.id}>
                    <div className="prof-addr-card-top">
                      <span className="prof-addr-tag">{address.address_title ?? "Address"}</span>
                      {address.is_default && <span className="prof-addr-default-pill">✓ DEFAULT</span>}
                    </div>
                    <h3 className="addr-name">{address.full_name}</h3>
                    <p className="addr-text">
                      {address.address_line1}{address.address_line2 ? `, ${address.address_line2}` : ""}
                      <br />{address.city}, {address.state} - {address.pincode}
                    </p>
                    <span className="addr-phone">📞 {address.phone}</span>
                    <div className="addr-actions">
                      {!address.is_default && (
                        <button
                          type="button"
                          className="prof-addr-btn-default"
                          disabled={isBusy}
                          onClick={() => void addressAction("set-default", address.id)}
                        >
                          Set as Default
                        </button>
                      )}
                      <button
                        type="button"
                        className="prof-addr-btn-delete"
                        disabled={isBusy}
                        onClick={() => void addressAction("delete", address.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </article>
                )) : (
                  <div className="prof-empty-card" style={{ gridColumn: "1 / -1" }}>
                    <h3>No saved addresses yet</h3>
                    <p>Add a delivery address to speed up checkout.</p>
                  </div>
                )}
              </div>
            </section>

            <section id="tab-settings" className={`prof-tab-panel${activeTab === "settings" ? " active" : ""}`} hidden={activeTab !== "settings"}>
              <div className="panel-header">
                <h2 className="panel-title">Account Settings</h2>
                <span className="panel-subtitle">Update your personal information and change your password.</span>
              </div>
              <form className="prof-settings-form" onSubmit={(event) => void updateProfile(event)}>
                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="profFirstName">First Name *</label>
                    <input id="profFirstName" name="firstName" required maxLength={100} defaultValue={data.user.first_name} />
                  </div>
                  <div className="form-group">
                    <label htmlFor="profLastName">Last Name *</label>
                    <input id="profLastName" name="lastName" required maxLength={100} defaultValue={data.user.last_name} />
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label htmlFor="profEmail">Email Address *</label>
                    <input id="profEmail" type="email" value={data.user.email} readOnly />
                  </div>
                  <div className="form-group">
                    <label htmlFor="profPhone">Mobile Number *</label>
                    <input id="profPhone" name="phone" type="tel" required maxLength={20} defaultValue={data.user.phone} />
                  </div>
                </div>
                {data.user.auth_provider !== "google" ? (
                  <>
                    <div className="settings-divider" />
                    <h3 className="sub-section-title">Security &amp; Change Password</h3>
                    <div className="form-group" style={{ marginBottom: "18px" }}>
                      <label htmlFor="currPassword">Current Password (Required only if changing password)</label>
                      <input id="currPassword" name="currentPassword" type="password" autoComplete="current-password" placeholder="••••••••" />
                    </div>
                    <div className="form-row-2">
                      <div className="form-group">
                        <label htmlFor="newPassword">New Password</label>
                        <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" />
                      </div>
                      <div className="form-group">
                        <label htmlFor="confirmPassword">Confirm New Password</label>
                        <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" />
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="prof-oauth-note">
                    Your password is managed by your sign-in provider. Use the forgot-password flow if you need to set a local password.
                  </p>
                )}
                <button type="submit" className="btn-save-settings" disabled={isBusy}>
                  {isBusy ? "Saving..." : "Save Profile Changes"}
                </button>
              </form>
            </section>
          </div>
        </div>
      </section>
    </main>
  );
}
