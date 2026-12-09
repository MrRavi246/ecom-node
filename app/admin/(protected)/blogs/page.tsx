import { connection } from "next/server";
import Link from "next/link";
import { DeleteBlogButton } from "../../../../components/admin/DeleteBlogButton";
import { prisma } from "../../../../lib/prisma";

export default async function AdminBlogsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const query = (sp.q ?? "").trim();
  const page = Math.max(1, Number.parseInt(sp.page ?? "1", 10) || 1);
  const pageSize = 20;

  const where = query
    ? {
        OR: [{ title: { contains: query } }, { category: { contains: query } }],
      }
    : {};

  const [total, blogs] = await Promise.all([
    prisma.blogs.count({ where }),
    prisma.blogs.findMany({
      where,
      orderBy: { id: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true,
        title: true,
        slug: true,
        category: true,
        author: true,
        status: true,
        view_count: true,
        created_at: true,
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Blog Posts Manager</h1>
          <span>Create, edit, and publish SEO articles and spice guides.</span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/blogs/add" className="btn-topbar-add">
            + New Blog Post
          </Link>
        </div>
      </header>

      <div className="admin-container">
        <div className="admin-panel-card">
          <div className="ap-card-header" style={{ flexWrap: "wrap", gap: "12px" }}>
            <h2>All Posts ({total})</h2>
            <form method="GET" style={{ display: "flex", gap: "8px" }}>
              <input
                type="text"
                name="q"
                defaultValue={query}
                placeholder="Search title or category..."
                style={{ padding: "8px 12px", borderRadius: "8px", border: "1px solid #CBD5E1" }}
              />
              <button type="submit" className="btn-act btn-act-edit">
                Search
              </button>
            </form>
          </div>

          <div className="table-responsive">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th>Author</th>
                  <th>Status</th>
                  <th>Views</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {blogs.length > 0 ? (
                  blogs.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <strong>{b.title}</strong>
                        <div style={{ fontSize: "12px", color: "#64748B" }}>/blog/{b.slug}</div>
                      </td>
                      <td>
                        <span className="cat-pill">{b.category ?? "General"}</span>
                      </td>
                      <td>{b.author ?? "Pure Era"}</td>
                      <td>
                        <span
                          className={`status-badge ${
                            b.status === "published" ? "stock-in" : "stock-out"
                          }`}
                        >
                          {b.status ?? "published"}
                        </span>
                      </td>
                      <td>{b.view_count ?? 0}</td>
                      <td>
                        <div className="action-btns">
                          <Link
                            href={`/blog/${b.slug}`}
                            target="_blank"
                            className="btn-act btn-act-edit"
                          >
                            View
                          </Link>
                          <Link
                            href={`/admin/blogs/${b.id}/edit`}
                            className="btn-act btn-act-edit"
                          >
                            Edit
                          </Link>
                          <DeleteBlogButton blogId={b.id} />
                        </div>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={6} style={{ textAlign: "center", padding: "30px", color: "#94A3B8" }}>
                      No blog posts found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div style={{ display: "flex", gap: "8px", padding: "16px", justifyContent: "flex-end" }}>
              {page > 1 && (
                <Link
                  href={`/admin/blogs?page=${page - 1}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                  className="btn-act btn-act-edit"
                >
                  Previous
                </Link>
              )}
              <span style={{ alignSelf: "center", fontSize: "13px", color: "#64748B" }}>
                Page {page} of {totalPages}
              </span>
              {page < totalPages && (
                <Link
                  href={`/admin/blogs?page=${page + 1}${query ? `&q=${encodeURIComponent(query)}` : ""}`}
                  className="btn-act btn-act-edit"
                >
                  Next
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
