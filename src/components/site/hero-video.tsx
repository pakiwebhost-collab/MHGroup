import { ArrowRight } from "lucide-react";

/**
 * Homepage hero — keeps the original site's YouTube background video (q65E7Dhp3RE),
 * full-height layout, 50% dark overlay, left-aligned heading and the "Details" button.
 */
export function HeroVideo({ title, subtitle, videoId, buttonText, buttonHref }: { title: string; subtitle: string; videoId: string; buttonText?: string; buttonHref?: string }) {
  // Accepts a bare video ID or any YouTube address.
  const id = videoId.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)?.[1] ?? (/^[\w-]{11}$/.test(videoId) ? videoId : "");
  const href = buttonHref || "#core-services";
  const src = `https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&rel=0&playsinline=1&cc_load_policy=0&modestbranding=1&disablekb=1&iv_load_policy=3&enablejsapi=0`;
  return (
    <section aria-label="Introduction" className="relative isolate flex min-h-[640px] items-center overflow-hidden bg-black text-white h-[100svh] max-h-[1000px]">
      {/* Poster shown until the video starts */}
      {id && <div className="absolute inset-0 -z-30 bg-cover bg-center" style={{ backgroundImage: `url(https://i.ytimg.com/vi/${id}/maxresdefault.jpg)` }} aria-hidden />}
      {id && <div className="pointer-events-none absolute inset-0 -z-20 overflow-hidden" aria-hidden>
        <iframe
          src={src}
          title="MH Group introduction video"
          allow="autoplay; encrypted-media; picture-in-picture"
          tabIndex={-1}
          className="absolute left-1/2 top-1/2 h-[56.25vw] min-h-full w-[177.78vh] min-w-full -translate-x-1/2 -translate-y-1/2 scale-[1.35] border-0"
        />
      </div>}
      {/* Original overlay: black at 50% */}
      <div className="absolute inset-0 -z-10 bg-black/50" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-black/50 to-transparent" aria-hidden />

      <div className="container-site pt-24">
        <h1 className="max-w-3xl text-balance text-4xl font-bold leading-[1.15] sm:text-5xl lg:text-[3.5rem]">{title}</h1>
        <p className="mt-5 max-w-xl text-base text-white/90 sm:text-lg">{subtitle}</p>
        {buttonText && (
          <a href={href} className="group mt-9 inline-flex items-center gap-2 rounded-full border-2 border-maroon px-7 py-3 text-sm font-semibold text-white transition hover:bg-maroon">
            {buttonText} <ArrowRight className="size-4 transition group-hover:translate-x-1" aria-hidden />
          </a>
        )}
      </div>

      <a href={href} className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-white/70 hover:text-white md:flex" aria-label="Scroll to our core services">
        Scroll
        <span className="h-10 w-px bg-gradient-to-b from-white/80 to-transparent" />
      </a>
    </section>
  );
}
