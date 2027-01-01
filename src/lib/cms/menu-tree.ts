// Moving items around the CMS menu tree. Kept apart from the editor so the rules are in one place.

export const MAX_DEPTH = 4;

export type TreeNode<T> = { _key: string; display: "dropdown" | "mega"; children: T[] };
/** Where a dragged item lands: next to an item, or inside it (as its first or last sub-item). */
export type DropPos = "before" | "after" | "first" | "last";

export const depthOf = <T extends TreeNode<T>>(n: T): number => 1 + Math.max(0, ...n.children.map(depthOf));

/** The items from the top level down to `key`, inclusive ([] when it isn't there). */
export function pathTo<T extends TreeNode<T>>(tree: T[], key: string): T[] {
  for (const n of tree) {
    if (n._key === key) return [n];
    const below = pathTo(n.children, key);
    if (below.length) return [n, ...below];
  }
  return [];
}

/** Why an item can't be dropped there, or null when it can. */
export function dropProblem<T extends TreeNode<T>>(tree: T[], key: string, target: string, pos: DropPos): string | null {
  const node = pathTo(tree, key).at(-1);
  const at = pathTo(tree, target);
  if (!node || !at.length) return "That item is no longer in the menu.";
  if (at.some((n) => n._key === key)) return "An item can’t be moved into itself.";
  const level = at.length + (pos === "first" || pos === "last" ? 1 : 0);
  return level + depthOf(node) - 1 > MAX_DEPTH ? `Too deep: menus can have at most ${MAX_DEPTH} levels.` : null;
}

const without = <T extends TreeNode<T>>(tree: T[], key: string): T[] => tree.filter((n) => n._key !== key).map((n) => ({ ...n, children: without(n.children, key) }));

/** Moves an item, with everything under it. Returns the same tree when the move isn't allowed. */
export function moveNode<T extends TreeNode<T>>(tree: T[], key: string, target: string, pos: DropPos): T[] {
  if (dropProblem(tree, key, target, pos)) return tree;
  const found = pathTo(tree, key).at(-1)!;
  const nested = pos === "first" || pos === "last" || pathTo(tree, target).length > 1;
  // Only top-level items can be a wide menu.
  const node: T = nested ? { ...found, display: "dropdown" } : found;
  const insert = (list: T[]): T[] =>
    list.flatMap((n) => {
      if (n._key !== target) return [{ ...n, children: insert(n.children) }];
      if (pos === "before") return [node, n];
      if (pos === "after") return [n, node];
      return [{ ...n, children: pos === "first" ? [node, ...n.children] : [...n.children, node] }];
    });
  return insert(without(tree, key));
}
