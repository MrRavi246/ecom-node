import Link from "next/link";
import { BlogForm } from "../../../../../components/admin/BlogForm";

export default function AdminAddBlogPage() {
  return (
    <>
      <header className="admin-topbar">
        <div className="topbar-title">
          <h1>New Blog Post</h1>
          <span>Write and publish a new article.</span>
        </div>
        <div className="topbar-actions">
          <Link href="/admin/blogs" className="btn-ap-link">
            ← Back to Blogs
          </Link>
        </div>
      </header>
      <div className="admin-container">
        <BlogForm />
      </div>
    </>
  );
}
