// Arranges a wide menu so every link is visible at once: each business keeps its own area, its
// sub-sections stay together, and everything is balanced into at most MAX_COLUMNS columns.
// Works from whatever is in CMS → Menus; nothing about the menu's content is assumed.

export type MegaItem = { id: number; label: string; children?: MegaItem[] };
/** A sub-section with its links, or a run of plain links (no title). */
export type MegaBlock<T> = { title?: T; links: T[] };
export type MegaBusiness<T> = { item: T; columns: MegaBlock<T>[][] };
/** One or more businesses sharing the same columns (small ones are stacked). */
export type MegaArea<T> = { span: number; businesses: MegaBusiness<T>[] };

const MAX_COLUMNS = 6;
const HEADER_ROWS = 2.5;
// Roughly how many characters fit on one line of a column.
const LINE = 25;
const rowsOf = (label: string) => (label.length > LINE ? 1.7 : 1);
const blockRows = <T extends MegaItem>(b: MegaBlock<T>) => (b.title ? rowsOf(b.title.label) + 0.2 : 0) + b.links.reduce((n, l) => n + rowsOf(l.label), 0) + 0.6;

/** Links below a sub-section, at any depth, in menu order. */
const descendants = <T extends MegaItem>(items: T[]): T[] => items.flatMap((i) => [i, ...descendants((i.children ?? []) as T[])]);

function blocksOf<T extends MegaItem>(business: T): MegaBlock<T>[] {
  const out: MegaBlock<T>[] = [];
  for (const c of (business.children ?? []) as T[]) {
    if (c.children?.length) out.push({ title: c, links: descendants(c.children as T[]) });
    else if (out.length && !out[out.length - 1].title) out[out.length - 1].links.push(c);
    else out.push({ links: [c] });
  }
  return out;
}

/** Fills columns of at most `height` rows in order. Only runs of plain links may be split. */
function pack<T extends MegaItem>(blocks: MegaBlock<T>[], height: number): MegaBlock<T>[][] {
  const cols: MegaBlock<T>[][] = [[]];
  let used = 0;
  const place = (b: MegaBlock<T>) => {
    const rows = blockRows(b);
    if (used > 0 && used + rows > height) {
      cols.push([]);
      used = 0;
    }
    cols[cols.length - 1].push(b);
    used += rows;
  };
  for (const b of blocks) {
    if (b.title || blockRows(b) <= height) {
      place(b);
      continue;
    }
    let part: T[] = [];
    for (const l of b.links) {
      if (part.length && blockRows({ links: [...part, l] }) > height) {
        place({ links: part });
        part = [];
      }
      part.push(l);
    }
    place({ links: part });
  }
  return cols;
}

function arrange<T extends MegaItem>(items: T[], height: number): MegaArea<T>[] {
  const areas: (MegaArea<T> & { used: number })[] = [];
  for (const item of items) {
    const columns = pack(blocksOf(item), height);
    const rows = HEADER_ROWS + Math.max(...columns.map((c) => c.reduce((n, b) => n + blockRows(b), 0)));
    const last = areas[areas.length - 1];
    if (last && last.span === 1 && columns.length === 1 && last.used + rows <= height + HEADER_ROWS) {
      last.businesses.push({ item, columns });
      last.used += rows;
    } else areas.push({ span: columns.length, businesses: [{ item, columns }], used: rows });
  }
  return areas.map(({ span, businesses }) => ({ span, businesses }));
}

/** The shortest arrangement that fits in MAX_COLUMNS. */
export function megaLayout<T extends MegaItem>(items: T[]): { columns: number; areas: MegaArea<T>[] } {
  const total = (a: MegaArea<T>[]) => a.reduce((n, x) => n + x.span, 0);
  for (let height = 8; height <= 200; height++) {
    const areas = arrange(items, height);
    if (total(areas) <= MAX_COLUMNS) return { columns: total(areas), areas };
  }
  const areas = arrange(items, 200); // more than six large businesses: one column each, side by side
  return { columns: total(areas), areas };
}
