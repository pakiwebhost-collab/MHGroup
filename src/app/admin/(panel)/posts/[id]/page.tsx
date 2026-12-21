import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { query } from "@/lib/db";
import { getPostById } from "@/lib/posts";
import { SITE_URL } from "@/lib/site";
import { toPktInput } from "@/lib/admin-format";
import { PageHeader, Notice } from "@/components/admin/page-header";
import { PostForm } from "@/components/admin/post-form";
import { ConfirmSubmit } from "@/components/admin/confirm-submit";
import { deletePostAction } from "@/app/admin/actions";

export const metadata = { title: "Edit post" };

export default async function EditPostPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const post = await getPostById(Number(id) || 0);
  if (!post) notFound();
  const cats = await query<{ category: string }>("SELECT DISTINCT category FROM posts WHERE category IS NOT NULL AND category <> '' ORDER BY category");
  return (
    <>
      <Link href="/admin/posts/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ink"><ArrowLeft className="size-4" /> All posts</Link>
      <PageHeader title="Edit post" description={`Last updated ${new Date(post.updated_at).toLocaleString("en-GB", { timeZone: "Asia/Karachi" })}`} actions={<ConfirmSubmit action={deletePostAction} id={post.id} label="Delete" title="Delete this post?" description={`“${post.title}” will be permanently deleted. This cannot be undone.`} />} />
      {sp.saved && <Notice>Post created.</Notice>}
      <PostForm
        siteUrl={SITE_URL}
        categories={cats.map((c) => c.category)}
        post={{
          id: post.id,
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt ?? "",
          content: post.content,
          category: post.category ?? "",
          tags: post.tags ?? "",
          status: post.status,
          published_at: toPktInput(post.published_at),
          seo_title: post.seo_title ?? "",
          seo_description: post.seo_description ?? "",
          canonical_url: post.canonical_url ?? "",
          noindex: !!post.noindex,
          featured_image: post.featured_image,
          featured_alt: post.featured_alt ?? "",
        }}
      />
    </>
  );
}
