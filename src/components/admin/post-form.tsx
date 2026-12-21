"use client";

import Image from "next/image";
import { submitWithoutReset } from "@/lib/form";
import { useActionState, useEffect, useMemo, useState } from "react";
import { ExternalLink, Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { savePost, type FormState } from "@/app/admin/actions";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RichEditor } from "./rich-editor";
import { slugify } from "@/lib/slug";
import { cn } from "@/lib/utils";

export type PostFormData = {
  id?: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string;
  status: "draft" | "published";
  published_at: string; // yyyy-MM-ddTHH:mm (Pakistan time)
  seo_title: string;
  seo_description: string;
  canonical_url: string;
  noindex: boolean;
  featured_image: string | null;
  featured_alt: string;
};

function Field({ label, error, hint, children, htmlFor }: { label: string; error?: string; hint?: string; children: React.ReactNode; htmlFor: string }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? <p className="text-xs text-destructive">{error}</p> : hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function PostForm({ post, categories, siteUrl }: { post: PostFormData; categories: string[]; siteUrl: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(savePost, null);
  const [title, setTitle] = useState(post.title);
  const [slug, setSlug] = useState(post.slug);
  const [slugTouched, setSlugTouched] = useState(!!post.id);
  const [seoTitle, setSeoTitle] = useState(post.seo_title);
  const [seoDesc, setSeoDesc] = useState(post.seo_description);
  const [preview, setPreview] = useState<string | null>(post.featured_image);
  const e = state?.errors ?? {};

  useEffect(() => {
    if (!state) return;
    if (state.ok) toast.success(state.message);
    else toast.error(state.message);
  }, [state]);

  const effectiveSlug = slugTouched ? slug : slugify(title);
  const googleTitle = useMemo(() => seoTitle || `${title || "Post title"} - MHGroup`, [seoTitle, title]);

  return (
    <form action={action} onSubmit={submitWithoutReset(action)} className="grid grid-cols-1 gap-6 lg:grid-cols-3 [&>*]:min-w-0">
      {post.id && <input type="hidden" name="id" value={post.id} />}
      <div className="space-y-6 lg:col-span-2">
        <div className="space-y-5 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
          <Field label="Title *" htmlFor="title" error={e.title}>
            <Input id="title" name="title" value={title} onChange={(ev) => setTitle(ev.target.value)} required maxLength={255} className="h-11 text-base font-medium" aria-invalid={!!e.title} />
          </Field>
          <Field label="URL slug" htmlFor="slug" error={e.slug} hint={`${siteUrl}/${effectiveSlug || "your-post"}/`}>
            <Input id="slug" name="slug" value={effectiveSlug} onChange={(ev) => { setSlugTouched(true); setSlug(slugify(ev.target.value)); }} maxLength={190} aria-invalid={!!e.slug} />
          </Field>
          <Field label="Content *" htmlFor="content" error={e.content}>
            <RichEditor name="content" defaultValue={post.content} invalid={!!e.content} />
          </Field>
          <Field label="Excerpt" htmlFor="excerpt" error={e.excerpt} hint="Short summary shown on blog cards. Leave empty to generate it from the content.">
            <Textarea id="excerpt" name="excerpt" defaultValue={post.excerpt} rows={3} maxLength={600} />
          </Field>
        </div>

        <div className="space-y-5 rounded-2xl border border-border bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-semibold text-ink">Search engine optimisation</h2>
          <div className="rounded-xl bg-muted/50 p-4">
            <p className="text-xs text-muted-foreground">Google preview</p>
            <p className="mt-1 truncate text-lg text-[#1a0dab]">{googleTitle}</p>
            <p className="truncate text-xs text-[#006621]">{siteUrl}/{effectiveSlug}/</p>
            <p className="mt-1 line-clamp-2 text-sm text-neutral-600">{seoDesc || "Add a meta description to control the snippet shown in search results."}</p>
          </div>
          <Field label="SEO title" htmlFor="seo_title" error={e.seo_title} hint={`${seoTitle.length}/60 characters recommended. Leave empty to use the post title.`}>
            <Input id="seo_title" name="seo_title" value={seoTitle} onChange={(ev) => setSeoTitle(ev.target.value)} maxLength={255} />
          </Field>
          <Field label="Meta description" htmlFor="seo_description" error={e.seo_description} hint={`${seoDesc.length}/160 characters recommended.`}>
            <Textarea id="seo_description" name="seo_description" value={seoDesc} onChange={(ev) => setSeoDesc(ev.target.value)} rows={3} maxLength={500} />
          </Field>
          <Field label="Canonical URL" htmlFor="canonical_url" error={e.canonical_url} hint="Optional. Leave empty to use this post's own URL.">
            <Input id="canonical_url" name="canonical_url" defaultValue={post.canonical_url} placeholder="https://mhgroup.com.pk/…" />
          </Field>
          <label className="flex items-center gap-2 text-sm text-neutral-700">
            <input type="checkbox" name="noindex" defaultChecked={post.noindex} className="size-4 rounded border-input" /> Hide from search engines (noindex)
          </label>
        </div>
      </div>

      <div className="space-y-6">
        <div className="sticky top-6 space-y-6">
          <div className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-ink">Publish</h2>
            <Field label="Status" htmlFor="status">
              <select id="status" name="status" defaultValue={post.status} className="h-10 w-full rounded-md border border-input bg-white px-3 text-sm">
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </Field>
            <Field label="Publish date (Pakistan time)" htmlFor="published_at" hint="A future date schedules the post.">
              <Input id="published_at" name="published_at" type="datetime-local" defaultValue={post.published_at} />
            </Field>
            <button type="submit" disabled={pending} className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue text-sm font-semibold text-white transition hover:bg-navy disabled:opacity-70">
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} {pending ? "Saving…" : "Save post"}
            </button>
            {post.id && post.status === "published" && (
              <a href={`/${post.slug}/`} target="_blank" rel="noopener" className="flex items-center justify-center gap-1.5 text-sm font-medium text-blue hover:underline">
                View on website <ExternalLink className="size-3.5" />
              </a>
            )}
          </div>

          <div className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-ink">Featured image</h2>
            <div className={cn("relative aspect-[16/10] overflow-hidden rounded-xl bg-muted", !preview && "grid place-items-center text-xs text-muted-foreground")}>
              {preview ? <Image src={preview} alt="" fill sizes="320px" className="object-cover" unoptimized={preview.startsWith("blob:")} /> : "No image"}
            </div>
            <Field label="Upload image" htmlFor="featured_file" error={e.featured_file} hint="JPG, PNG, WebP — max 5 MB. 1200×750 px works best.">
              <Input id="featured_file" name="featured_file" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={(ev) => { const f = ev.target.files?.[0]; if (f) setPreview(URL.createObjectURL(f)); }} />
            </Field>
            {post.featured_image && (
              <label className="flex items-center gap-2 text-sm text-neutral-700">
                <input type="checkbox" name="remove_featured" className="size-4" /> Remove current image
              </label>
            )}
            <Field label="Alt text" htmlFor="featured_alt">
              <Input id="featured_alt" name="featured_alt" defaultValue={post.featured_alt} maxLength={255} placeholder="Describe the image" />
            </Field>
          </div>

          <div className="space-y-4 rounded-2xl border border-border bg-white p-5 shadow-sm">
            <h2 className="font-semibold text-ink">Organise</h2>
            <Field label="Category" htmlFor="category" hint="Pick an existing category or type a new one.">
              <Input id="category" name="category" defaultValue={post.category} list="categories" maxLength={120} />
              <datalist id="categories">
                {categories.map((c) => <option key={c} value={c} />)}
              </datalist>
            </Field>
            <Field label="Tags" htmlFor="tags" hint="Comma separated.">
              <Input id="tags" name="tags" defaultValue={post.tags} maxLength={500} />
            </Field>
          </div>
        </div>
      </div>
    </form>
  );
}
