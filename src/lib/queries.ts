import { queryOptions } from "@tanstack/react-query";
import { getPublishedNotebook, listPublishedNotebooks, listPublishedNotes } from "./notebooks.functions";

export const libraryQuery = queryOptions({ queryKey: ["library"], queryFn: () => listPublishedNotebooks() });
export const notesQuery = queryOptions({ queryKey: ["notes"], queryFn: () => listPublishedNotes() });
export const notebookQuery = (slug: string) =>
  queryOptions({ queryKey: ["notebook", slug], queryFn: () => getPublishedNotebook({ data: { slug } }) });
