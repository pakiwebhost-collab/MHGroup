"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Lightbox } from "./gallery-grid";
import { cn } from "@/lib/utils";

export function ImageSlider({ images, alt }: { images: { src: string; alt: string }[]; alt: string }) {
  const [i, setI] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  if (!images.length) return null;
  const go = (d: number) => setI((v) => (v + d + images.length) % images.length);
  return (
    <div className="not-prose my-8">
      <div className="group relative aspect-[16/10] overflow-hidden rounded-2xl bg-muted shadow-lg shadow-navy/10">
        {images.map((img, idx) => (
          <button key={img.src} type="button" onClick={() => setOpen(idx)} className={cn("absolute inset-0 transition-opacity duration-500", idx === i ? "opacity-100" : "pointer-events-none opacity-0")} aria-label={`View image ${idx + 1} larger`} tabIndex={idx === i ? 0 : -1}>
            <Image src={img.src} alt={img.alt || alt} fill sizes="(min-width:1024px) 60vw, 100vw" className="object-cover" priority={idx === 0} />
          </button>
        ))}
        {images.length > 1 && (
          <>
            <button type="button" onClick={() => go(-1)} className="absolute left-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy shadow transition hover:bg-white" aria-label="Previous image">
              <ChevronLeft className="size-5" />
            </button>
            <button type="button" onClick={() => go(1)} className="absolute right-3 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-navy shadow transition hover:bg-white" aria-label="Next image">
              <ChevronRight className="size-5" />
            </button>
            <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
              {images.map((_, idx) => (
                <button key={idx} type="button" onClick={() => setI(idx)} className={cn("h-1.5 rounded-full transition-all", idx === i ? "w-6 bg-white" : "w-1.5 bg-white/60")} aria-label={`Show image ${idx + 1}`} />
              ))}
            </div>
          </>
        )}
      </div>
      {open !== null && <Lightbox images={images} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />}
    </div>
  );
}
