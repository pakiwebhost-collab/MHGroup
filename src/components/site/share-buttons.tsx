"use client";

import { Check, Link2 } from "lucide-react";
import { useState } from "react";
import { FacebookIcon, LinkedinIcon, WhatsappIcon } from "./social-icons";

export function ShareButtons({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const links = [
    { label: "Share on Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}`, Icon: FacebookIcon },
    { label: "Share on LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`, Icon: LinkedinIcon },
    { label: "Share on WhatsApp", href: `https://api.whatsapp.com/send?text=${t}%20${u}`, Icon: WhatsappIcon },
  ];
  return (
    <div className="flex items-center gap-2">
      <span className="mr-1 text-sm font-medium text-neutral-600">Share:</span>
      {links.map(({ label, href, Icon }) => (
        <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} className="grid size-9 place-items-center rounded-full border border-border text-neutral-600 transition hover:border-maroon hover:bg-maroon hover:text-white">
          <Icon className="size-4" />
        </a>
      ))}
      <button
        type="button"
        aria-label="Copy link"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {}
        }}
        className="grid size-9 place-items-center rounded-full border border-border text-neutral-600 transition hover:border-maroon hover:bg-maroon hover:text-white"
      >
        {copied ? <Check className="size-4" /> : <Link2 className="size-4" />}
      </button>
    </div>
  );
}
