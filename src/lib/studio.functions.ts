import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { mapNote, mapNotebook, mapPage } from "./notebook-map";
import {
  ALIGNS,
  COVER_STYLES,
  FINAL_DEFAULT,
  ORNAMENTS,
  TEXTURES,
  defaultTheme,
  type Note,
  type Notebook,
  type NotebookWithPages,
  type Theme,
} from "./notebook-types";
import { splitPoemIntoPages } from "./split-poem";
import {
  aiErrorMessage,
  assertAdmin,
  decodeDataUrl,
  paintIllustration,
  removeImages,
  signUrls,
  storeImage,
  suggestDesign,
} from "./studio.server";

const language = z.enum(["ar", "fr", "en"]);
const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/);
const themeSchema = z.object({
  coverColor: hex,
  coverColor2: hex,
  coverTextColor: hex,
  coverAccent: hex,
  pageColor: hex,
  textColor: hex,
  accentColor: hex,
  bodyFont: z.string().max(40),
  titleFont: z.string().max(40),
  fontSize: z.number().min(2).max(8),
  lineHeight: z.number().min(1).max(3),
  margin: z.number().min(3).max(25),
  align: z.enum(ALIGNS),
  texture: z.enum(TEXTURES),
  coverStyle: z.enum(COVER_STYLES),
  ornament: z.enum(ORNAMENTS),
});
const pageStyleSchema = z.object({
  pageColor: hex.optional(),
  textColor: hex.optional(),
  fontSize: z.number().min(2).max(8).optional(),
  lineHeight: z.number().min(1).max(3).optional(),
  margin: z.number().min(3).max(25).optional(),
  align: z.enum(ALIGNS).optional(),
  bodyFont: z.string().max(40).optional(),
});
const pageSchema = z.object({
  id: z.string().uuid(),
  kind: z.enum(["poem", "illustration"]),
  body: z.string().max(20000),
  imagePath: z.string().max(200).nullable(),
  imagePrompt: z.string().max(4000),
  style: pageStyleSchema,
});

export type StudioResult<T> = ({ ok: true } & T) | { ok: false; error: string };

export const getStudioAccess = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ isAdmin: boolean }> => {
    const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    return { isAdmin: data === true };
  });

export const listStudioNotebooks = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ notebooks: Notebook[]; urls: Record<string, string> }> => {
    await assertAdmin(context);
    const { data, error } = await context.supabase.from("notebooks").select("*").order("updated_at", { ascending: false }).order("id");
    if (error) throw new Error("Could not load your notebooks");
    const notebooks = data.map(mapNotebook);
    return { notebooks, urls: await signUrls(notebooks.map((n) => n.coverImagePath)) };
  });

export const getStudioNotebook = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data, context }): Promise<{ notebook: NotebookWithPages; urls: Record<string, string> } | null> => {
    await assertAdmin(context);
    if (!z.string().uuid().safeParse(data.id).success) return null;
    const { data: nb, error } = await context.supabase.from("notebooks").select("*").eq("id", data.id).maybeSingle();
    if (error) throw new Error("Could not load this notebook");
    if (!nb) return null;
    const { data: rows, error: pErr } = await context.supabase
      .from("notebook_pages")
      .select("*")
      .eq("notebook_id", nb.id)
      .order("position")
      .order("id");
    if (pErr) throw new Error("Could not load the pages");
    const notebook = { ...mapNotebook(nb), pages: rows.map(mapPage) };
    const urls = await signUrls([notebook.coverImagePath, ...notebook.pages.map((p) => p.imagePath)]);
    return { notebook, urls };
  });

function slugify(title: string): string {
  const base = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return `${base || "notebook"}-${crypto.randomUUID().slice(0, 6)}`;
}

export const createNotebook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        title: z.string().trim().min(1).max(200),
        language,
        text: z.string().min(1).max(100000),
        pageCount: z.number().int().min(1).max(400),
        atmosphere: z.string().max(200),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<{ id: string }> => {
    await assertAdmin(context);
    const pages = splitPoemIntoPages(data.text, data.pageCount);
    if (pages.length === 0) throw new Error("The poem is empty");
    const { data: nb, error } = await context.supabase
      .from("notebooks")
      .insert({
        slug: slugify(data.title),
        title: data.title,
        language: data.language,
        atmosphere: data.atmosphere,
        original_text: data.text,
        final_text: FINAL_DEFAULT[data.language],
        theme: defaultTheme(data.language),
      })
      .select("id")
      .single();
    if (error) throw new Error(`Could not create the notebook: ${error.message}`);
    const rows = pages.flatMap((body, i) => [
      { notebook_id: nb.id, position: i * 2, kind: "poem", body },
      { notebook_id: nb.id, position: i * 2 + 1, kind: "illustration", body: "" },
    ]);
    const { error: pErr } = await context.supabase.from("notebook_pages").insert(rows);
    if (pErr) throw new Error(`Could not create the pages: ${pErr.message}`);
    return { id: nb.id };
  });

export const saveNotebook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid(),
        title: z.string().trim().min(1).max(200),
        subtitle: z.string().max(300),
        language,
        atmosphere: z.string().max(200),
        finalText: z.string().max(2000),
        coverPrompt: z.string().max(4000),
        coverImagePath: z.string().max(200).nullable(),
        theme: themeSchema,
        pages: z.array(pageSchema).max(400),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    await assertAdmin(context);
    const db = context.supabase;
    const { data: before, error: bErr } = await db.from("notebooks").select("cover_image_path").eq("id", data.id).maybeSingle();
    if (bErr || !before) throw new Error("This notebook no longer exists");
    const { data: oldPages, error: oErr } = await db.from("notebook_pages").select("id, image_path").eq("notebook_id", data.id);
    if (oErr) throw new Error("Could not read the pages");
    const ownsPath = (p: string | null) => p === null || p.startsWith(`${data.id}/`);
    if (!ownsPath(data.coverImagePath) || !data.pages.every((p) => ownsPath(p.imagePath))) throw new Error("Invalid image");

    const theme: Theme = data.theme;
    const { error } = await db
      .from("notebooks")
      .update({
        title: data.title,
        subtitle: data.subtitle,
        language: data.language,
        atmosphere: data.atmosphere,
        final_text: data.finalText,
        cover_prompt: data.coverPrompt,
        cover_image_path: data.coverImagePath,
        theme,
      })
      .eq("id", data.id);
    if (error) throw new Error(`Could not save: ${error.message}`);

    const keep = new Set(data.pages.map((p) => p.id));
    const removed = oldPages.filter((p) => !keep.has(p.id)).map((p) => p.id);
    if (removed.length > 0) {
      const { error: dErr } = await db.from("notebook_pages").delete().in("id", removed).eq("notebook_id", data.id);
      if (dErr) throw new Error(`Could not remove pages: ${dErr.message}`);
    }
    if (data.pages.length > 0) {
      const { error: uErr } = await db.from("notebook_pages").upsert(
        data.pages.map((p, i) => ({
          id: p.id,
          notebook_id: data.id,
          position: i,
          kind: p.kind,
          body: p.body,
          image_path: p.imagePath,
          image_prompt: p.imagePrompt,
          style: p.style,
        })),
      );
      if (uErr) throw new Error(`Could not save the pages: ${uErr.message}`);
    }
    const stillUsed = new Set<string | null>([data.coverImagePath, ...data.pages.map((p) => p.imagePath)]);
    await removeImages([before.cover_image_path, ...oldPages.map((p) => p.image_path)].filter((p) => !stillUsed.has(p)));
    return { ok: true };
  });

export const designNotebook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(
    async ({
      data,
      context,
    }): Promise<StudioResult<{ theme: Theme; atmosphere: string; coverPrompt: string; prompts: { pageId: string; prompt: string }[] }>> => {
      await assertAdmin(context);
      const db = context.supabase;
      const { data: nb } = await db.from("notebooks").select("*").eq("id", data.id).maybeSingle();
      if (!nb) return { ok: false, error: "This notebook no longer exists." };
      const { data: rows } = await db.from("notebook_pages").select("*").eq("notebook_id", nb.id).order("position").order("id");
      const notebook = mapNotebook(nb);
      const pages = (rows ?? []).map(mapPage);
      const poems = pages.filter((p) => p.kind === "poem");
      if (poems.length === 0) return { ok: false, error: "Add at least one poetry page first." };
      try {
        const design = await suggestDesign({
          language: notebook.language,
          title: notebook.title,
          chosenAtmosphere: notebook.atmosphere,
          poemPages: poems.map((p) => p.body),
          currentTheme: notebook.theme,
        });
        // Each illustration page takes the prompt of the poetry page just before it.
        const prompts: { pageId: string; prompt: string }[] = [];
        let poemIndex = -1;
        for (const p of pages) {
          if (p.kind === "poem") poemIndex++;
          else {
            const prompt = design.pagePrompts[Math.max(0, poemIndex)];
            if (prompt) prompts.push({ pageId: p.id, prompt });
          }
        }
        const { error } = await db
          .from("notebooks")
          .update({ theme: design.theme, atmosphere: design.atmosphere, cover_prompt: design.coverPrompt })
          .eq("id", nb.id);
        if (error) return { ok: false, error: "Could not save the design." };
        for (const p of prompts) {
          await db.from("notebook_pages").update({ image_prompt: p.prompt }).eq("id", p.pageId).eq("notebook_id", nb.id);
        }
        return { ok: true, theme: design.theme, atmosphere: design.atmosphere, coverPrompt: design.coverPrompt, prompts };
      } catch (err) {
        return { ok: false, error: aiErrorMessage(err) };
      }
    },
  );

const imageTarget = z.object({
  notebookId: z.string().uuid(),
  pageId: z.string().uuid().nullable(),
});

async function attachImage(
  db: Parameters<typeof assertAdmin>[0]["supabase"],
  target: { notebookId: string; pageId: string | null },
  path: string,
  prompt: string | null,
): Promise<void> {
  if (target.pageId) {
    const { data: old } = await db.from("notebook_pages").select("image_path").eq("id", target.pageId).eq("notebook_id", target.notebookId).maybeSingle();
    const { error } = await db
      .from("notebook_pages")
      .update(prompt === null ? { image_path: path } : { image_path: path, image_prompt: prompt })
      .eq("id", target.pageId)
      .eq("notebook_id", target.notebookId);
    if (error) throw new Error("Could not attach the image to the page");
    await removeImages([old?.image_path ?? null]);
  } else {
    const { data: old } = await db.from("notebooks").select("cover_image_path").eq("id", target.notebookId).maybeSingle();
    const { error } = await db
      .from("notebooks")
      .update(prompt === null ? { cover_image_path: path } : { cover_image_path: path, cover_prompt: prompt })
      .eq("id", target.notebookId);
    if (error) throw new Error("Could not attach the cover image");
    await removeImages([old?.cover_image_path ?? null]);
  }
}

/** Paints one AI illustration for a page (or the cover when pageId is null). */
export const generateIllustration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => imageTarget.extend({ prompt: z.string().trim().min(3).max(4000) }).parse(d))
  .handler(async ({ data, context }): Promise<StudioResult<{ path: string; url: string }>> => {
    await assertAdmin(context);
    const { data: nb } = await context.supabase.from("notebooks").select("id").eq("id", data.notebookId).maybeSingle();
    if (!nb) return { ok: false, error: "This notebook no longer exists." };
    try {
      const img = await paintIllustration(data.notebookId, data.prompt);
      await attachImage(context.supabase, data, img.path, data.prompt);
      return { ok: true, ...img };
    } catch (err) {
      return { ok: false, error: aiErrorMessage(err) };
    }
  });

export const uploadIllustration = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => imageTarget.extend({ dataUrl: z.string().max(9_000_000) }).parse(d))
  .handler(async ({ data, context }): Promise<StudioResult<{ path: string; url: string }>> => {
    await assertAdmin(context);
    const { data: nb } = await context.supabase.from("notebooks").select("id").eq("id", data.notebookId).maybeSingle();
    if (!nb) return { ok: false, error: "This notebook no longer exists." };
    try {
      const { bytes, mime } = decodeDataUrl(data.dataUrl);
      const img = await storeImage(data.notebookId, bytes, mime);
      await attachImage(context.supabase, data, img.path, null);
      return { ok: true, ...img };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : "Could not upload the image." };
    }
  });

export const setNotebookPublished = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid(), published: z.boolean() }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    await assertAdmin(context);
    const { error } = await context.supabase
      .from("notebooks")
      .update(data.published ? { status: "published", published_at: new Date().toISOString() } : { status: "draft" })
      .eq("id", data.id);
    if (error) throw new Error(`Could not change the publishing status: ${error.message}`);
    return { ok: true };
  });

export const deleteNotebook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    await assertAdmin(context);
    const db = context.supabase;
    const { data: nb } = await db.from("notebooks").select("cover_image_path").eq("id", data.id).maybeSingle();
    const { data: pages } = await db.from("notebook_pages").select("image_path").eq("notebook_id", data.id);
    const { error } = await db.from("notebooks").delete().eq("id", data.id);
    if (error) throw new Error(`Could not delete the notebook: ${error.message}`);
    await removeImages([nb?.cover_image_path ?? null, ...(pages ?? []).map((p) => p.image_path)]);
    return { ok: true };
  });

export const listStudioNotes = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Note[]> => {
    await assertAdmin(context);
    const { data, error } = await context.supabase.from("notes").select("*").order("created_at", { ascending: false }).order("id");
    if (error) throw new Error("Could not load your notes");
    return data.map(mapNote);
  });

export const saveNote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z
      .object({
        id: z.string().uuid().nullable(),
        title: z.string().max(200),
        body: z.string().trim().min(1).max(10000),
        isPublished: z.boolean(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    await assertAdmin(context);
    const row = { title: data.title, body: data.body, is_published: data.isPublished };
    const { error } = data.id
      ? await context.supabase.from("notes").update(row).eq("id", data.id)
      : await context.supabase.from("notes").insert(row);
    if (error) throw new Error(`Could not save the note: ${error.message}`);
    return { ok: true };
  });

export const deleteNote = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data, context }): Promise<{ ok: true }> => {
    await assertAdmin(context);
    const { error } = await context.supabase.from("notes").delete().eq("id", data.id);
    if (error) throw new Error(`Could not delete the note: ${error.message}`);
    return { ok: true };
  });
