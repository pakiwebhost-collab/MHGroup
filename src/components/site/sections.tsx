import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { Aladin } from "next/font/google";
import { ArrowRight, Award, CheckCircle2, ChevronRight, Clock, Mail, MapPin, Phone, Users } from "lucide-react";
import type { RenderBlock } from "@/lib/content-types";
import type { Section } from "@/lib/cms/fields";
import { findInMenu, getMegaMenuItem, getPageBanners, type Page } from "@/lib/cms/data";
import { telHref, type SiteInfo } from "@/lib/cms/site-info";
import { ICONS } from "@/lib/cms/icons";
import { latestPosts, type PostCard as PostCardT } from "@/lib/posts";
import { listPublishedTeam, type TeamMember } from "@/lib/team";
import { sanitizeRichText } from "@/lib/sanitize";
import { cn } from "@/lib/utils";
import { Blocks } from "./blocks";
import { ContactForm, ContactFormFromUrl } from "./contact-form";
import { Counter } from "./counter";
import { CtaBand } from "./cta-band";
import { Faq } from "./faq";
import { GalleryGrid } from "./gallery-grid";
import { HeroVideo } from "./hero-video";
import { IndustryGrid } from "./industries";
import { PostCard } from "./post-card";
import { Reveal } from "./reveal";
import { CallbackCard, SectionSidebar } from "./section-sidebar";
import { FacebookIcon, LinkedinIcon } from "./social-icons";
import { TeamCard } from "./team-card";

// Decorative display face used for the "Honoring Our Pioneers" banner on the live site.
const aladin = Aladin({ weight: "400", subsets: ["latin"], display: "swap" });

export type SectionCtx = { page: Page; info: SiteInfo };

// Typed access to the section's fields (cleaned when saved, but always read defensively).
const s = (o: Section, k: string) => (typeof o[k] === "string" ? (o[k] as string) : "");
const n = (o: Section, k: string) => Number(o[k]) || 0;
const list = <T,>(o: Section, k: string) => (Array.isArray(o[k]) ? (o[k] as T[]) : []);
const rich = (html: string) => ({ __html: sanitizeRichText(html) });
type Card = { title?: string; text?: string; image?: string; icon?: string; href?: string };

const BG: Record<string, string> = { white: "bg-white", mist: "bg-mist", grey: "bg-[#f2f2f2]", dark: "bg-navy text-white", image: "relative isolate overflow-hidden bg-[#1c1c1c] text-white" };
const copyClass = "space-y-4 text-[15px] font-medium leading-relaxed text-[#636363] [&_b]:font-semibold [&_b]:text-ink [&_strong]:font-semibold [&_strong]:text-ink";

function Icon({ name, className }: { name?: string; className?: string }) {
  const C = name ? ICONS[name] : undefined;
  return C ? <C className={className} aria-hidden /> : null;
}

function SectionTitle({ children, center, light, className }: { children: React.ReactNode; center?: boolean; light?: boolean; className?: string }) {
  return (
    <div className={cn(center && "text-center", className)}>
      <h2 className={cn("text-3xl font-bold leading-tight sm:text-[2.35rem]", light ? "text-white" : "text-ink")}>{children}</h2>
      <span className={cn("heading-rule", center && "heading-rule-center")} aria-hidden />
    </div>
  );
}

/** Heading in one of two styles: small label + heading, or heading with the red rule. */
function Heading({ o, center, light }: { o: Section; center?: boolean; light?: boolean }) {
  const h = s(o, "heading");
  if (s(o, "headingStyle") === "rule") return h ? <SectionTitle center={center} light={light}>{h}</SectionTitle> : null;
  return (
    <>
      {s(o, "eyebrow") && <p className={cn("eyebrow", center && "justify-center", light && "text-white/80")}>{s(o, "eyebrow")}</p>}
      {h && <h2 className={cn("text-3xl font-bold sm:text-4xl", s(o, "eyebrow") && "mt-4", light ? "text-white" : "text-ink")}>{h}</h2>}
    </>
  );
}

function SectionButton({ o, variant }: { o: Section; variant: "ink" | "maroon" | "outline" }) {
  if (!s(o, "buttonText") || !s(o, "buttonHref")) return null;
  const cls = {
    ink: "inline-flex items-center gap-2 self-start rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white transition hover:bg-maroon md:self-auto",
    maroon: "inline-flex shrink-0 items-center gap-2 self-start rounded-md bg-maroon px-6 py-3 text-sm font-semibold text-white shadow-md transition hover:bg-maroon-dark lg:self-auto",
    outline: "inline-flex items-center gap-2 self-start rounded-full border border-ink px-6 py-3 text-sm font-semibold text-ink transition hover:bg-ink hover:text-white md:self-auto",
  }[variant];
  return (
    <Link href={s(o, "buttonHref")} className={cls}>
      {s(o, "buttonText")} {variant === "maroon" ? <ChevronRight className="size-4" aria-hidden /> : <ArrowRight className="size-4" />}
    </Link>
  );
}

// ───────────────────────────── Sections ─────────────────────────────

export async function SectionView({ section: o, ctx, index }: { section: Section; ctx: SectionCtx; index: number }) {
  switch (o.type) {
    case "content":
      return <ContentSection o={o} ctx={ctx} />;
    case "hero_video":
      return <HeroVideo title={s(o, "title")} subtitle={s(o, "subtitle")} videoId={s(o, "videoId")} buttonText={s(o, "buttonText")} buttonHref={s(o, "buttonHref")} />;
    case "highlights":
      return (
        <section aria-label="Highlights" className="relative z-10 -mt-px border-b border-border bg-white">
          <div className="container-site grid grid-cols-2 divide-x divide-border md:grid-cols-4">
            {list<Card>(o, "items").map((it, i) => (
              <div key={i} className="flex items-center gap-3 px-3 py-5 sm:px-6">
                <Icon name={it.icon} className="size-8 shrink-0 text-maroon" />
                <div>
                  <p className="text-sm font-semibold text-ink sm:text-base">{it.title}</p>
                  <p className="text-xs text-muted-foreground">{it.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      );
    case "card_grid":
      return <CardGrid o={o} />;
    case "stats":
      return <Stats o={o} />;
    case "split_intro":
      return (
        <section className={cn(BG[s(o, "background")] || "bg-mist", "py-16 lg:py-24")}>
          <div className="container-site grid items-center gap-8 lg:grid-cols-[1fr_auto_1fr] lg:gap-12">
            <h2 className="text-3xl font-bold leading-tight text-ink sm:text-4xl lg:text-right lg:text-[2.5rem]">{s(o, "heading")}</h2>
            <span className="hidden h-28 w-px bg-[#9a9a9a] lg:block" aria-hidden />
            <div className={copyClass} dangerouslySetInnerHTML={rich(s(o, "html"))} />
          </div>
        </section>
      );
    case "story": {
      const people = list<{ name?: string; image?: string }>(o, "people").filter((p) => p.image);
      return (
        <section className={cn(BG[s(o, "background")] || "bg-mist", "py-16 lg:py-24", index > 0 && (s(o, "background") || "mist") === "mist" && "pt-0 lg:pt-0")}>
          <div className="container-site">
            {s(o, "heading") && <SectionTitle>{s(o, "heading")}</SectionTitle>}
            {s(o, "bannerText") && (
              <div className="mt-8 rounded-2xl bg-maroon px-6 py-5 text-center shadow-lg shadow-maroon/20">
                <h3 className={cn(aladin.className, "text-2xl leading-snug text-white sm:text-[1.8rem]")}>{s(o, "bannerText")}</h3>
              </div>
            )}
            <div className={cn("mt-12 grid items-start gap-10 lg:gap-16", people.length && "lg:grid-cols-[1.2fr_1fr]")}>
              <div className={copyClass} dangerouslySetInnerHTML={rich(s(o, "html"))} />
              {people.length > 0 && (
                <div className="mx-auto grid w-full max-w-md gap-6">
                  {people.map((p, i) => (
                    <figure key={i} className="relative overflow-hidden rounded-3xl bg-[#3a2a22] shadow-xl">
                      <Image src={p.image!} alt={p.name || ""} width={476} height={420} sizes="(min-width:1024px) 28rem, 100vw" className="h-auto w-full" />
                      {p.name && <figcaption className="absolute inset-x-4 bottom-4 rounded-xl bg-white/95 px-4 py-3 text-center text-sm font-semibold text-maroon shadow">{p.name}</figcaption>}
                    </figure>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>
      );
    }
    case "text_image": {
      const left = s(o, "imagePosition") === "left";
      return (
        <section className={cn(BG[s(o, "background")] || "bg-white", "py-20 lg:py-24")}>
          <div className={cn("container-site grid items-center gap-12 lg:gap-16", s(o, "image") && "lg:grid-cols-2")}>
            <Reveal className={cn(left && "order-1 lg:order-2")}>
              <Heading o={o} />
              <div className={cn(copyClass, "mt-6")} dangerouslySetInnerHTML={rich(s(o, "html"))} />
            </Reveal>
            {s(o, "image") && (
              <Image src={s(o, "image")} alt={s(o, "imageAlt")} width={1059} height={800} sizes="(min-width:1024px) 40vw, 100vw" className={cn("h-auto w-full", left && "order-2 lg:order-1")} />
            )}
          </div>
        </section>
      );
    }
    case "text_two_images": {
      const imgs = list<{ src?: string; alt?: string }>(o, "images").filter((i) => i.src);
      return (
        <section className="py-20 lg:py-28">
          <div className="container-site grid gap-12 lg:grid-cols-12 lg:gap-16">
            <div className="lg:col-span-6">
              <Reveal>
                <Heading o={o} />
                <div className="prose-mh mt-6" dangerouslySetInnerHTML={rich(s(o, "html"))} />
                {s(o, "subheading") && <h3 className="mt-10 text-2xl font-bold text-ink">{s(o, "subheading")}</h3>}
                {s(o, "html2") && <div className="prose-mh mt-4" dangerouslySetInnerHTML={rich(s(o, "html2"))} />}
              </Reveal>
            </div>
            <div className="lg:col-span-6">
              {imgs.length > 0 && (
                <Reveal className="grid grid-cols-2 gap-4">
                  {imgs.slice(0, 2).map((im, i) => (
                    <div key={i} className={cn("relative aspect-[3/4] overflow-hidden rounded-3xl bg-muted", i === 0 && "mt-10")}>
                      <Image src={im.src!} alt={im.alt || ""} fill sizes="(min-width:1024px) 25vw, 50vw" className="object-cover" />
                    </div>
                  ))}
                </Reveal>
              )}
              {s(o, "asideHtml") && (
                <Reveal className="prose-mh mt-8">
                  <div dangerouslySetInnerHTML={rich(s(o, "asideHtml"))} />
                </Reveal>
              )}
            </div>
          </div>
        </section>
      );
    }
    case "checklist":
      return (
        <section className="bg-mist py-20 lg:py-24">
          <div className="container-site grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <Heading o={o} />
              <div className="prose-mh mt-5" dangerouslySetInnerHTML={rich(s(o, "html"))} />
            </Reveal>
            <div className="lg:col-span-7">
              <ul className="grid gap-4 sm:grid-cols-2">
                {list<string>(o, "items").map((t, i) => (
                  <Reveal key={i} delay={(i % 2) * 0.06}>
                    <li className="flex h-full gap-3 rounded-2xl bg-white p-5 text-sm leading-relaxed text-neutral-700 shadow-sm ring-1 ring-border">
                      <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-maroon" aria-hidden />
                      {t}
                    </li>
                  </Reveal>
                ))}
              </ul>
              {s(o, "note") && <p className="mt-6 rounded-2xl border-l-4 border-maroon bg-white p-5 text-sm font-medium text-ink shadow-sm" dangerouslySetInnerHTML={{ __html: sanitizeRichText(s(o, "note")).replace(/<\/?p>/g, "") }} />}
            </div>
          </div>
        </section>
      );
    case "projects":
      return <Projects o={o} />;
    case "industries":
      return (
        <section className="relative overflow-hidden bg-navy py-20 text-white lg:py-24">
          <div className="container-site relative">
            <Reveal className="mx-auto max-w-2xl text-center">
              <Heading o={o} center light />
              {s(o, "intro") && <p className="mt-4 text-white/70">{s(o, "intro")}</p>}
            </Reveal>
            <div className="mt-12">
              <IndustryGrid items={list<string>(o, "items")} dark />
            </div>
          </div>
        </section>
      );
    case "faq": {
      const items = list<{ q: string; a: string }>(o, "items").filter((i) => i.q);
      const aside = s(o, "heading") || s(o, "text") || s(o, "highlightValue");
      return (
        <section className="py-20 lg:py-28">
          <div className={cn("container-site grid gap-12 lg:gap-16", aside && "lg:grid-cols-12")}>
            {aside && (
              <Reveal className="lg:col-span-5">
                <Heading o={o} />
                {s(o, "text") && <p className="mt-4 text-neutral-600">{s(o, "text")}</p>}
                {s(o, "highlightValue") && (
                  <div className="mt-8 flex items-center gap-5 rounded-2xl bg-maroon p-6 text-white shadow-xl shadow-maroon/20">
                    {s(o, "highlightImage") && <Image src={s(o, "highlightImage")} alt="" width={72} height={72} className="size-16 shrink-0" />}
                    <div>
                      <p className="text-3xl font-bold">{s(o, "highlightValue")}</p>
                      <p className="text-sm text-white/80">{s(o, "highlightText")}</p>
                    </div>
                  </div>
                )}
                {s(o, "buttonText") && s(o, "buttonHref") && (
                  <Link href={s(o, "buttonHref")} className="mt-8 inline-flex items-center gap-2 rounded-full bg-maroon px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-maroon/25 transition hover:bg-maroon-dark">
                    {s(o, "buttonText")} <ArrowRight className="size-4" />
                  </Link>
                )}
              </Reveal>
            )}
            <div className={aside ? "lg:col-span-7" : "mx-auto w-full max-w-3xl"}>{items.length > 0 && <Faq items={items} />}</div>
          </div>
        </section>
      );
    }
    case "flip_cards":
      return (
        <section className="bg-[#f2f2f2] py-20 lg:py-24">
          <div className="container-site">
            {s(o, "heading") && <SectionTitle>{s(o, "heading")}</SectionTitle>}
            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {list<{ title?: string; subtitle?: string; text?: string; image?: string }>(o, "items").map((f, i) => (
                // Tap/focus (or hover) reveals the full text, like the flip boxes on the original page.
                <div key={i} tabIndex={0} className="group relative h-[26rem] overflow-hidden rounded-2xl bg-navy text-white outline-none focus-visible:ring-2 focus-visible:ring-maroon">
                  {f.image && <Image src={f.image} alt="" fill sizes="(min-width:1024px) 25vw, (min-width:640px) 50vw, 100vw" className="object-cover" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent transition-opacity duration-300 group-hover:opacity-0 group-focus:opacity-0" aria-hidden />
                  <div className="absolute inset-x-0 bottom-0 p-5 transition-opacity duration-300 group-hover:opacity-0 group-focus:opacity-0">
                    <h3 className="text-lg font-semibold">{f.title}</h3>
                    {f.subtitle && <p className="mt-1 text-sm text-white/85">{f.subtitle}</p>}
                  </div>
                  <div className="absolute inset-0 flex flex-col justify-center bg-maroon/95 p-6 opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus:opacity-100">
                    <h3 className="text-lg font-semibold">{f.title}</h3>
                    {f.subtitle && <p className="mt-1 text-sm font-medium text-white/80">{f.subtitle}</p>}
                    <p className="mt-4 text-sm leading-relaxed text-white/95">{f.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      );
    case "gallery": {
      const images = list<{ src: string; alt: string; category?: string }>(o, "images").filter((i) => i.src);
      const categories = [...new Set(images.map((i) => i.category).filter(Boolean))] as string[];
      return <section className="container-site py-14 lg:py-20">{images.length > 0 && <GalleryGrid images={images} categories={categories} title={ctx.page.title} />}</section>;
    }
    case "business_list":
      return <BusinessList o={o} />;
    case "latest_posts":
      return <LatestPosts o={o} />;
    case "offices":
      return <Offices o={o} info={ctx.info} />;
    case "contact":
      return <Contact o={o} info={ctx.info} />;
    case "team_members":
      return <TeamMembers o={o} />;
    case "cta":
      return <CtaBand info={ctx.info} heading={s(o, "heading")} text={s(o, "text")} buttonText={s(o, "buttonText")} buttonHref={s(o, "buttonHref")} />;
    default:
      return null;
  }
}

// ───────────────────────────── Larger sections ─────────────────────────────

async function ContentSection({ o, ctx }: { o: Section; ctx: SectionCtx }) {
  const hit = await findInMenu(ctx.page.route);
  const children = hit?.item.children;
  const blocks = list<RenderBlock>(o, "blocks");
  const sidebar = o.sidebar !== false;
  return (
    <div className={cn("container-site grid gap-10 py-14 lg:gap-12 lg:py-20", sidebar && "lg:grid-cols-12")}>
      <article className={cn("min-w-0", sidebar ? "lg:col-span-8" : "mx-auto w-full max-w-4xl")}>
        <Blocks blocks={blocks} title={ctx.page.title} />
        {children && children.length > 0 && (
          <section aria-labelledby="sub-services" className="mt-14">
            <h2 id="sub-services" className="text-2xl font-bold text-ink">
              Explore {hit!.item.label}
            </h2>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {children.map((c) => (
                <Link key={c.id} href={c.href} className="group flex items-center justify-between rounded-xl border border-border bg-white px-5 py-4 text-[15px] font-medium text-ink shadow-sm transition hover:border-maroon/40 hover:text-maroon hover:shadow-md">
                  {c.label}
                  <ArrowRight className="size-4 text-neutral-300 transition group-hover:translate-x-1 group-hover:text-maroon" aria-hidden />
                </Link>
              ))}
            </div>
          </section>
        )}
      </article>
      {sidebar && <div className="lg:col-span-4">{hit ? <SectionSidebar group={hit.group} current={ctx.page.route} info={ctx.info} /> : <CallbackCard info={ctx.info} />}</div>}
    </div>
  );
}

function CardGrid({ o }: { o: Section }) {
  const style = s(o, "style") || "numbered";
  const center = s(o, "align") !== "left";
  const bg = s(o, "background") || "white";
  const dark = bg === "image" || bg === "dark";
  const rule = s(o, "headingStyle") === "rule";
  const items = list<Card>(o, "items");
  const linkText = s(o, "linkText");
  const intro = s(o, "intro");

  const header = center ? (
    <Reveal className="mx-auto max-w-2xl text-center">
      <Heading o={o} center light={dark} />
      {intro && <div className={cn("mt-4", dark ? "text-white/80" : rule ? copyClass : "text-neutral-600")} dangerouslySetInnerHTML={rich(intro)} />}
      {s(o, "buttonText") && (
        <div className="mt-6 flex justify-center">
          <SectionButton o={o} variant={rule ? "maroon" : "ink"} />
        </div>
      )}
    </Reveal>
  ) : (
    <div className={cn("flex flex-col justify-between gap-6", rule ? "lg:flex-row lg:items-end" : "md:flex-row md:items-end")}>
      <Reveal className={cn(rule && "max-w-3xl")}>
        <Heading o={o} light={dark} />
        {intro && <div className={cn(rule ? cn(copyClass, "mt-6") : "mt-4 max-w-2xl text-neutral-600")} dangerouslySetInnerHTML={rich(intro)} />}
      </Reveal>
      <SectionButton o={o} variant={rule ? "maroon" : "ink"} />
    </div>
  );

  const grid = {
    image: "mt-14 grid gap-6 md:grid-cols-3",
    numbered: "mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3",
    glass: "mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4",
    outline: "mt-16 grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3",
  }[style];

  return (
    <section id={s(o, "anchor") || undefined} className={cn(BG[bg], s(o, "anchor") && "scroll-mt-20", rule && !dark ? "py-20 lg:py-24" : "py-20 lg:py-28")}>
      {bg === "image" && s(o, "backgroundImage") && (
        <>
          <Image src={s(o, "backgroundImage")} alt="" fill sizes="100vw" className="-z-20 object-cover" />
          <div className="absolute inset-0 -z-10 bg-black/45" aria-hidden />
        </>
      )}
      <div className="container-site">
        {header}
        <div className={grid}>
          {items.map((c, i) => (
            <Reveal key={i} delay={style === "numbered" ? (i % 3) * 0.06 : i * 0.08} className="h-full">
              <CardItem c={c} i={i} style={style} linkText={linkText} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Wrap({ href, className, children }: { href?: string; className: string; children: React.ReactNode }) {
  return href ? (
    <Link href={href} className={className}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}

function CardItem({ c, i, style, linkText }: { c: Card; i: number; style: string; linkText: string }) {
  if (style === "image")
    return (
      <Wrap href={c.href} className="group relative block h-full overflow-hidden rounded-3xl bg-navy text-white shadow-xl shadow-navy/10">
        {c.image && (
          <div className="relative aspect-[758/336] overflow-hidden">
            <Image src={c.image} alt={c.title || ""} fill sizes="(min-width:768px) 33vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/10 to-transparent" />
          </div>
        )}
        <div className="relative p-7">
          <h3 className="text-xl font-semibold">{c.title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-white/75">{c.text}</p>
          {c.href && linkText && (
            <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-white/80">
              {linkText} <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden />
            </span>
          )}
        </div>
      </Wrap>
    );
  if (style === "glass")
    return (
      <Wrap href={c.href} className="flex h-full flex-col items-center rounded-2xl border border-white/25 bg-white/15 px-6 py-9 text-center text-white">
        <span className="grid size-16 place-items-center rounded-full bg-maroon text-white shadow-lg">
          <Icon name={c.icon} className="size-7" />
        </span>
        <h3 className="mt-5 text-xl font-semibold">{c.title}</h3>
        <p className="mt-3 text-sm font-medium leading-relaxed text-white/85">{c.text}</p>
      </Wrap>
    );
  if (style === "outline")
    return (
      <Wrap href={c.href} className="group relative flex h-full flex-col items-center rounded-lg border border-[#e4e4e4] bg-white px-7 pb-7 pt-12 text-center shadow-[0_6px_18px_rgba(0,0,0,0.12)] transition hover:-translate-y-1 hover:shadow-[0_10px_26px_rgba(0,0,0,0.16)]">
        <span className="absolute -top-7 left-1/2 grid size-14 -translate-x-1/2 place-items-center bg-white text-maroon">
          <Icon name={c.icon} className="size-9" />
        </span>
        <h3 className="text-base font-semibold text-ink">{c.title}</h3>
        <p className="mt-3 text-sm leading-relaxed text-[#636363]">{c.text}</p>
        {c.href && linkText && (
          <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-maroon">
            {linkText} <ChevronRight className="size-4 transition group-hover:translate-x-1" aria-hidden />
          </span>
        )}
      </Wrap>
    );
  return (
    <Wrap href={c.href} className="group flex h-full flex-col rounded-2xl bg-white p-7 shadow-sm ring-1 ring-border transition hover:-translate-y-1 hover:shadow-xl hover:shadow-navy/10 hover:ring-maroon/30">
      {c.icon ? (
        <span className="grid size-12 place-items-center rounded-xl bg-maroon text-white"><Icon name={c.icon} className="size-6" /></span>
      ) : (
        <span className="grid size-12 place-items-center rounded-xl bg-maroon text-sm font-bold text-white">{String(i + 1).padStart(2, "0")}</span>
      )}
      <h3 className="mt-5 text-lg font-semibold text-ink group-hover:text-maroon">{c.title}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-neutral-600">{c.text}</p>
      {c.href && linkText && (
        <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-maroon">
          {linkText} <ArrowRight className="size-4 transition group-hover:translate-x-1" />
        </span>
      )}
    </Wrap>
  );
}

function Stats({ o }: { o: Section }) {
  const items = list<{ value: number; suffix?: string; label?: string; icon?: string }>(o, "items");
  if (s(o, "style") === "icons")
    return (
      <section className="relative isolate bg-mist py-16 lg:py-20">
        <div className="absolute inset-0 -z-10 bg-[url('/wp-content/uploads/2024/11/bg-section-01.png')] bg-repeat opacity-70" aria-hidden />
        <div className="container-site">
          {s(o, "heading") && <h2 className="text-center text-2xl font-semibold text-ink sm:text-3xl">{s(o, "heading")}</h2>}
          <div className="mt-12 grid grid-cols-2 gap-y-10 lg:grid-cols-4 lg:divide-x lg:divide-[#d9d9d9]">
            {items.map((it, i) => (
              <div key={i} className="flex flex-col items-center text-center">
                <span className="grid size-16 place-items-center rounded-full bg-maroon text-white shadow-lg shadow-maroon/25">
                  <Icon name={it.icon} className="size-8" />
                </span>
                <Counter value={Number(it.value) || 0} suffix={it.suffix || ""} className="mt-4 text-4xl font-bold text-ink" />
                <p className="mt-1 text-sm font-medium text-ink">{it.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  return (
    <section className="relative isolate border-y border-border bg-mist py-16">
      <div className="absolute inset-0 -z-10 bg-[url('/wp-content/uploads/2024/11/bg-section-01.png')] bg-repeat opacity-70" aria-hidden />
      <div className="container-site">
        {s(o, "heading") && (
          <>
            <h2 className="text-center text-2xl font-semibold text-ink sm:text-3xl">{s(o, "heading")}</h2>
            <span className="heading-rule heading-rule-center" aria-hidden />
          </>
        )}
        <dl className="mt-10 grid grid-cols-2 gap-y-8 sm:grid-cols-4 sm:divide-x sm:divide-[#d9d9d9]">
          {items.map((c, i) => (
            <div key={i} className="text-center">
              <dt className="sr-only">{c.label}</dt>
              <dd>
                <Counter value={Number(c.value) || 0} suffix={c.suffix || ""} className="block text-4xl font-bold text-maroon" />
                <span className="mt-1 block text-sm font-medium text-ink" aria-hidden>
                  {c.label}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

async function Projects({ o }: { o: Section }) {
  const banners = await getPageBanners().catch(() => ({}) as Record<string, string>);
  const items = list<Card>(o, "items").map((p) => ({ ...p, image: p.image || (p.href ? banners[p.href] : "") || "" }));
  if (s(o, "layout") === "mosaic")
    return (
      <section className="py-20 lg:py-28">
        <div className="container-site">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <Reveal>
              <Heading o={o} />
            </Reveal>
            <SectionButton o={o} variant="outline" />
          </div>
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((p, i) => (
              <Reveal key={i} delay={(i % 4) * 0.05} className={i === 0 ? "sm:col-span-2 lg:row-span-2" : ""}>
                <Link href={p.href || "#"} className="group relative flex h-full min-h-72 flex-col justify-end overflow-hidden rounded-3xl bg-navy p-6 text-white">
                  {p.image && <Image src={p.image} alt={p.title || ""} fill sizes={i === 0 ? "(min-width:1024px) 50vw, 100vw" : "(min-width:1024px) 25vw, 50vw"} className="object-cover opacity-70 transition duration-700 group-hover:scale-105 group-hover:opacity-60" />}
                  <div className="absolute inset-0 bg-gradient-to-t from-navy via-navy/40 to-transparent" />
                  <div className="relative">
                    <h3 className={i === 0 ? "text-2xl font-bold" : "text-lg font-semibold"}>{p.title}</h3>
                    <p className={`mt-2 text-sm text-white/80 ${i === 0 ? "max-w-md" : "line-clamp-3"}`}>{p.text}</p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-white/80">
                      Read More <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    );
  return (
    <section className="py-16 lg:py-20">
      {(s(o, "heading") || s(o, "intro")) && (
        <div className="container-site max-w-4xl text-center">
          {s(o, "eyebrow") && <p className="eyebrow justify-center">{s(o, "eyebrow")}</p>}
          {s(o, "heading") && <h2 className="text-3xl font-bold leading-tight text-ink sm:text-4xl">{s(o, "heading")}</h2>}
          {s(o, "intro") && <div className="prose-mh mx-auto mt-6 text-left sm:text-center" dangerouslySetInnerHTML={rich(s(o, "intro"))} />}
        </div>
      )}
      <div className="container-site mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {items.map((it, i) => (
          <Reveal key={i} delay={(i % 3) * 0.06}>
            <Link href={it.href || "#"} className="group flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-navy/10">
              <div className="relative aspect-[4/3] overflow-hidden bg-navy">
                {it.image && <Image src={it.image} alt={it.title || ""} fill sizes="(min-width:1024px) 33vw, (min-width:768px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />}
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-maroon">Project {String(i + 1).padStart(2, "0")}</span>
              </div>
              <div className="flex flex-1 flex-col p-6">
                <h3 className="text-xl font-semibold text-ink group-hover:text-maroon">{it.title}</h3>
                <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-neutral-600">{it.text}</p>
                <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-maroon">
                  Read More <ArrowRight className="size-4 transition group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
      {s(o, "buttonText") && (
        <div className="container-site mt-10 flex justify-center">
          <SectionButton o={o} variant="outline" />
        </div>
      )}
    </section>
  );
}

async function BusinessList({ o }: { o: Section }) {
  const [mega, banners] = await Promise.all([getMegaMenuItem(), getPageBanners().catch(() => ({}) as Record<string, string>)]);
  const businesses = mega?.children ?? [];
  return (
    <div className="container-site space-y-8 py-16 lg:py-24">
      {businesses.map((b, i) => {
        const img = b.image || banners[b.href];
        return (
          <Reveal key={b.id}>
            <section aria-labelledby={`biz-${i}`} className="grid overflow-hidden rounded-3xl border border-border bg-white shadow-sm lg:grid-cols-12">
              <Link href={b.href} className="group relative min-h-56 overflow-hidden bg-navy lg:col-span-4">
                {img && <Image src={img} alt={b.label} fill sizes="(min-width:1024px) 33vw, 100vw" className="object-cover opacity-90 transition duration-700 group-hover:scale-105" />}
                <div className="absolute inset-0 bg-gradient-to-t from-navy/90 via-navy/20 to-transparent" />
                <div className="absolute bottom-0 p-6 text-white">
                  <h2 id={`biz-${i}`} className="text-2xl font-bold">{b.label}</h2>
                  {b.description && <p className="mt-1 text-sm text-white/80">{b.description}</p>}
                </div>
              </Link>
              <div className="p-6 sm:p-8 lg:col-span-8">
                <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
                  {(b.children ?? []).map((c) => (
                    <li key={c.id}>
                      <Link href={c.href} className="group flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-[15px] text-neutral-700 transition hover:bg-mist hover:text-maroon">
                        <span>
                          {c.label}
                          {c.children && <span className="ml-2 text-xs text-muted-foreground">({c.children.length})</span>}
                        </span>
                        <ArrowRight className="size-4 shrink-0 text-neutral-300 transition group-hover:translate-x-0.5 group-hover:text-maroon" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
                {s(o, "buttonText") && (
                  <Link href={b.href} className="mt-5 inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-maroon">
                    {s(o, "buttonText")} <ArrowRight className="size-4" />
                  </Link>
                )}
              </div>
            </section>
          </Reveal>
        );
      })}
    </div>
  );
}

async function LatestPosts({ o }: { o: Section }) {
  let posts: PostCardT[] = [];
  try {
    posts = await latestPosts(Math.min(Math.max(n(o, "count") || 3, 1), 12));
  } catch (e) {
    console.error("[sections] latest posts unavailable:", (e as Error).message);
  }
  if (!posts.length) return null;
  return (
    <section className="bg-mist py-20 lg:py-28">
      <div className="container-site">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
          <Reveal>
            <Heading o={o} />
          </Reveal>
          <SectionButton o={o} variant="ink" />
        </div>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Offices({ o, info }: { o: Section; info: SiteInfo }) {
  return (
    <section className="py-20 lg:py-24">
      <div className="container-site grid overflow-hidden rounded-3xl border border-border bg-white shadow-xl shadow-navy/5 lg:grid-cols-2">
        <div className="p-8 sm:p-12">
          <Heading o={o} />
          <ul className="mt-8 space-y-6">
            {info.offices.map((of) => (
              <li key={of.name} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-maroon/10 text-maroon">
                  <MapPin className="size-5" aria-hidden />
                </span>
                <div>
                  <p className="font-semibold text-ink">{of.name}</p>
                  <p className="text-sm text-neutral-600">{of.address}</p>
                  {of.mapUrl && (
                    <a href={of.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-1 inline-block text-sm font-medium text-maroon hover:underline">
                      Get directions
                    </a>
                  )}
                </div>
              </li>
            ))}
            <li className="flex gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-full bg-maroon/10 text-maroon">
                <Award className="size-5" aria-hidden />
              </span>
              <div>
                <p className="font-semibold text-ink">Talk to us</p>
                <p className="text-sm text-neutral-600">
                  {info.phones[0] && (
                    <>
                      <a href={telHref(info.phones[0].label)} className="hover:text-maroon">{info.phones[0].label}</a> ·{" "}
                    </>
                  )}
                  <a href={`mailto:${info.email}`} className="hover:text-maroon">{info.email}</a>
                </p>
              </div>
            </li>
          </ul>
        </div>
        <div className="relative min-h-80 bg-muted">
          {info.mapEmbed && <iframe src={info.mapEmbed} title={`${info.legalName} location on Google Maps`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="absolute inset-0 size-full border-0" />}
        </div>
      </div>
    </section>
  );
}

function Contact({ o, info }: { o: Section; info: SiteInfo }) {
  const head = info.offices[0];
  return (
    <>
      <section className="container-site relative z-10 -mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { I: Phone, title: "Head Office Phone", body: info.phones.map((ph) => <a key={ph.label} href={telHref(ph.label)} className="block hover:text-maroon">{ph.label}</a>) },
          { I: Clock, title: "Always available", body: <p>{info.hours}</p> },
          { I: Mail, title: "Email", body: <a href={`mailto:${info.email}`} className="hover:text-maroon">{info.email}</a> },
          { I: MapPin, title: head?.name || "Office", body: head ? <a href={head.mapUrl || "#"} target="_blank" rel="noopener noreferrer" className="hover:text-maroon">{head.address.replace(/^Office # \d+,\s*/i, "").replace(/,?\s*Block[^,]*,/i, ",").replace(/\.$/, "").replace(/,\s*Pakistan$/i, "")}</a> : null },
        ].map(({ I, title, body }) => (
          <div key={title} className="rounded-2xl border border-border bg-white p-6 shadow-lg shadow-navy/5">
            <span className="grid size-12 place-items-center rounded-xl bg-maroon text-white">
              <I className="size-5" aria-hidden />
            </span>
            <h2 className="mt-4 font-semibold text-ink">{title}</h2>
            <div className="mt-1 text-sm text-neutral-600">{body}</div>
          </div>
        ))}
      </section>

      <section className="container-site grid gap-10 py-16 lg:grid-cols-12 lg:py-24">
        <div className="lg:col-span-5">
          {s(o, "officesEyebrow") && <p className="eyebrow">{s(o, "officesEyebrow")}</p>}
          {s(o, "officesHeading") && <h2 className="mt-4 text-3xl font-bold text-ink">{s(o, "officesHeading")}</h2>}
          <ul className="mt-8 space-y-6">
            {info.offices.map((of) => (
              <li key={of.name} className="rounded-2xl bg-mist p-6">
                <p className="font-semibold text-ink">{of.name}:</p>
                <p className="mt-1 text-sm text-neutral-600">{of.address}</p>
                {of.mapUrl && (
                  <a href={of.mapUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-maroon hover:underline">
                    <MapPin className="size-4" /> Open in Google Maps
                  </a>
                )}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex items-center gap-3">
            <span className="text-sm font-medium text-neutral-600">Follow us:</span>
            {info.facebook && (
              <a href={info.facebook} target="_blank" rel="noopener noreferrer" aria-label={`${info.legalName} on Facebook`} className="grid size-10 place-items-center rounded-full bg-ink text-white transition hover:bg-maroon">
                <FacebookIcon className="size-4" />
              </a>
            )}
            {info.linkedin && (
              <a href={info.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${info.legalName} on LinkedIn`} className="grid size-10 place-items-center rounded-full bg-ink text-white transition hover:bg-maroon">
                <LinkedinIcon className="size-4" />
              </a>
            )}
          </div>
        </div>
        <div id="contact-form" className="scroll-mt-28 rounded-3xl border border-border bg-white p-6 shadow-xl shadow-navy/5 sm:p-10 lg:col-span-7">
          {s(o, "formHeading") && <h2 className="text-3xl font-bold text-ink">{s(o, "formHeading")}</h2>}
          {s(o, "formText") && <p className="mt-2 text-neutral-600">{s(o, "formText")}</p>}
          <div className="mt-8">
            <Suspense fallback={<ContactForm />}>
              <ContactFormFromUrl />
            </Suspense>
          </div>
        </div>
      </section>

      {info.mapEmbed && (
        <section aria-label="Map" className="h-[420px] w-full bg-muted">
          <iframe src={info.mapEmbed} title={`${info.legalName} on Google Maps`} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="size-full border-0" />
        </section>
      )}
    </>
  );
}

async function TeamMembers({ o }: { o: Section }) {
  let members: TeamMember[] = [];
  try {
    members = await listPublishedTeam();
  } catch (e) {
    console.error("[team] unavailable:", (e as Error).message);
  }
  const groups = new Map<string, TeamMember[]>();
  for (const m of members) {
    const k = m.department?.trim() || "Our People";
    groups.set(k, [...(groups.get(k) || []), m]);
  }
  const featured = members.filter((m) => m.is_featured);
  return (
    <section className="container-site py-16 lg:py-24">
      {members.length === 0 ? (
        <div className="mx-auto max-w-xl rounded-3xl border border-dashed border-border p-12 text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-maroon/10 text-maroon">
            <Users className="size-8" aria-hidden />
          </span>
          <h2 className="mt-6 text-2xl font-bold text-ink">{s(o, "emptyHeading")}</h2>
          {s(o, "emptyText") && <p className="mt-2 text-neutral-600">{s(o, "emptyText")}</p>}
          <Link href="/contact-us/" className="mt-6 inline-flex items-center gap-2 rounded-full bg-maroon px-6 py-3 text-sm font-semibold text-white transition hover:bg-navy">
            Contact our team <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-16">
          {featured.length > 0 && groups.size > 1 && (
            <div>
              <h2 className="text-2xl font-bold text-ink sm:text-3xl">Leadership</h2>
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {featured.map((m) => (
                  <TeamCard key={m.id} member={m} large />
                ))}
              </div>
            </div>
          )}
          {[...groups.entries()].map(([dept, ms]) => {
            const shown = featured.length > 0 && groups.size > 1 ? ms.filter((m) => !m.is_featured) : ms;
            if (!shown.length) return null;
            return (
              <div key={dept}>
                <h2 className="text-2xl font-bold text-ink sm:text-3xl">{dept}</h2>
                <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {shown.map((m) => (
                    <TeamCard key={m.id} member={m} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
