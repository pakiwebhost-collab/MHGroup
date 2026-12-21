"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { cn } from "@/lib/utils";

type Img = { src: string; alt: string; category?: string };

export function GalleryGrid({ images, categories = [], title }: { images: Img[]; categories?: string[]; title?: string }) {
  const [filter, setFilter] = useState<string>("All");
  const [open, setOpen] = useState<number | null>(null);
  const shown = useMemo(() => (filter === "All" ? images : images.filter((i) => i.category === filter)), [filter, images]);
  const cats = categories.filter((c) => images.some((i) => i.category === c));

  return (
    <div>
      {cats.length > 1 && (
        <div role="tablist" aria-label="Filter gallery" className="-mx-1 mb-8 flex gap-2 overflow-x-auto px-1 pb-2 sm:flex-wrap sm:overflow-visible">
          {["All", ...cats].map((c) => (
            <button
              key={c}
              role="tab"
              aria-selected={filter === c}
              onClick={() => setFilter(c)}
              className={cn(
                "shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition",
                filter === c ? "border-maroon bg-maroon text-white shadow-md shadow-maroon/25" : "border-border bg-white text-neutral-700 hover:border-maroon hover:text-maroon",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      )}
      <div className="columns-2 gap-3 sm:gap-4 md:columns-3 lg:columns-4">
        {shown.map((img, i) => (
          <button
            key={img.src}
            type="button"
            onClick={() => setOpen(i)}
            className="group relative mb-3 block w-full overflow-hidden rounded-xl bg-muted sm:mb-4"
            aria-label={`Open image ${i + 1}${img.category ? ` — ${img.category}` : ""}`}
          >
            <Image src={img.src} alt={img.alt || img.category || title || "MH Group gallery photo"} width={600} height={450} sizes="(min-width:1024px) 25vw, (min-width:768px) 33vw, 50vw" className="h-auto w-full transition duration-500 group-hover:scale-105" />
            <span className="absolute inset-0 flex items-end bg-gradient-to-t from-navy/80 via-transparent to-transparent p-3 opacity-0 transition group-hover:opacity-100">
              <span className="flex w-full items-center justify-between text-left text-xs font-medium text-white">
                {img.category || ""}
                <Expand className="size-4" aria-hidden />
              </span>
            </span>
          </button>
        ))}
      </div>
      {open !== null && <Lightbox images={shown} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />}
    </div>
  );
}

export function Lightbox({ images, index, onClose, onIndex }: { images: Img[]; index: number; onClose: () => void; onIndex: (i: number) => void }) {
  const prev = useCallback(() => onIndex((index - 1 + images.length) % images.length), [index, images.length, onIndex]);
  const next = useCallback(() => onIndex((index + 1) % images.length), [index, images.length, onIndex]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") prev();
      if (e.key === "ArrowRight") next();
    };
    document.addEventListener("keydown", k);
    const o = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", k);
      document.body.style.overflow = o;
    };
  }, [onClose, prev, next]);
  const img = images[index];
  return (
    <div role="dialog" aria-modal="true" aria-label="Image viewer" className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4" onClick={onClose}>
      <button type="button" onClick={onClose} className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Close">
        <X className="size-6" />
      </button>
      {images.length > 1 && (
        <>
          <button type="button" onClick={(e) => (e.stopPropagation(), prev())} className="absolute left-3 grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Previous image">
            <ChevronLeft className="size-6" />
          </button>
          <button type="button" onClick={(e) => (e.stopPropagation(), next())} className="absolute right-3 grid size-11 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20" aria-label="Next image">
            <ChevronRight className="size-6" />
          </button>
        </>
      )}
      <figure className="relative max-h-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
        <Image src={img.src} alt={img.alt || img.category || "Gallery image"} width={1600} height={1200} sizes="90vw" className="max-h-[82vh] w-auto rounded-lg object-contain" />
        <figcaption className="mt-3 text-center text-sm text-white/70">
          {img.category && <span className="mr-2 text-white">{img.category}</span>}
          {index + 1} / {images.length}
        </figcaption>
      </figure>
    </div>
  );
}
