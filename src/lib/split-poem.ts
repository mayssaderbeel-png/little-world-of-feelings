// Splits a poem into pages WITHOUT changing a single character of any line.
// Only decides where page breaks fall: between stanzas when possible, inside a
// long stanza only when it cannot fit on one page.

export const DEFAULT_MAX_LINES = 14;

function stanzasOf(text: string): string[][] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const stanzas: string[][] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (line.trim() === "") {
      if (current.length > 0) stanzas.push(current);
      current = [];
    } else {
      current.push(line);
    }
  }
  if (current.length > 0) stanzas.push(current);
  return stanzas;
}

function chunkStanza(stanza: string[], max: number): string[][] {
  if (stanza.length <= max) return [stanza];
  const parts = Math.ceil(stanza.length / max);
  const base = Math.floor(stanza.length / parts);
  let extra = stanza.length % parts;
  const out: string[][] = [];
  let i = 0;
  for (let p = 0; p < parts; p++) {
    const size = base + (extra > 0 ? 1 : 0);
    if (extra > 0) extra--;
    out.push(stanza.slice(i, i + size));
    i += size;
  }
  return out;
}

function pack(stanzas: string[][], max: number): string[][][] {
  const pages: string[][][] = [];
  let page: string[][] = [];
  let used = 0;
  for (const stanza of stanzas) {
    for (const chunk of chunkStanza(stanza, max)) {
      const cost = chunk.length + (page.length > 0 ? 1 : 0);
      if (page.length > 0 && used + cost > max) {
        pages.push(page);
        page = [];
        used = 0;
      }
      used += chunk.length + (page.length > 0 ? 1 : 0);
      page.push(chunk);
    }
  }
  if (page.length > 0) pages.push(page);
  return pages;
}

function pageSize(page: string[][]): number {
  return page.reduce((n, s) => n + s.length, 0) + Math.max(0, page.length - 1);
}

export function splitPoem(text: string, maxLines: number = DEFAULT_MAX_LINES): string[] {
  const stanzas = stanzasOf(text);
  if (stanzas.length === 0) return [];
  let best = pack(stanzas, maxLines);
  let bestMin = Math.min(...best.map(pageSize));
  // Try slightly smaller limits: same number of pages, but better balanced.
  for (let m = maxLines - 1; m >= Math.max(4, maxLines - 6); m--) {
    const candidate = pack(stanzas, m);
    if (candidate.length !== best.length) break;
    const min = Math.min(...candidate.map(pageSize));
    if (min > bestMin) {
      best = candidate;
      bestMin = min;
    }
  }
  return best.map((page) => page.map((s) => s.join("\n")).join("\n\n"));
}


/**
 * Splits a poem into the exact number of requested pages, preserving the
 * original line order and stanza breaks. Page boundaries are vertical:
 * each page receives a consecutive block of lines.
 */
export function splitPoemIntoPages(text: string, requestedPages: number): string[] {
  const lines = text.replace(/\r\n?/g, "\n").split("\n");
  const totalLines = lines.filter((line) => line.trim().length > 0).length;
  if (totalLines === 0) return [];

  const count = Math.min(totalLines, Math.max(1, Math.floor(requestedPages) || 1));
  const pages: string[] = [];
  let current: string[] = [];
  let currentLines = 0;
  let remainingLines = totalLines;
  let remainingPages = count;
  let target = Math.ceil(remainingLines / remainingPages);

  for (const line of lines) {
    current.push(line);
    if (line.trim().length > 0) {
      currentLines++;
      remainingLines--;
    }
    if (currentLines >= target && remainingPages > 1) {
      pages.push(current.join("\n"));
      current = [];
      currentLines = 0;
      remainingPages--;
      target = Math.ceil(remainingLines / remainingPages);
    }
  }

  if (current.length > 0) pages.push(current.join("\n"));
  return pages;
}
