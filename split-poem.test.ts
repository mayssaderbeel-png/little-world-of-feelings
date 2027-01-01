import { describe, expect, it } from "vitest";
import { splitPoem } from "@/lib/split-poem";

const nonEmptyLines = (t: string) => t.split("\n").filter((l) => l.trim() !== "");

describe("splitPoem", () => {
  it("keeps every line exactly as written, in order", () => {
    const poem = Array.from({ length: 9 }, (_, s) =>
      Array.from({ length: 3 + (s % 4) }, (_, l) => `  Lïne ${s}-${l},  with  odd   spacing… ✿`).join("\n"),
    ).join("\n\n\n");
    const pages = splitPoem(poem);
    expect(pages.length).toBeGreaterThan(2);
    expect(pages.flatMap(nonEmptyLines)).toEqual(nonEmptyLines(poem));
  });

  it("keeps Arabic verses untouched", () => {
    const poem = "يا ليلُ طُلْ أو لا تَطُلْ\nلا بدَّ لي أن أسهرَكْ\n\nلو باتَ عندي قمري\nما بتُّ أرعى قمرَكْ";
    expect(splitPoem(poem).join("\n\n")).toBe(poem);
  });

  it("never splits a stanza that fits on a page", () => {
    const stanza = (n: number) => Array.from({ length: 6 }, (_, i) => `s${n} l${i}`).join("\n");
    const pages = splitPoem([stanza(1), stanza(2), stanza(3), stanza(4), stanza(5)].join("\n\n"));
    for (const p of pages) for (const block of p.split("\n\n")) expect(block.split("\n")).toHaveLength(6);
  });

  it("uses as many pages as the poem needs", () => {
    const poem = Array.from({ length: 120 }, (_, i) => `line ${i}`).join("\n");
    const pages = splitPoem(poem);
    expect(pages.length).toBeGreaterThanOrEqual(9);
    for (const p of pages) expect(p.split("\n").length).toBeLessThanOrEqual(14);
  });
});
