import type { SupabaseClient } from "@supabase/supabase-js";
import { GatewayError, generateImage, streamResponse } from "@lovable.dev/ai-gateway";
import type { Database } from "@/integrations/supabase/types";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import {
  COVER_STYLES,
  ORNAMENTS,
  TEXTURES,
  fontsFor,
  normalizeTheme,
  type Language,
  type Theme,
} from "./notebook-types";

export const BUCKET = "notebook-images";

export async function assertAdmin(ctx: { supabase: SupabaseClient<Database>; userId: string }): Promise<void> {
  const { data, error } = await ctx.supabase.rpc("has_role", { _user_id: ctx.userId, _role: "admin" });
  if (error || data !== true) throw new Error("Forbidden: this studio is private");
}

export function aiErrorMessage(err: unknown): string {
  if (err instanceof GatewayError) {
    console.error("AI gateway error", err.code, err.httpStatus, err.message);
    if (err.httpStatus === 402) return "The AI credits for this workspace have run out. Add credits, then try again.";
    if (err.httpStatus === 429) return "The AI is busy right now. Please wait a moment and try again.";
    if (err.remote?.code === "content_filter") return "The AI declined this request. Try describing the image differently.";
    return "The AI could not finish this request. Please try again.";
  }
  console.error(err);
  return "Something went wrong. Please try again.";
}

export async function signUrls(paths: (string | null)[]): Promise<Record<string, string>> {
  const unique = [...new Set(paths.filter((p): p is string => typeof p === "string" && p.length > 0))];
  if (unique.length === 0) return {};
  const { data, error } = await supabaseAdmin.storage.from(BUCKET).createSignedUrls(unique, 60 * 60 * 24);
  if (error) {
    console.error("Could not sign image links", error.message);
    return {};
  }
  const out: Record<string, string> = {};
  for (const item of data) if (item.path && item.signedUrl) out[item.path] = item.signedUrl;
  return out;
}

export async function storeImage(notebookId: string, bytes: Uint8Array, mime: string): Promise<{ path: string; url: string }> {
  const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
  const path = `${notebookId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, bytes, { contentType: mime, cacheControl: "31536000" });
  if (error) throw new Error(`Could not save the image: ${error.message}`);
  const urls = await signUrls([path]);
  return { path, url: urls[path] ?? "" };
}

export async function removeImages(paths: (string | null)[]): Promise<void> {
  const list = paths.filter((p): p is string => typeof p === "string" && p.length > 0);
  if (list.length === 0) return;
  const { error } = await supabaseAdmin.storage.from(BUCKET).remove(list);
  if (error) console.error("Could not remove old images", error.message);
}

function decodeBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

export function decodeDataUrl(dataUrl: string): { bytes: Uint8Array; mime: string } {
  const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  const mime = m?.[1];
  const b64 = m?.[2];
  if (!mime || !b64) throw new Error("Please choose a PNG, JPG or WebP image.");
  return { bytes: decodeBase64(b64), mime };
}

export async function paintIllustration(notebookId: string, prompt: string): Promise<{ path: string; url: string }> {
  const result = await generateImage({
    model: "openai/gpt-image-2.5-sunburst",
    prompt: `${prompt}\n\nVertical full-page book illustration, edge to edge. Absolutely no text, letters, words, numbers, captions, signatures, frames or watermarks anywhere in the image.`,
    size: "1024x1536",
    quality: "medium",
    output_format: "jpeg",
    output_compression: 88,
  });
  const b64 = result.data?.[0]?.b64_json;
  if (!b64) throw new Error("The AI returned no image.");
  return storeImage(notebookId, decodeBase64(b64), "image/jpeg");
}

export type DesignSuggestion = {
  atmosphere: string;
  theme: Theme;
  coverPrompt: string;
  pagePrompts: string[];
};

const LANG_NAME: Record<Language, string> = { ar: "Arabic", fr: "French", en: "English" };

export async function suggestDesign(input: {
  language: Language;
  title: string;
  chosenAtmosphere: string;
  poemPages: string[];
  currentTheme: Theme;
}): Promise<DesignSuggestion> {
  const hex = { type: "string", pattern: "^#[0-9a-fA-F]{6}$" };
  const bodyFonts = fontsFor(input.language, "body").map(([k]) => k);
  const titleFonts = fontsFor(input.language, "title").map(([k]) => k);
  const schema = {
    type: "object",
    additionalProperties: false,
    required: [
      "atmosphere", "artStyle", "coverColor", "coverColor2", "coverTextColor", "coverAccent", "pageColor",
      "textColor", "accentColor", "bodyFont", "titleFont", "texture", "coverStyle", "ornament", "coverScene", "pageScenes",
    ],
    properties: {
      atmosphere: { type: "string" },
      artStyle: { type: "string" },
      coverColor: hex,
      coverColor2: hex,
      coverTextColor: hex,
      coverAccent: hex,
      pageColor: hex,
      textColor: hex,
      accentColor: hex,
      bodyFont: { type: "string", enum: bodyFonts },
      titleFont: { type: "string", enum: titleFonts },
      texture: { type: "string", enum: [...TEXTURES] },
      coverStyle: { type: "string", enum: [...COVER_STYLES] },
      ornament: { type: "string", enum: [...ORNAMENTS] },
      coverScene: { type: "string" },
      pageScenes: { type: "array", items: { type: "string" } },
    },
  };
  const instructions = [
    "You are the art director of a small, dreamy, vintage poetry library. You design one illustrated notebook for one poem.",
    "You NEVER rewrite, translate, correct, quote back or comment on the poem. You only design around it.",
    "Return a design in JSON:",
    "- atmosphere: 3 to 6 English words naming the poem's emotional atmosphere." +
      (input.chosenAtmosphere ? ` The author chose this atmosphere, keep it exactly: "${input.chosenAtmosphere}".` : ""),
    "- artStyle: one English sentence describing a single consistent illustration style, medium and colour palette for every picture of this notebook (for example soft watercolor, vintage gouache, oil pastel, engraving), matching the poem's emotions.",
    "- Colours as #RRGGBB. coverColor and coverColor2 form the cover gradient; coverTextColor must be clearly readable on both. pageColor is a light paper tone and textColor must be strongly readable on it. accentColor decorates the pages; coverAccent is the metallic or contrasting cover detail. Let the palette follow the poem's emotions: it does not have to be pink.",
    "- bodyFont, titleFont, texture, coverStyle and ornament: choose what suits the poem.",
    "- coverScene: one or two English sentences describing the cover picture.",
    `- pageScenes: exactly ${input.poemPages.length} items, in order. Item N describes, in one or two English sentences, a picture expressing the meaning, imagery and emotion of page N specifically. Describe scenes, objects, light and mood only; never ask for written text in the picture.`,
  ].join("\n");
  const user = [
    `Poem language: ${LANG_NAME[input.language]}`,
    `Title: ${input.title}`,
    ...input.poemPages.map((p, i) => `--- Page ${i + 1} ---\n${p}`),
  ].join("\n\n");

  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    input: [
      { role: "system", content: instructions },
      { role: "user", content: user },
    ],
    text: { format: { type: "json_schema", name: "notebook_design", schema, strict: true } },
  });
  let text = "";
  let completed = false;
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") text += event.delta;
    else if (event.type === "response.completed") completed = true;
  }
  if (!completed) throw new Error("The AI did not finish the design.");
  const parsed: unknown = JSON.parse(text);
  const rec: Record<string, unknown> = typeof parsed === "object" && parsed !== null ? { ...parsed } : {};
  const str = (k: string) => (typeof rec[k] === "string" ? rec[k] : "");
  const artStyle = str("artStyle");
  const scenes = Array.isArray(rec["pageScenes"]) ? rec["pageScenes"].filter((s): s is string => typeof s === "string") : [];
  const theme = normalizeTheme({ ...input.currentTheme, ...rec }, input.language);
  return {
    atmosphere: input.chosenAtmosphere || str("atmosphere"),
    theme,
    coverPrompt: `${str("coverScene")} Style: ${artStyle}`,
    pagePrompts: input.poemPages.map((_, i) => `${scenes[i] ?? scenes[scenes.length - 1] ?? str("coverScene")} Style: ${artStyle}`),
  };
}
