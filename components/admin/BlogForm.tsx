"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export interface BlogFormInitial {
  id?: number;
  title: string;
  slug: string;
  meta_title: string;
  meta_description: string;
  category: string;
  spice_tag: string;
  excerpt: string;
  content: string;
  author: string;
  read_time: string;
  image_path: string;
  is_featured: boolean;
  status: "published" | "draft";
  focus_keyword: string;
  secondary_keywords: string;
  canonical_url: string;
}

export function BlogForm({ initial }: { initial?: BlogFormInitial }) {
  const router = useRouter();
  const isEdit = Boolean(initial?.id);

  const [title, setTitle] = useState(initial?.title ?? "");
  const [slug, setSlug] = useState(initial?.slug ?? "");
  const [metaTitle, setMetaTitle] = useState(initial?.meta_title ?? "");
  const [metaDescription, setMetaDescription] = useState(initial?.meta_description ?? "");
  const [category, setCategory] = useState(initial?.category ?? "Spice Guides");
  const [spiceTag, setSpiceTag] = useState(initial?.spice_tag ?? "General");
  const [excerpt, setExcerpt] = useState(initial?.excerpt ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [author, setAuthor] = useState(initial?.author ?? "Chef Ananya Sharma");
  const [readTime, setReadTime] = useState(initial?.read_time ?? "5 min read");
  const [imagePath, setImagePath] = useState(
    initial?.image_path ?? "assets/images/hero img/1.webp",
  );
  const [isFeatured, setIsFeatured] = useState(initial?.is_featured ?? false);
  const [status, setStatus] = useState<"published" | "draft">(initial?.status ?? "published");
  const [focusKeyword, setFocusKeyword] = useState(initial?.focus_keyword ?? "");
  const [secondaryKeywords, setSecondaryKeywords] = useState(initial?.secondary_keywords ?? "");
  const [canonicalUrl, setCanonicalUrl] = useState(initial?.canonical_url ?? "");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function generateSlug(val: string) {
    return val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  async function uploadCover(file: File) {
    setUploading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        headers: {
          "Content-Type": file.type || "application/octet-stream",
          "x-upload-mime": file.type || "application/octet-stream",
          "x-upload-subdir": "blogs",
        },
        body: file,
      });
      const data = (await res.json()) as { success?: boolean; url?: string; message?: string };
      if (res.ok && data.success && data.url) {
        setImagePath(data.url);
      } else {
        setError(data.message ?? "Upload failed.");
      }
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(isEdit ? `/api/admin/blogs/${initial!.id}` : "/api/admin/blogs", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          slug: slug || generateSlug(title),
          meta_title: metaTitle,
          meta_description: metaDescription,
          category,
          spice_tag: spiceTag,
          excerpt,
          content,
          author,
          read_time: readTime,
          image_path: imagePath,
          is_featured: isFeatured,
          status,
          focus_keyword: focusKeyword,
          secondary_keywords: secondaryKeywords,
          canonical_url: canonicalUrl,
        }),
      });
      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        setError(data.message ?? "Failed to save blog.");
        return;
      }
      router.push("/admin/blogs");
      router.refresh();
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
          <label>Post Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (!isEdit && !slug) setSlug(generateSlug(e.target.value));
            }}
          />
        </div>
        <div className="form-group">
          <label>URL Slug *</label>
          <input
            type="text"
            required
            value={slug}
            onChange={(e) => setSlug(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Category</label>
          <input type="text" value={category} onChange={(e) => setCategory(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Spice Tag</label>
          <input type="text" value={spiceTag} onChange={(e) => setSpiceTag(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Author</label>
          <input type="text" value={author} onChange={(e) => setAuthor(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Read Time</label>
          <input type="text" value={readTime} onChange={(e) => setReadTime(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Status</label>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "published" | "draft")}
          >
            <option value="published">Published</option>
            <option value="draft">Draft</option>
          </select>
        </div>
        <div className="form-group" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <input
            id="is_featured"
            type="checkbox"
            checked={isFeatured}
            onChange={(e) => setIsFeatured(e.target.checked)}
            style={{ width: "auto" }}
          />
          <label htmlFor="is_featured" style={{ margin: 0 }}>
            Featured Post
          </label>
        </div>
      </div>

      <div className="form-group" style={{ marginTop: "16px" }}>
        <label>Cover Image Path (or upload)</label>
        <div style={{ display: "flex", gap: "12px", alignItems: "center" }}>
          <input
            type="text"
            value={imagePath}
            onChange={(e) => setImagePath(e.target.value)}
            style={{ flex: 1 }}
          />
          <input
            type="file"
            accept="image/*"
            disabled={uploading}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void uploadCover(f);
            }}
          />
        </div>
      </div>

      <div className="form-group" style={{ marginTop: "16px" }}>
        <label>Excerpt</label>
        <textarea rows={2} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} />
      </div>

      <div className="form-group" style={{ marginTop: "16px" }}>
        <label>Content (HTML, sanitized on save) *</label>
        <textarea rows={12} required value={content} onChange={(e) => setContent(e.target.value)} />
      </div>

      <div className="admin-form-grid" style={{ marginTop: "16px" }}>
        <div className="form-group">
          <label>Meta Title</label>
          <input type="text" value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} />
        </div>
        <div className="form-group">
          <label>Focus Keyword</label>
          <input
            type="text"
            value={focusKeyword}
            onChange={(e) => setFocusKeyword(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Secondary Keywords</label>
          <input
            type="text"
            value={secondaryKeywords}
            onChange={(e) => setSecondaryKeywords(e.target.value)}
          />
        </div>
        <div className="form-group">
          <label>Canonical URL</label>
          <input
            type="text"
            value={canonicalUrl}
            onChange={(e) => setCanonicalUrl(e.target.value)}
          />
        </div>
      </div>

      <div className="form-group" style={{ marginTop: "16px" }}>
        <label>Meta Description</label>
        <textarea
          rows={2}
          value={metaDescription}
          onChange={(e) => setMetaDescription(e.target.value)}
        />
      </div>

      <div style={{ marginTop: "24px", display: "flex", gap: "12px" }}>
        <button type="submit" disabled={saving || uploading} className="btn-topbar-add">
          {saving ? "Saving..." : isEdit ? "Update Post" : "Publish Post"}
        </button>
        <Link
          href="/admin/blogs"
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
