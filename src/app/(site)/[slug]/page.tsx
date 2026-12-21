import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPublishedPage, listPublishedPages } from "@/lib/cms/data";
import { getSiteInfo } from "@/lib/cms/site-info";
import { getPublishedPostBySlug } from "@/lib/posts";
import { pageMetadata } from "@/lib/seo";
import { PageView } from "@/components/site/page-view";
import { PostView, postMetadata } from "@/components/site/post-view";

type Props = { params: Promise<{ slug: string }> };

// CMS pages and blog posts share one address space (/slug/); a page wins if both exist.
// Pages are pre-rendered at build time; saving in the CMS refreshes them. New pages and blog
// posts are rendered on first visit and cached; the timer picks up scheduled posts.
export const dynamicParams = true;
export const revalidate = 300;

// These have their own routes.
const OWN_ROUTE = new Set(["home", "blog"]);

export async function generateStaticParams() {
  try {
    return (await listPublishedPages()).filter((p) => !OWN_ROUTE.has(p.slug)).map((p) => ({ slug: p.slug }));
  } catch (e) {
    console.warn("[pages] database unavailable at build time; pages will be rendered on first visit:", (e as Error).message);
    return [];
  }
}

async function loadPage(slug: string) {
  return OWN_ROUTE.has(slug) ? null : getPublishedPage(slug);
}

async function loadPost(slug: string) {
  if (!/^[a-z0-9][a-z0-9-]{0,189}$/.test(slug)) return null;
  return getPublishedPostBySlug(slug);
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const page = await loadPage(slug);
  if (page) return pageMetadata(page, await getSiteInfo());
  const post = await loadPost(slug);
  return post ? postMetadata(post) : { title: "Page not found", robots: { index: false } };
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const page = await loadPage(slug);
  if (page) return <PageView page={page} info={await getSiteInfo()} />;
  const post = await loadPost(slug);
  if (!post) notFound();
  return <PostView post={post} />;
}
