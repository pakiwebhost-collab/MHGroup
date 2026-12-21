import { Atom, Building2, Cpu, Factory, Pill, Radio, Shirt, ShoppingBag, UtensilsCrossed, Wrench, type LucideIcon } from "lucide-react";

const ICONS: [RegExp, LucideIcon][] = [
  [/power/i, Atom],
  [/cement/i, Factory],
  [/steel/i, Wrench],
  [/textile|garment/i, Shirt],
  [/pharma/i, Pill],
  [/food/i, UtensilsCrossed],
  [/manufactur/i, Building2],
  [/technolog/i, Cpu],
  [/retail/i, ShoppingBag],
  [/communication/i, Radio],
];

export function IndustryGrid({ items, dark = false }: { items: string[]; dark?: boolean }) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((name) => {
        const Icon = ICONS.find(([re]) => re.test(name))?.[1] ?? Factory;
        return (
          <li
            key={name}
            className={
              dark
                ? "group flex flex-col items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-5 text-center text-sm font-medium text-white transition hover:border-maroon/60 hover:bg-white/10"
                : "group flex flex-col items-center gap-3 rounded-2xl border border-border bg-white p-5 text-center text-sm font-medium text-ink shadow-sm transition hover:border-maroon/40 hover:shadow-lg"
            }
          >
            <span className={dark ? "grid size-12 place-items-center rounded-full bg-maroon/30 text-white/80 transition group-hover:bg-maroon group-hover:text-white" : "grid size-12 place-items-center rounded-full bg-maroon/10 text-maroon transition group-hover:bg-maroon group-hover:text-white"}>
              <Icon className="size-6" aria-hidden />
            </span>
            {name}
          </li>
        );
      })}
    </ul>
  );
}
