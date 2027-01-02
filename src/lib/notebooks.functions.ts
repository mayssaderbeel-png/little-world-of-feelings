import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { mapNote, mapNotebook, mapPage } from "./notebook-map";
import type { Note, Notebook, NotebookWithPages } from "./notebook-types";

export const listPublishedNotebooks = createServerFn({ method: "GET" }).handler(async (): Promise<Notebook[]> => {
  const { supabasePublic } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabasePublic
    .from("notebooks")
    .select("*")
    .eq("status", "published")
    .order("published_at", { ascending: false })
    .order("id");
  if (error) {
    console.error("[Library] Supabase query failed:", error.message, error.code, error.details);
    throw new Error("Could not load the library");
  }
  return data.map(mapNotebook);
});

export const getPublishedNotebook = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ slug: z.string() }).parse(d))
  .handler(async ({ data }): Promise<NotebookWithPages | null> => {
    if (!/^[a-z0-9-]{1,120}$/.test(data.slug)) return null;
    const { supabasePublic } = await import("@/integrations/supabase/client.server");
    const { data: nb, error } = await supabasePublic
      .from("notebooks")
      .select("*")
      .eq("slug", data.slug)
      .eq("status", "published")
      .maybeSingle();
    if (error) throw new Error("Could not load the notebook");
    if (!nb) return null;
    const { data: pages, error: pErr } = await supabasePublic
      .from("notebook_pages")
      .select("*")
      .eq("notebook_id", nb.id)
      .order("position")
      .order("id");
    if (pErr) throw new Error("Could not load the notebook pages");
    return { ...mapNotebook(nb), pages: pages.map(mapPage) };
  });

export const listPublishedNotes = createServerFn({ method: "GET" }).handler(async (): Promise<Note[]> => {
  const { supabasePublic } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabasePublic
    .from("notes")
    .select("*")
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(100);
  if (error) throw new Error("Could not load the notes");
  return data.map(mapNote);
});
