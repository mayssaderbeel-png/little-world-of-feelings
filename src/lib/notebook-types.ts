export type Language = "ar" | "fr" | "en";
export const LANGUAGES: { value: Language; label: string }[] = [
  { value: "en", label: "English" },
  { value: "fr", label: "Français" },
  { value: "ar", label: "العربية" },
];

export type FontDef = { label: string; family: string; langs: Language[]; use: "body" | "title" | "both" };
export const FONTS: Record<string, FontDef> = {
  cormorant: { label: "Cormorant Garamond", family: "'Cormorant Garamond', serif", langs: ["en", "fr"], use: "both" },
  ebgaramond: { label: "EB Garamond", family: "'EB Garamond', serif", langs: ["en", "fr"], use: "both" },
  playfair: { label: "Playfair Display", family: "'Playfair Display', serif", langs: ["en", "fr"], use: "both" },
  lora: { label: "Lora", family: "'Lora', serif", langs: ["en", "fr"], use: "body" },
  typewriter: { label: "Special Elite (typewriter)", family: "'Special Elite', monospace", langs: ["en", "fr"], use: "body" },
  dancing: { label: "Dancing Script", family: "'Dancing Script', cursive", langs: ["en", "fr"], use: "both" },
  pinyon: { label: "Pinyon Script", family: "'Pinyon Script', cursive", langs: ["en", "fr"], use: "title" },
  parisienne: { label: "Parisienne", family: "'Parisienne', cursive", langs: ["en", "fr"], use: "title" },
  cinzel: { label: "Cinzel", family: "'Cinzel', serif", langs: ["en", "fr"], use: "title" },
  amiri: { label: "Amiri", family: "'Amiri', serif", langs: ["ar"], use: "both" },
  scheherazade: { label: "Scheherazade New", family: "'Scheherazade New', serif", langs: ["ar"], use: "both" },
  naskh: { label: "Noto Naskh Arabic", family: "'Noto Naskh Arabic', serif", langs: ["ar"], use: "body" },
  markazi: { label: "Markazi Text", family: "'Markazi Text', serif", langs: ["ar"], use: "body" },
  arefruqaa: { label: "Aref Ruqaa", family: "'Aref Ruqaa', serif", langs: ["ar"], use: "both" },
  reemkufi: { label: "Reem Kufi", family: "'Reem Kufi', sans-serif", langs: ["ar"], use: "title" },
  rakkas: { label: "Rakkas", family: "'Rakkas', serif", langs: ["ar"], use: "title" },
};

export function fontsFor(lang: Language, use: "body" | "title"): [string, FontDef][] {
  return Object.entries(FONTS).filter(([, f]) => f.langs.includes(lang) && (f.use === use || f.use === "both"));
}
export function fontFamily(key: string, lang: Language): string {
  const f = FONTS[key];
  if (f && f.langs.includes(lang)) return f.family;
  return lang === "ar" ? "'Amiri', serif" : "'Cormorant Garamond', serif";
}

export const TEXTURES = ["plain", "lined", "vintage", "floral"] as const;
export const COVER_STYLES = ["frame", "full", "ribbon"] as const;
export const ORNAMENTS = ["bow", "flower", "pearl", "heart", "moon", "star"] as const;
export const ALIGNS = ["center", "start"] as const;
export type Texture = (typeof TEXTURES)[number];
export type CoverStyle = (typeof COVER_STYLES)[number];
export type Ornament = (typeof ORNAMENTS)[number];
export type Align = (typeof ALIGNS)[number];

export type Theme = {
  coverColor: string;
  coverColor2: string;
  coverTextColor: string;
  coverAccent: string;
  pageColor: string;
  textColor: string;
  accentColor: string;
  bodyFont: string;
  titleFont: string;
  /** poem font size, as a percentage of the page width */
  fontSize: number;
  lineHeight: number;
  /** page margin, as a percentage of the page width */
  margin: number;
  align: Align;
  texture: Texture;
  coverStyle: CoverStyle;
  ornament: Ornament;
};

export type PageStyle = {
  pageColor?: string;
  textColor?: string;
  fontSize?: number;
  lineHeight?: number;
  margin?: number;
  align?: Align;
  bodyFont?: string;
};

export type PageKind = "poem" | "illustration";
export type NotebookPage = {
  id: string;
  kind: PageKind;
  body: string;
  imagePath: string | null;
  imagePrompt: string;
  style: PageStyle;
};

export type Notebook = {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  language: Language;
  status: "draft" | "published";
  atmosphere: string;
  finalText: string;
  theme: Theme;
  coverImagePath: string | null;
  coverPrompt: string;
  updatedAt: string;
  publishedAt: string | null;
};
export type NotebookWithPages = Notebook & { pages: NotebookPage[] };
export type Note = { id: string; title: string; body: string; isPublished: boolean; createdAt: string };

export function defaultTheme(lang: Language): Theme {
  return {
    coverColor: "#f4c6d2",
    coverColor2: "#e79fb4",
    coverTextColor: "#6b2f43",
    coverAccent: "#c9a26a",
    pageColor: "#fff8f3",
    textColor: "#4a2a35",
    accentColor: "#d98ba3",
    bodyFont: lang === "ar" ? "amiri" : "cormorant",
    titleFont: lang === "ar" ? "arefruqaa" : "pinyon",
    fontSize: lang === "ar" ? 4 : 3.6,
    lineHeight: lang === "ar" ? 1.9 : 1.6,
    margin: 11,
    align: "center",
    texture: "vintage",
    coverStyle: "frame",
    ornament: "bow",
  };
}

const HEX = /^#[0-9a-fA-F]{6}$/;
function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}
function pickColor(v: unknown, fallback: string): string {
  return typeof v === "string" && HEX.test(v) ? v : fallback;
}
function pickNum(v: unknown, fallback: number, min: number, max: number): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback;
}
function pickOne<T extends string>(v: unknown, list: readonly T[], fallback: T): T {
  return list.find((x) => x === v) ?? fallback;
}
function pickFont(v: unknown, lang: Language, use: "body" | "title", fallback: string): string {
  return typeof v === "string" && fontsFor(lang, use).some(([k]) => k === v) ? v : fallback;
}

export function normalizeTheme(raw: unknown, lang: Language): Theme {
  const d = defaultTheme(lang);
  const r = isRecord(raw) ? raw : {};
  return {
    coverColor: pickColor(r["coverColor"], d.coverColor),
    coverColor2: pickColor(r["coverColor2"], d.coverColor2),
    coverTextColor: pickColor(r["coverTextColor"], d.coverTextColor),
    coverAccent: pickColor(r["coverAccent"], d.coverAccent),
    pageColor: pickColor(r["pageColor"], d.pageColor),
    textColor: pickColor(r["textColor"], d.textColor),
    accentColor: pickColor(r["accentColor"], d.accentColor),
    bodyFont: pickFont(r["bodyFont"], lang, "body", d.bodyFont),
    titleFont: pickFont(r["titleFont"], lang, "title", d.titleFont),
    fontSize: pickNum(r["fontSize"], d.fontSize, 2, 8),
    lineHeight: pickNum(r["lineHeight"], d.lineHeight, 1, 3),
    margin: pickNum(r["margin"], d.margin, 3, 25),
    align: pickOne(r["align"], ALIGNS, d.align),
    texture: pickOne(r["texture"], TEXTURES, d.texture),
    coverStyle: pickOne(r["coverStyle"], COVER_STYLES, d.coverStyle),
    ornament: pickOne(r["ornament"], ORNAMENTS, d.ornament),
  };
}

export function normalizePageStyle(raw: unknown): PageStyle {
  const r = isRecord(raw) ? raw : {};
  const out: PageStyle = {};
  const pc = r["pageColor"];
  if (typeof pc === "string" && HEX.test(pc)) out.pageColor = pc;
  const tc = r["textColor"];
  if (typeof tc === "string" && HEX.test(tc)) out.textColor = tc;
  if (typeof r["fontSize"] === "number") out.fontSize = pickNum(r["fontSize"], 3.6, 2, 8);
  if (typeof r["lineHeight"] === "number") out.lineHeight = pickNum(r["lineHeight"], 1.6, 1, 3);
  if (typeof r["margin"] === "number") out.margin = pickNum(r["margin"], 11, 3, 25);
  const al = ALIGNS.find((a) => a === r["align"]);
  if (al) out.align = al;
  const bf = r["bodyFont"];
  if (typeof bf === "string" && FONTS[bf]) out.bodyFont = bf;
  return out;
}

export function imageUrl(path: string | null): string | null {
  return path ? `/api/public/img/${path}` : null;
}

export const FINAL_DEFAULT: Record<Language, string> = { en: "The end", fr: "Fin", ar: "تمّت" };

export const ATMOSPHERES = [
  "Soft romantic rose garden",
  "Melancholy rainy evening",
  "Midnight & moonlight",
  "Golden nostalgia",
  "Sea & longing",
  "Spring joy & blossoms",
  "Autumn solitude",
  "Lavender dream",
];
