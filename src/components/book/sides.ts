import type { NotebookPage, NotebookWithPages } from "@/lib/notebook-types";

export type Side =
  | { type: "cover" }
  | { type: "endpaper" }
  | { type: "title" }
  | { type: "page"; page: NotebookPage; number: number }
  | { type: "final" }
  | { type: "blank" }
  | { type: "back" };

/**
 * The order of everything a reader turns through. With the cover as side 0, each poetry page falls
 * on one side of a spread and its illustration right after it, on the facing side.
 */
export function buildSides(nb: NotebookWithPages): Side[] {
  const sides: Side[] = [{ type: "cover" }, { type: "endpaper" }, { type: "title" }];
  nb.pages.forEach((page, i) => sides.push({ type: "page", page, number: i + 1 }));
  sides.push({ type: "final" });
  if (sides.length % 2 === 0) sides.push({ type: "blank" });
  sides.push({ type: "back" });
  return sides;
}

export function sideIndexOfPage(sides: Side[], pageId: string): number {
  return sides.findIndex((s) => s.type === "page" && s.page.id === pageId);
}
