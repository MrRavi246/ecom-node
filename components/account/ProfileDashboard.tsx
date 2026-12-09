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

const tabLabels: Array<{ id: ProfileTab; label: string }> = [
  { id: "overview", label: "Dashboard Overview" },
  { id: "orders", label: "My Orders & Tracking" },
  { id: "loyalty", label: "Pure Era Circle" },
  { id: "wishlist", label: "My Wishlist" },
  { id: "addresses", label: "Saved Addresses" },
  { id: "settings", label: "Account Settings" },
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
      <div className="t-step done"><span className="t-label">Placed</span></div>
      <div className={`t-line${packed ? " active" : ""}`} />
      <div className={`t-step${packed ? " done" : displayStatus === "Placed" ? " current" : ""}`}>
        <span className="t-label">Packed</span>
      </div>
      <div className={`t-line${transit ? " active" : ""}`} />
      <div className={`t-step${displayStatus === "In Transit" || displayStatus === "Out for Delivery" ? " current" : delivered ? " done" : ""}`}>
        <span className="t-label">In Transit</span>
      </div>
      <div className={`t-line${delivered ? " active" : ""}`} />
      <div className={`t-step${delivered ? " done" : ""}`}><span className="t-label">Delivered</span></div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="stat-card">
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
                <span className="vip-member-badge">PURE ERA {data.vipTier.toUpperCase()} VIP</span>
                <span className="member-since">Member since {dateLabel(data.joinedAt, { month: "short", year: "numeric" })}</span>
              </div>
              <h1 className="user-name">{fullName}</h1>
              <p className="user-email">{data.user.email}{data.user.phone ? ` • ${data.user.phone}` : ""}</p>
            </div>
          </div>
          <div className="profile-header-actions">
            <Link href="/shop" className="btn-prof-shop">Continue Shopping</Link>
            <button type="button" className="btn-prof-logout" onClick={() => void signOut({ redirectTo: "/login" })}>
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
                {tabLabels.map((tab) => (
                  <li key={tab.id}>
                    <button
                      type="button"
                      className={`tab-item${activeTab === tab.id ? " active" : ""}`}
                      aria-current={activeTab === tab.id ? "page" : undefined}
                      aria-controls={`tab-${tab.id}`}
                      onClick={() => selectTab(tab.id)}
                    >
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
                <StatCard label="Total Orders Placed" value={data.orderCount} />
                <StatCard label="Active Shipments" value={data.activeOrderCount} />
                <StatCard label="Saved Wishlist Items" value={data.wishlistCount} />
                <StatCard label="Pure Era Circle" value={`${data.loyalty.pointsBalance} pts`} />
              </div>
              {activeOrder ? (
                <div className="recent-order-spotlight">
                  <div className="ro-header">
                    <div>
                      <span className="ro-badge active-shipment">{activeOrder.status ?? "Pending Payment"}</span>
                      <h3>Order #{activeOrder.order_number}</h3>
                      <p className="ro-meta">
                        Placed {dateLabel(activeOrder.created_at)} · {activeOrder.order_items.length} items · {rupees(activeOrder.total_amount)}
                      </p>
                    </div>
                    <button type="button" className="btn-ro-track" onClick={() => selectTab("orders")}>
                      View orders →
                    </button>
                  </div>
                  <TrackingSteps status={activeOrder.status} />
                </div>
              ) : (
                <div className="order-history-card">
                  <h3>No Orders Placed Yet</h3>
                  <p>Explore our handcrafted organic spices and bring authentic flavors to your kitchen.</p>
                  <Link href="/shop" className="btn-continue-shop">Explore Shop Collection →</Link>
                </div>
              )}
              <div className="overview-stats-grid">
                <StatCard label="Total Spent" value={rupees(data.totalSpent)} />
                <StatCard label="Qualifying Loyalty Spend" value={rupees(data.loyalty.qualifyingSpend)} />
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
                            {order.has_free_jar && <span className="badge-count">FREE FIRST ORDER GIFT</span>}
                            {order.coupon_code && order.coupon_discount_amount > 0 && (
                              <span className="badge-count">{order.coupon_code} (−{rupees(order.coupon_discount_amount)})</span>
                            )}
                          </div>
                          <div className="oh-date-cost">
                            <span>Placed on {dateLabel(order.created_at)}</span>
                            <strong className="oh-amount">{rupees(order.total_amount)}</strong>
                          </div>
                        </header>
                        <div className="oh-items-thumb-row">
                          {order.order_items.map((item, index) => (
                            <div className="oh-item-preview" key={`${order.id}-${index}`}>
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
                            </div>
                          ))}
                        </div>
                        <TrackingSteps status={shipment?.shipment_status ?? order.status} />
                        <footer className="oh-footer-actions">
                          <Link
                            href={`/profile/orders/${encodeURIComponent(order.order_number)}/invoice`}
                            className="btn-oh-action btn-oh-secondary"
                          >
                            Download Invoice
                          </Link>
                          {tracking ? (
                            <a
                              href={tracking}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-oh-action btn-oh-primary"
                            >
                              Track Shipment{shipment?.awb_number ? ` (AWB: ${shipment.awb_number})` : ""}
                            </a>
                          ) : (
                            <span className="btn-oh-action btn-oh-primary">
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
              <div className="panel-header">
                <h2 className="panel-title">Pure Era Circle</h2>
                <span className="panel-subtitle">Every purchase has its rewards.</span>
              </div>
              <div className="overview-stats-grid">
                <StatCard label="Current Level" value={data.loyalty.tierName} />
                <StatCard label="Pure Points" value={data.loyalty.pointsBalance.toLocaleString("en-IN")} />
                <StatCard label="Qualifying Spend" value={rupees(data.loyalty.qualifyingSpend)} />
                <StatCard label="Eligible Purchases" value={data.loyalty.completedOrders} />
              </div>
              <div className="order-history-card">
                <h3>Progress to next level · {data.loyalty.progressPercent}%</h3>
                <p>{data.loyalty.progressMessage}</p>
              </div>
              <div className="overview-stats-grid">
                {data.loyalty.tiers.map((tier) => (
                  <article className="order-history-card" key={tier.id}>
                    <span>Level {tier.level}</span>
                    <h3>{tier.name}</h3>
                    <p>{tier.description}</p>
                    <span>Unlocks at {rupees(tier.minimumSpend)}</span>
                    <span>{tier.pointsPer100 === null ? "Configured in admin" : `${tier.pointsPer100} pts / ₹100`}</span>
                  </article>
                ))}
              </div>
              <h3 className="panel-title">Transaction History</h3>
              <div className="orders-list-wrapper">
                {data.loyalty.transactions.length ? data.loyalty.transactions.map((transaction) => (
                  <div className="order-history-card" key={transaction.id}>
                    <span>{dateLabel(transaction.created_at)}</span>
                    <strong>{transaction.description || transaction.type}</strong>
                    <span>{transaction.points > 0 ? "+" : ""}{transaction.points} points · Balance {transaction.balance_after}</span>
                  </div>
                )) : <p>No loyalty activity yet. Your history appears after your first eligible purchase.</p>}
              </div>
              <Link href="/loyalty" className="btn-prof-shop">View Public Program Page</Link>
            </section>

            <section id="tab-wishlist" className={`prof-tab-panel${activeTab === "wishlist" ? " active" : ""}`} hidden={activeTab !== "wishlist"}>
              <div className="panel-header">
                <h2 className="panel-title">My Wishlist ({data.wishlistCount} Items)</h2>
                <span className="panel-subtitle">Your saved favorite spices and seasonings.</span>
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
                          ×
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
                          <h3 className="w-title">{item.name}</h3>
                        </Link>
                        <div className="w-price-row"><span className="w-price">{rupees(item.price)}</span></div>
                        {item.productId ? (
                          <Link href={`/product/${item.productId}`} className="btn-w-add-cart">View Product</Link>
                        ) : (
                          <Link href="/shop" className="btn-w-add-cart">Browse Shop</Link>
                        )}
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
                <div className="order-history-card">
                  <h3>Your Wishlist is Empty</h3>
                  <p>Save your favorite organic spices and seasonings for quick ordering anytime.</p>
                  <Link href="/shop" className="btn-continue-shop">Explore Pure Era Shop →</Link>
                </div>
              )}
            </section>

            <section id="tab-addresses" className={`prof-tab-panel${activeTab === "addresses" ? " active" : ""}`} hidden={activeTab !== "addresses"}>
              <div className="panel-header">
                <div>
                  <h2 className="panel-title">Saved Shipping Addresses</h2>
                  <span className="panel-subtitle">Manage your delivery addresses for faster checkout.</span>
                </div>
                <button type="button" className="btn-add-new-addr" onClick={() => setShowAddressForm((visible) => !visible)}>
                  {showAddressForm ? "Cancel" : "+ Add New Address"}
                </button>
              </div>
              {showAddressForm && (
                <form className="order-history-card" onSubmit={(event) => void submitAddress(event)}>
                  <h3>Add a New Delivery Address</h3>
                  <div className="form-row-2">
                    <label>Address tag
                      <select name="address_title" defaultValue="Home">
                        <option>Home</option><option>Work</option><option>Other</option>
                      </select>
                    </label>
                    <label>Recipient full name
                      <input name="full_name" required maxLength={150} defaultValue={fullName} />
                    </label>
                    <label>Mobile number
                      <input name="phone" type="tel" required maxLength={20} defaultValue={data.user.phone} />
                    </label>
                    <label>House, building, apartment
                      <input name="address_line1" required maxLength={255} />
                    </label>
                  </div>
                  <label>Street, area, landmark
                    <input name="address_line2" maxLength={255} />
                  </label>
                  <div className="form-row-2">
                    <label>City<input name="city" required maxLength={100} /></label>
                    <label>State<input name="state" required maxLength={100} /></label>
                    <label>Pincode<input name="pincode" required maxLength={20} /></label>
                  </div>
                  <label><input type="checkbox" name="is_default" defaultChecked /> Set as my default delivery address</label>
                  <button type="submit" className="btn-save-settings" disabled={isBusy}>
                    {isBusy ? "Saving..." : "Save Address"}
                  </button>
                </form>
              )}
              <div className="addresses-grid">
                {data.addresses.length ? data.addresses.map((address) => (
                  <article className={`address-card${address.is_default ? " default-addr" : ""}`} key={address.id}>
                    <div className="addr-actions">
                      <span>{address.address_title ?? "Address"}</span>
                      {address.is_default && <strong>DEFAULT</strong>}
                    </div>
                    <h3 className="addr-name">{address.full_name}</h3>
                    <p className="addr-text">
                      {address.address_line1}{address.address_line2 ? `, ${address.address_line2}` : ""}
                      <br />{address.city}, {address.state} - {address.pincode}
                    </p>
                    <span className="addr-phone">{address.phone}</span>
                    <div className="addr-actions">
                      {!address.is_default && (
                        <button type="button" disabled={isBusy} onClick={() => void addressAction("set-default", address.id)}>
                          Set as Default
                        </button>
                      )}
                      <button type="button" disabled={isBusy} onClick={() => void addressAction("delete", address.id)}>
                        Delete
                      </button>
                    </div>
                  </article>
                )) : (
                  <div className="order-history-card">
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
                  <label>First name
                    <input name="firstName" required maxLength={100} defaultValue={data.user.first_name} />
                  </label>
                  <label>Last name
                    <input name="lastName" required maxLength={100} defaultValue={data.user.last_name} />
                  </label>
                </div>
                <div className="form-row-2">
                  <label>Email address
                    <input type="email" value={data.user.email} readOnly />
                  </label>
                  <label>Mobile number
                    <input name="phone" type="tel" required maxLength={20} defaultValue={data.user.phone} />
                  </label>
                </div>
                {data.user.auth_provider !== "google" ? (
                  <>
                    <div className="settings-divider" />
                    <h3 className="sub-section-title">Security &amp; Change Password</h3>
                    <label>Current password
                      <input name="currentPassword" type="password" autoComplete="current-password" />
                    </label>
                    <div className="form-row-2">
                      <label>New password
                        <input name="newPassword" type="password" autoComplete="new-password" />
                      </label>
                      <label>Confirm new password
                        <input name="confirmPassword" type="password" autoComplete="new-password" />
                      </label>
                    </div>
                  </>
                ) : (
                  <p>Your password is managed by your sign-in provider. Use the forgot-password flow if you need to set a local password.</p>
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
