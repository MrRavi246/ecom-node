"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { storefrontImagePath } from "@/lib/storefront-images";

function parseGalleryUrls(raw: string): string[] {
  if (!raw.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string" && item.trim() !== "");
    }
  } catch {
    return raw
      .split(/[\r\n,]+/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

export interface ProductVariantInput {
  unit_size: string;
  price: string;
  original_price: string;
  image_url: string;
  images: string;
}

export interface ProductFormInitialData {
  id?: number;
  name: string;
  category: string;
  price: string;
  original_price: string;
  unit_sizes: string;
  badge: string;
  rating: string;
  reviews_count: string;
  short_description: string;
  full_description: string;
  ingredients: string;
  usage_instructions: string;
  shelf_life: string;
  why_love_it: string;
  stock_status: "In_Stock" | "Out_of_Stock" | "Low_Stock";
  image_url: string;
  gallery_images: string;
  variants: ProductVariantInput[];
}

const CATEGORIES = [
  "Cooking Ingredients",
  "Premium Herbs",
  "Signature Seasonings",
  "Culinary Spices",
  "Spices & Herbs",
  "Spices",
  "Seasonings",
  "Blends",
  "Combo Packs",
  "Superfoods",
];

export function ProductForm({ initial }: { initial?: ProductFormInitialData }) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);

  const [name, setName] = useState(initial?.name ?? "");
  const [category, setCategory] = useState(initial?.category ?? "Spices & Herbs");
  const [price, setPrice] = useState(initial?.price ?? "");
  const [originalPrice, setOriginalPrice] = useState(initial?.original_price ?? "");
  const [unitSizes, setUnitSizes] = useState(initial?.unit_sizes ?? "50g, 100g, 250g");
  const [badge, setBadge] = useState(initial?.badge ?? "100% PURE & NATURAL");
  const [rating, setRating] = useState(initial?.rating ?? "4.9");
  const [reviewsCount, setReviewsCount] = useState(initial?.reviews_count ?? "0");
  const [shortDesc, setShortDesc] = useState(initial?.short_description ?? "");
  const [fullDesc, setFullDesc] = useState(initial?.full_description ?? "");
  const [ingredients, setIngredients] = useState(initial?.ingredients ?? "");
  const [usageInstructions, setUsageInstructions] = useState(initial?.usage_instructions ?? "");
  const [shelfLife, setShelfLife] = useState(initial?.shelf_life ?? "12 Months");
  const [whyLoveIt, setWhyLoveIt] = useState(initial?.why_love_it ?? "");
  const [stockStatus, setStockStatus] = useState<"In_Stock" | "Out_of_Stock" | "Low_Stock">(
    initial?.stock_status ?? "In_Stock",
  );
  const [imageUrl, setImageUrl] = useState(initial?.image_url ?? "");
  const [galleryImages, setGalleryImages] = useState(initial?.gallery_images ?? "");
  const [galleryUrlInput, setGalleryUrlInput] = useState("");
  const [variants, setVariants] = useState<ProductVariantInput[]>(
    initial?.variants?.length
      ? initial.variants
      : [{ unit_size: "100g", price: "", original_price: "", image_url: "", images: "" }],
  );

  const [saving, setSaving] = useState(false);
  const categoryOptions =
    initial?.category && !CATEGORIES.includes(initial.category)
      ? [initial.category, ...CATEGORIES]
      : CATEGORIES;
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function uploadImage(file: File): Promise<string | null> {
    setUploading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        headers: {
          "Content-Type": file.type || "application/octet-stream",
          "x-upload-mime": file.type || "application/octet-stream",
          "x-upload-subdir": "products",
        },
        body: file,
      });
      const data = (await res.json()) as { success?: boolean; url?: string; message?: string };
      if (!res.ok || !data.success || !data.url) {
        setError(data.message ?? "Failed to upload image.");
        return null;
      }
      return data.url;
    } catch {
      setError("Network error while uploading image.");
      return null;
    } finally {
      setUploading(false);
    }
  }

  const galleryList = parseGalleryUrls(galleryImages);

  function setGalleryList(next: string[]) {
    setGalleryImages(next.join(", "));
  }

  async function uploadMultipleGalleryImages(files: FileList) {
    const uploadedUrls: string[] = [];
    for (const file of Array.from(files)) {
      const uploaded = await uploadImage(file);
      if (uploaded) uploadedUrls.push(uploaded);
    }
    if (uploadedUrls.length > 0) {
      setGalleryList([...galleryList, ...uploadedUrls]);
    }
  }

  function addGalleryUrl() {
    const trimmed = galleryUrlInput.trim();
    if (!trimmed) return;
    setGalleryList([...galleryList, trimmed]);
    setGalleryUrlInput("");
  }

  function removeGalleryImage(index: number) {
    setGalleryList(galleryList.filter((_, idx) => idx !== index));
  }

  function moveGalleryImage(index: number, delta: -1 | 1) {
    const target = index + delta;
    if (target < 0 || target >= galleryList.length) return;
    const next = [...galleryList];
    const [moved] = next.splice(index, 1);
    if (moved !== undefined) {
      next.splice(target, 0, moved);
      setGalleryList(next);
    }
  }

  function addVariant() {
    setVariants((prev) => [
      ...prev,
      { unit_size: "", price: "", original_price: "", image_url: "", images: "" },
    ]);
  }

  function removeVariant(index: number) {
    setVariants((prev) => prev.filter((_, i) => i !== index));
  }

  function updateVariant(index: number, field: keyof ProductVariantInput, value: string) {
    setVariants((prev) => prev.map((v, i) => (i === index ? { ...v, [field]: value } : v)));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    try {
      const validVariants = variants.filter((v) => v.unit_size.trim() !== "");
      const payload = {
        name,
        category,
        price: Number(price || validVariants[0]?.price || 0),
        original_price: Number(originalPrice || validVariants[0]?.original_price || 0),
        unit_sizes: unitSizes,
        badge,
        rating: Number(rating || 4.9),
        reviews_count: Number(reviewsCount || 0),
        short_description: shortDesc,
        full_description: fullDesc,
        ingredients,
        usage_instructions: usageInstructions,
        shelf_life: shelfLife,
        why_love_it: whyLoveIt,
        stock_status: stockStatus,
        image_url: imageUrl || "/assets/images/hero img/1.webp",
        gallery_images: galleryImages,
        variants: validVariants.map((v) => ({
          unit_size: v.unit_size.trim(),
          price: Number(v.price || 0),
          original_price: Number(v.original_price || 0),
          image_url: v.image_url.trim(),
          images: v.images.trim(),
        })),
      };

      const url = isEdit ? `/api/admin/products/${initial!.id}` : "/api/admin/products";
      const method = isEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        message?: string;
        issues?: Array<{ path?: (string | number)[]; message?: string }>;
      };
      if (!res.ok || !data.success) {
        const detail = data.issues?.[0]?.message ? ` (${data.issues[0].message})` : "";
        setError((data.message ?? "Failed to save product.") + detail);
        return;
      }

      router.push("/admin/products");
      router.refresh();
    } catch {
      setError("Network error while saving product.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="admin-panel-card">
      {error && (
        <div
          style={{
            background: "#FEE2E2",
            color: "#991B1B",
            padding: "12px 16px",
            borderRadius: "8px",
            marginBottom: "20px",
            fontWeight: 600,
          }}
        >
          {error}
        </div>
      )}

      <div className="admin-form-grid">
        <div className="form-group">
          <label>Product Name *</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Pure Era Garlic Powder"
          />
        </div>

        <div className="form-group">
          <label>Category *</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categoryOptions.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label>Base Selling Price (₹) *</label>
          <input
            type="number"
            step="0.01"
            min="0"
            required
            value={price}
            onChange={(e) => setPrice(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Base MRP / Original Price (₹) *</label>
          <input
            type="number"
            step="0.01"
            min="0"
            required
            value={originalPrice}
            onChange={(e) => setOriginalPrice(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Badge Tag</label>
          <input
            type="text"
            value={badge}
            onChange={(e) => setBadge(e.target.value)}
            placeholder="100% PURE & NATURAL"
          />
        </div>

        <div className="form-group">
          <label>Stock Status</label>
          <select
            value={stockStatus}
            onChange={(e) =>
              setStockStatus(e.target.value as "In_Stock" | "Out_of_Stock" | "Low_Stock")
            }
          >
            <option value="In_Stock">In Stock</option>
            <option value="Out_of_Stock">Out of Stock</option>
          </select>
        </div>

        <div className="form-group">
          <label>Rating (0–5)</label>
          <input
            type="number"
            step="0.1"
            min="0"
            max="5"
            value={rating}
            onChange={(e) => setRating(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Reviews Count</label>
          <input
            type="number"
            min="0"
            value={reviewsCount}
            onChange={(e) => setReviewsCount(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Unit Sizes (comma separated)</label>
          <input
            type="text"
            value={unitSizes}
            onChange={(e) => setUnitSizes(e.target.value)}
            placeholder="50g, 100g, 250g"
          />
        </div>

        <div className="form-group">
          <label>Shelf Life</label>
          <input
            type="text"
            value={shelfLife}
            onChange={(e) => setShelfLife(e.target.value)}
            placeholder="12 Months"
          />
        </div>
      </div>

      <div className="form-group" style={{ marginTop: "16px" }}>
        <label>Main Image URL * (or upload below)</label>
        <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
          <input
            type="text"
            required
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="/assets/images/hero img/1.webp"
            style={{ flex: 1, minWidth: "220px" }}
          />
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              const uploaded = await uploadImage(file);
              if (uploaded) setImageUrl(uploaded);
              e.target.value = "";
            }}
          />
        </div>
        {imageUrl.trim() && (
          <div style={{ marginTop: "10px", display: "flex", alignItems: "center", gap: "10px" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={storefrontImagePath(imageUrl.trim())}
              alt="Main product preview"
              style={{
                width: "72px",
                height: "72px",
                objectFit: "cover",
                borderRadius: "8px",
                border: "1px solid #E2E8F0",
                background: "#FFFFFF",
              }}
            />
            <span style={{ fontSize: "12px", color: "#64748B" }}>Main image preview</span>
          </div>
        )}
      </div>

      <div className="form-group" style={{ marginTop: "16px" }}>
        <label>Additional Product Images (shown after main image on Shop &amp; Product pages)</label>
        <div style={{ display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap", marginBottom: "10px" }}>
          <input
            type="file"
            accept="image/*"
            multiple
            disabled={uploading}
            onChange={async (e) => {
              const files = e.target.files;
              if (!files || files.length === 0) return;
              await uploadMultipleGalleryImages(files);
              e.target.value = "";
            }}
          />
          <span style={{ fontSize: "12px", color: "#64748B" }}>
            {uploading ? "Uploading..." : "Select one or multiple images to upload"}
          </span>
        </div>
        <div style={{ display: "flex", gap: "8px", alignItems: "center", marginBottom: "10px" }}>
          <input
            type="text"
            value={galleryUrlInput}
            onChange={(e) => setGalleryUrlInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addGalleryUrl();
              }
            }}
            placeholder="Or paste an image URL and click Add"
            style={{ flex: 1 }}
          />
          <button type="button" onClick={addGalleryUrl} className="btn-act btn-act-edit">
            + Add URL
          </button>
        </div>

        {galleryList.length > 0 && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
              gap: "10px",
              marginTop: "10px",
            }}
          >
            {galleryList.map((url, idx) => (
              <div
                key={`${url}-${idx}`}
                style={{
                  border: "1px solid #E2E8F0",
                  borderRadius: "8px",
                  padding: "6px",
                  background: "#F8FAFC",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                }}
              >
                <div style={{ position: "relative" }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={storefrontImagePath(url)}
                    alt={`Gallery image ${idx + 1}`}
                    style={{
                      width: "100%",
                      height: "84px",
                      objectFit: "cover",
                      borderRadius: "6px",
                      background: "#FFFFFF",
                    }}
                  />
                  <span
                    style={{
                      position: "absolute",
                      top: "4px",
                      left: "4px",
                      background: "rgba(15, 23, 42, 0.75)",
                      color: "#FFFFFF",
                      fontSize: "10px",
                      fontWeight: 700,
                      padding: "2px 6px",
                      borderRadius: "999px",
                    }}
                  >
                    #{idx + 1}
                  </span>
                </div>
                <div style={{ display: "flex", gap: "4px", justifyContent: "space-between" }}>
                  <button
                    type="button"
                    onClick={() => moveGalleryImage(idx, -1)}
                    disabled={idx === 0}
                    className="btn-act"
                    title="Move left"
                    style={{ padding: "2px 6px", fontSize: "12px" }}
                  >
                    ←
                  </button>
                  <button
                    type="button"
                    onClick={() => moveGalleryImage(idx, 1)}
                    disabled={idx === galleryList.length - 1}
                    className="btn-act"
                    title="Move right"
                    style={{ padding: "2px 6px", fontSize: "12px" }}
                  >
                    →
                  </button>
                  <button
                    type="button"
                    onClick={() => removeGalleryImage(idx)}
                    className="btn-act btn-act-delete"
                    title="Remove image"
                    style={{ padding: "2px 6px", fontSize: "12px" }}
                  >
                    ×
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="form-group" style={{ marginTop: "16px" }}>
        <label>Short Description</label>
        <textarea rows={2} value={shortDesc} onChange={(e) => setShortDesc(e.target.value)} />
      </div>

      <div className="form-group" style={{ marginTop: "16px" }}>
        <label>Full Description</label>
        <textarea rows={4} value={fullDesc} onChange={(e) => setFullDesc(e.target.value)} />
      </div>

      <div className="admin-form-grid" style={{ marginTop: "16px" }}>
        <div className="form-group">
          <label>Ingredients</label>
          <textarea rows={3} value={ingredients} onChange={(e) => setIngredients(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Usage Instructions</label>
          <textarea
            rows={3}
            value={usageInstructions}
            onChange={(e) => setUsageInstructions(e.target.value)}
          />
        </div>
      </div>

      <div className="form-group" style={{ marginTop: "16px" }}>
        <label>Why You&apos;ll Love It (one point per line or comma separated)</label>
        <textarea rows={3} value={whyLoveIt} onChange={(e) => setWhyLoveIt(e.target.value)} />
      </div>

      <div style={{ marginTop: "28px", borderTop: "1px solid #E2E8F0", paddingTop: "20px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: "14px",
          }}
        >
          <h3 style={{ margin: 0, fontSize: "16px", fontWeight: 700 }}>Product Variants</h3>
          <button type="button" onClick={addVariant} className="btn-act btn-act-edit">
            + Add Variant
          </button>
        </div>

        {variants.map((variant, idx) => (
          <div key={idx} className="variant-grid-row">
            <input
              type="text"
              placeholder="Size (e.g. 100g)"
              value={variant.unit_size}
              onChange={(e) => updateVariant(idx, "unit_size", e.target.value)}
            />
            <input
              type="number"
              step="0.01"
              placeholder="Price (₹)"
              value={variant.price}
              onChange={(e) => updateVariant(idx, "price", e.target.value)}
            />
            <input
              type="number"
              step="0.01"
              placeholder="MRP (₹)"
              value={variant.original_price}
              onChange={(e) => updateVariant(idx, "original_price", e.target.value)}
            />
            <input
              type="text"
              placeholder="Variant Image URL"
              value={variant.image_url}
              onChange={(e) => updateVariant(idx, "image_url", e.target.value)}
            />
            <button
              type="button"
              onClick={() => removeVariant(idx)}
              className="btn-act btn-act-delete"
            >
              Remove
            </button>
          </div>
        ))}
      </div>

      <div style={{ marginTop: "28px", display: "flex", gap: "12px" }}>
        <button type="submit" disabled={saving || uploading} className="btn-topbar-add">
          {saving ? "Saving..." : isEdit ? "Update Product" : "Save Product"}
        </button>
        <Link
          href="/admin/products"
          style={{
            padding: "10px 20px",
            borderRadius: "8px",
            background: "#F1F5F9",
            color: "#334155",
            fontWeight: 600,
            textDecoration: "none",
          }}
        >
          Cancel
        </Link>
      </div>
    </form>
  );
}
