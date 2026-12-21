"use client";

import Image from "next/image";
import { Mail, Phone } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { LinkedinIcon } from "./social-icons";
import { cn } from "@/lib/utils";

type Member = { id: number; name: string; designation: string; department: string | null; bio: string | null; photo: string | null; email: string | null; phone: string | null; linkedin: string | null };

const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");

function Photo({ m, sizes }: { m: Member; sizes: string }) {
  return m.photo ? (
    <Image src={m.photo} alt={`${m.name}, ${m.designation}`} fill sizes={sizes} className="object-cover transition duration-700 group-hover:scale-105" />
  ) : (
    <div className="grid size-full place-items-center bg-navy text-4xl font-bold text-white/90">{initials(m.name)}</div>
  );
}

function Links({ m }: { m: Member }) {
  return (
    <div className="flex gap-2">
      {m.email && (
        <a href={`mailto:${m.email}`} aria-label={`Email ${m.name}`} className="grid size-9 place-items-center rounded-full bg-mist text-ink transition hover:bg-maroon hover:text-white">
          <Mail className="size-4" />
        </a>
      )}
      {m.phone && (
        <a href={`tel:${m.phone.replace(/[^\d+]/g, "")}`} aria-label={`Call ${m.name}`} className="grid size-9 place-items-center rounded-full bg-mist text-ink transition hover:bg-maroon hover:text-white">
          <Phone className="size-4" />
        </a>
      )}
      {m.linkedin && (
        <a href={m.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${m.name} on LinkedIn`} className="grid size-9 place-items-center rounded-full bg-mist text-ink transition hover:bg-maroon hover:text-white">
          <LinkedinIcon className="size-4" />
        </a>
      )}
    </div>
  );
}

export function TeamCard({ member: m, large = false }: { member: Member; large?: boolean }) {
  return (
    <Dialog>
      <article className="group overflow-hidden rounded-3xl border border-border bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl hover:shadow-navy/10">
        <DialogTrigger asChild>
          <button type="button" className="block w-full text-left" aria-label={`View profile of ${m.name}`}>
            <div className={cn("relative overflow-hidden bg-muted", large ? "aspect-[4/4]" : "aspect-[4/5]")}>
              <Photo m={m} sizes="(min-width:1280px) 25vw, (min-width:640px) 50vw, 100vw" />
            </div>
          </button>
        </DialogTrigger>
        <div className="p-5">
          <h3 className="text-lg font-semibold text-ink">{m.name}</h3>
          <p className="text-sm font-medium text-maroon">{m.designation}</p>
          {m.bio && <p className="mt-2 line-clamp-2 text-sm text-neutral-600">{m.bio}</p>}
          <div className="mt-4 flex items-center justify-between gap-3">
            <Links m={m} />
            {m.bio && (
              <DialogTrigger asChild>
                <button type="button" className="text-sm font-semibold text-maroon hover:underline">Full profile</button>
              </DialogTrigger>
            )}
          </div>
        </div>
      </article>
      <DialogContent className="max-w-2xl overflow-hidden p-0 sm:rounded-3xl">
        <div className="grid sm:grid-cols-5">
          <div className="relative aspect-square bg-muted sm:col-span-2 sm:aspect-auto">
            <Photo m={m} sizes="300px" />
          </div>
          <div className="p-6 sm:col-span-3 sm:p-8">
            <DialogHeader className="text-left">
              <DialogTitle className="text-2xl text-ink">{m.name}</DialogTitle>
              <DialogDescription className="font-medium text-maroon">
                {m.designation}
                {m.department ? ` · ${m.department}` : ""}
              </DialogDescription>
            </DialogHeader>
            {m.bio && <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-neutral-600">{m.bio}</p>}
            <div className="mt-6">
              <Links m={m} />
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
