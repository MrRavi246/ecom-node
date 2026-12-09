import { connection } from "next/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BlogForm } from "../../../../../../components/admin/BlogForm";
import { prisma } from "../../../../../../lib/prisma";

export default async function AdminEditBlogPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const blogId = Number.parseInt(id, 10);
  if (!Number.isInteger(blogId) || blogId <= 0) notFound();

  const b = await prisma.blogs.findUnique({ where: { id: blogId } });
  if (!b) notFound();

  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>Edit Blog Post</h1>
          <span>{b.title}</span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/blogs" className="btn-ap-link">
            ← Back to Blogs
          </Link>
        </div>
      </header>
      <div className="admin-container">
        <BlogForm
          initial={{
            id: b.id,
            title: b.title,
            slug: b.slug,
            meta_title: b.meta_title ?? "",
            meta_description: b.meta_description ?? "",
            category: b.category ?? "Spice Guides",
            spice_tag: b.spice_tag ?? "General",
            excerpt: b.excerpt ?? "",
            content: b.content,
            author: b.author ?? "Chef Ananya Sharma",
            read_time: b.read_time ?? "5 min read",
            image_path: b.image_path ?? "assets/images/hero img/1.webp",
            is_featured: Boolean(b.is_featured),
            status: b.status ?? "published",
            focus_keyword: b.focus_keyword ?? "",
            secondary_keywords: b.secondary_keywords ?? "",
            canonical_url: b.canonical_url ?? "",
          }}
        />
      </div>
    </>
  );
}
