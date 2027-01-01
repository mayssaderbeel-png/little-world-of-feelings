import type { Tables } from "@/integrations/supabase/types";
import {
  normalizePageStyle,
  normalizeTheme,
  type Language,
  type Note,
  type Notebook,
  type NotebookPage,
} from "./notebook-types";

function toLanguage(v: string): Language {
  return v === "ar" || v === "fr" ? v : "en";
}

export function mapNotebook(r: Tables<"notebooks">): Notebook {
  const language = toLanguage(r.language);
  return {
    id: r.id,
    slug: r.slug,
    title: r.title,
    subtitle: r.subtitle,
    language,
    status: r.status === "published" ? "published" : "draft",
    atmosphere: r.atmosphere,
    finalText: r.final_text,
    theme: normalizeTheme(r.theme, language),
    coverImagePath: r.cover_image_path,
    coverPrompt: r.cover_prompt,
    updatedAt: r.updated_at,
    publishedAt: r.published_at,
  };
}

export function mapPage(r: Tables<"notebook_pages">): NotebookPage {
  return {
    id: r.id,
    kind: r.kind === "illustration" ? "illustration" : "poem",
    body: r.body,
    imagePath: r.image_path,
    imagePrompt: r.image_prompt,
    style: normalizePageStyle(r.style),
  };
}

export function mapNote(r: Tables<"notes">): Note {
  return { id: r.id, title: r.title, body: r.body, isPublished: r.is_published, createdAt: r.created_at };
}
