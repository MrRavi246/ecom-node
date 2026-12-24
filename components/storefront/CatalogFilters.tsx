"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import type { CatalogProduct } from "@/lib/storefront";
import { ProductCard } from "./ProductCard";

const STANDARD_CATEGORIES = [
  "Signature Seasonings",
  "Culinary Spices",
  "Cooking Ingredients",
  "Premium Herbs",
  "Gift Box",
];

export function CatalogFilters({ products }: { products: CatalogProduct[] }) {
  const searchParams = useSearchParams();
  const initialSearch = searchParams.get("search") ?? searchParams.get("q") ?? "";
  const initialCat = searchParams.get("category") ?? "";

  const maxCatalogPrice = useMemo(() => {
    const max = products.reduce((acc, p) => Math.max(acc, p.price), 0);
    return Math.max(500, Math.ceil(max));
  }, [products]);

  const [prevInitialSearch, setPrevInitialSearch] = useState(initialSearch);
  const [search, setSearch] = useState(initialSearch);

  if (initialSearch !== prevInitialSearch) {
    setPrevInitialSearch(initialSearch);
    setSearch(initialSearch);
  }
  const [inStockOnly, setInStockOnly] = useState(true);
  const [includeOutOfStock, setIncludeOutOfStock] = useState(false);
  const [minPrice, setMinPrice] = useState(0);
  const [maxPrice, setMaxPrice] = useState(maxCatalogPrice);
  const [selectedPackages, setSelectedPackages] = useState<string[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() =>
    initialCat ? [initialCat] : [],
  );
  const [sort, setSort] = useState("featured");
  const [viewMode, setViewMode] = useState<"grid-3" | "grid-2">("grid-3");
  const [mobileOpen, setMobileOpen] = useState(false);

  const [openGroups, setOpenGroups] = useState({
    availability: true,
    price: true,
    package: true,
    category: true,
  });

  const allCategories = useMemo(() => {
    const set = new Set(STANDARD_CATEGORIES);
    for (const p of products) {
      if (p.category) set.add(p.category);
    }
    return [...set];
  }, [products]);

  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    const list = products.filter((p) => {
      const isOut = p.stockStatus === "Out of Stock" || p.stockStatus === "Out_of_Stock";
      if (!inStockOnly && !includeOutOfStock) return false;
      if (inStockOnly && !includeOutOfStock && isOut) return false;
      if (!inStockOnly && includeOutOfStock && !isOut) return false;

      if (p.price < minPrice || p.price > maxPrice) return false;

      if (selectedCategories.length > 0) {
        const catLower = p.category.toLowerCase();
        const matches = selectedCategories.some(
          (sel) => catLower === sel.toLowerCase() || catLower.includes(sel.toLowerCase()),
        );
        if (!matches) return false;
      }

      if (needle) {
        if (
          !p.name.toLowerCase().includes(needle) &&
          !p.category.toLowerCase().includes(needle)
        ) {
          return false;
        }
      }

      return true;
    });

    if (sort === "price-low") list.sort((a, b) => a.price - b.price);
    else if (sort === "price-high") list.sort((a, b) => b.price - a.price);
    else if (sort === "name-asc") list.sort((a, b) => a.name.localeCompare(b.name));

    return list;
  }, [
    products,
    search,
    inStockOnly,
    includeOutOfStock,
    minPrice,
    maxPrice,
    selectedCategories,
    sort,
  ]);

  const activeFilterCount =
    selectedCategories.length +
    selectedPackages.length +
    (minPrice > 0 || maxPrice < maxCatalogPrice ? 1 : 0) +
    (search.trim() ? 1 : 0);

  function toggleCategory(cat: string) {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );
  }

  function togglePackage(pkg: string) {
    setSelectedPackages((prev) =>
      prev.includes(pkg) ? prev.filter((p) => p !== pkg) : [...prev, pkg],
    );
  }

  function resetAll() {
    setSearch("");
    setInStockOnly(true);
    setIncludeOutOfStock(false);
    setMinPrice(0);
    setMaxPrice(maxCatalogPrice);
    setSelectedPackages([]);
    setSelectedCategories([]);
  }

  return (
    <div className="shop-page-wrapper" id="shop-page-wrapper">
      <div
        className={`shop-filter-backdrop${mobileOpen ? " active" : ""}`}
        id="shopFilterBackdrop"
        onClick={() => setMobileOpen(false)}
      />

      <div className="shop-breadcrumb-bar">
        <nav className="breadcrumb" id="shopBreadcrumbNav" aria-label="Breadcrumb">
          <Link href="/">Home</Link>
          <span className="sep">›</span>
          <span className="current">
            {selectedCategories.length === 1 ? selectedCategories[0] : "Shop"}
          </span>
        </nav>
      </div>

      <div className="mobile-filter-bar">
        <button
          type="button"
          className="btn-mobile-filter"
          id="btnMobileFilterToggle"
          onClick={() => setMobileOpen(true)}
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
          >
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span>Filter Products</span>
          {activeFilterCount > 0 && (
            <span className="mobile-filter-badge">{activeFilterCount}</span>
          )}
        </button>
        <div className="mobile-item-count" id="mobileCatalogItemCount">
          {filtered.length} {filtered.length === 1 ? "item" : "items"}
        </div>
      </div>

      <div className="shop-catalog-layout">
        <aside className={`shop-sidebar${mobileOpen ? " active" : ""}`} id="shopSidebar">
          <div className="sidebar-mobile-header">
            <h3>Filter Spices</h3>
            <button
              type="button"
              className="btn-close-sidebar"
              id="btnMobileFilterClose"
              aria-label="Close filters"
              onClick={() => setMobileOpen(false)}
            >
              ✕
            </button>
          </div>

          <h3 className="filters-heading">Filters</h3>

          {search.trim() !== "" && (
            <div style={{ marginBottom: "14px" }}>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.currentTarget.value)}
                placeholder="Search spices..."
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: "8px",
                  border: "1px solid #cbd5e1",
                }}
              />
            </div>
          )}

          <div className="filter-group">
            <div
              className="filter-group-header"
              onClick={() =>
                setOpenGroups((prev) => ({ ...prev, availability: !prev.availability }))
              }
            >
              <span>Availability</span>
              <span className="toggle-icon">{openGroups.availability ? "▴" : "▾"}</span>
            </div>
            {openGroups.availability && (
              <div className="filter-group-body">
                <label className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.currentTarget.checked)}
                    className="filter-input"
                  />
                  <span className="custom-check" />
                  <span className="label-text">In stock</span>
                </label>
                <label className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={includeOutOfStock}
                    onChange={(e) => setIncludeOutOfStock(e.currentTarget.checked)}
                    className="filter-input"
                  />
                  <span className="custom-check" />
                  <span className="label-text">Out of stock</span>
                </label>
              </div>
            )}
          </div>

          <div className="filter-group">
            <div
              className="filter-group-header"
              onClick={() => setOpenGroups((prev) => ({ ...prev, price: !prev.price }))}
            >
              <span>Price</span>
              <span className="toggle-icon">{openGroups.price ? "▴" : "▾"}</span>
            </div>
            {openGroups.price && (
              <div className="filter-group-body">
                <div className="price-inputs-wrap">
                  <div className="price-field">
                    <span className="currency">₹</span>
                    <input
                      type="number"
                      id="minPriceInput"
                      value={minPrice}
                      min={0}
                      max={maxCatalogPrice}
                      onChange={(e) => setMinPrice(Number(e.currentTarget.value) || 0)}
                    />
                  </div>
                  <span className="to-text">to</span>
                  <div className="price-field">
                    <span className="currency">₹</span>
                    <input
                      type="number"
                      id="maxPriceInput"
                      value={maxPrice}
                      min={0}
                      max={maxCatalogPrice}
                      onChange={(e) =>
                        setMaxPrice(Number(e.currentTarget.value) || maxCatalogPrice)
                      }
                    />
                  </div>
                </div>
                <p className="price-hint">
                  The highest price is ₹{maxCatalogPrice.toFixed(2)}
                </p>
              </div>
            )}
          </div>

          <div className="filter-group">
            <div
              className="filter-group-header"
              onClick={() => setOpenGroups((prev) => ({ ...prev, package: !prev.package }))}
            >
              <span>Package type</span>
              <span className="toggle-icon">{openGroups.package ? "▴" : "▾"}</span>
            </div>
            {openGroups.package && (
              <div className="filter-group-body">
                {[
                  { value: "pet", label: "PET Jar" },
                  { value: "pouch", label: "Ziplock Pouch" },
                  { value: "sachet", label: "Sachet" },
                ].map((pkg) => (
                  <label className="filter-checkbox" key={pkg.value}>
                    <input
                      type="checkbox"
                      checked={selectedPackages.includes(pkg.value)}
                      onChange={() => togglePackage(pkg.value)}
                      className="filter-input package-filter-input"
                    />
                    <span className="custom-check" />
                    <span className="label-text">{pkg.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="filter-group">
            <div
              className="filter-group-header"
              onClick={() => setOpenGroups((prev) => ({ ...prev, category: !prev.category }))}
            >
              <span>Category</span>
              <span className="toggle-icon">{openGroups.category ? "▴" : "▾"}</span>
            </div>
            {openGroups.category && (
              <div className="filter-group-body">
                {allCategories.map((cat) => (
                  <label className="filter-checkbox" key={cat}>
                    <input
                      type="checkbox"
                      checked={selectedCategories.some(
                        (s) => s.toLowerCase() === cat.toLowerCase(),
                      )}
                      onChange={() => toggleCategory(cat)}
                      className="filter-input"
                    />
                    <span className="custom-check" />
                    <span className="label-text">{cat}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="sidebar-mobile-footer">
            <button type="button" className="btn-reset-filters" onClick={resetAll}>
              Reset All
            </button>
            <button
              type="button"
              className="btn-apply-filters"
              onClick={() => setMobileOpen(false)}
            >
              Apply Filters
            </button>
          </div>
        </aside>

        <div className="shop-catalog">
          <div className="catalog-toolbar">
            <div className="item-count" id="catalogItemCount" aria-live="polite">
              {filtered.length} {filtered.length === 1 ? "item" : "items"}
            </div>

            <div className="toolbar-controls">
              <div className="sort-dropdown-wrap">
                <span className="sort-label">Sort by</span>
                <select
                  id="sortSelect"
                  className="sort-select"
                  value={sort}
                  onChange={(e) => setSort(e.currentTarget.value)}
                >
                  <option value="featured">Featured</option>
                  <option value="price-low">Price: Low to High</option>
                  <option value="price-high">Price: High to Low</option>
                  <option value="name-asc">Alphabetical: A-Z</option>
                </select>
              </div>

              <div className="view-switchers">
                <button
                  type="button"
                  className={`view-btn${viewMode === "grid-3" ? " active" : ""}`}
                  aria-label="3 Grid View"
                  onClick={() => setViewMode("grid-3")}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="2" y="2" width="5" height="20" rx="1" />
                    <rect x="9.5" y="2" width="5" height="20" rx="1" />
                    <rect x="17" y="2" width="5" height="20" rx="1" />
                  </svg>
                </button>
                <button
                  type="button"
                  className={`view-btn${viewMode === "grid-2" ? " active" : ""}`}
                  aria-label="2 Grid View"
                  onClick={() => setViewMode("grid-2")}
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                    <rect x="3" y="2" width="8" height="20" rx="1" />
                    <rect x="13" y="2" width="8" height="20" rx="1" />
                  </svg>
                </button>
              </div>
            </div>
          </div>

          <div
            className={`products-grid catalog-grid${viewMode === "grid-2" ? " grid-2" : ""}`}
            id="shopProductsGrid"
          >
            {filtered.length ? (
              filtered.map((product) => <ProductCard key={product.id} product={product} />)
            ) : (
              <p className="storefront-empty-state" style={{ gridColumn: "1 / -1" }}>
                No products match your filters.{" "}
                <button
                  type="button"
                  onClick={resetAll}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#00703C",
                    fontWeight: 700,
                    cursor: "pointer",
                    textDecoration: "underline",
                  }}
                >
                  Reset filters
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
