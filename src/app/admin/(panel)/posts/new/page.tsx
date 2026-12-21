import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { query } from "@/lib/db";
import { SITE_URL } from "@/lib/site";
import { PageHeader } from "@/components/admin/page-header";
import { PostForm } from "@/components/admin/post-form";

export const metadata = { title: "New post" };

export default async function NewPostPage() {
  const cats = await query<{ category: string }>("SELECT DISTINCT category FROM posts WHERE category IS NOT NULL AND category <> '' ORDER BY category");
  return (
    <>
      <Link href="/admin/posts/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink"><ArrowLeft className="size-4" /> All posts</Link>
      <PageHeader title="New post" />
      <PostForm
        siteUrl={SITE_URL}
        categories={cats.map((c) => c.category)}
        post={{ title: "", slug: "", excerpt: "", content: "", category: "", tags: "", status: "draft", published_at: "", seo_title: "", seo_description: "", canonical_url: "", noindex: false, featured_image: null, featured_alt: "" }}
      />
    </>
  );
}
