import { Link } from "@tanstack/react-router";
import { Heart } from "lucide-react";
import { PageView, type ImageResolver } from "@/components/book/PageView";
import { toggleFavorite, useFavorites } from "@/lib/favorites";
import { LANGUAGES, type Notebook } from "@/lib/notebook-types";

export function CoverThumb({ notebook, resolve }: { notebook: Notebook; resolve: ImageResolver }) {
  return (
    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-r-lg rounded-l-sm shadow-book">
      <PageView side={{ type: "cover" }} notebook={{ ...notebook, pages: [] }} resolve={resolve} />
      <div className="pointer-events-none absolute inset-y-0 left-0 w-[6%] bg-linear-to-r from-foreground/25 to-transparent" />
    </div>
  );
}

export function BookCard({ notebook, resolve }: { notebook: Notebook; resolve: ImageResolver }) {
  const favorites = useFavorites();
  const isFav = favorites.includes(notebook.id);
  const lang = LANGUAGES.find((l) => l.value === notebook.language)?.label ?? "";
  return (
    <div className="group relative">
      <Link
        to="/notebook/$slug"
        params={{ slug: notebook.slug }}
        className="block transition duration-500 hover:-translate-y-2 hover:-rotate-1"
        aria-label={`Open ${notebook.title}`}
      >
        <CoverThumb notebook={notebook} resolve={resolve} />
      </Link>
      <button
        type="button"
        onClick={() => toggleFavorite(notebook.id)}
        aria-pressed={isFav}
        aria-label={isFav ? `Remove ${notebook.title} from favorites` : `Add ${notebook.title} to favorites`}
        className="absolute top-3 right-3 inline-flex size-10 items-center justify-center rounded-full bg-card/90 text-primary shadow-soft transition hover:scale-110"
      >
        <Heart className="size-5" fill={isFav ? "currentColor" : "none"} />
      </button>
      <div className="mt-4 text-center">
        <p className="text-xl leading-tight text-foreground" dir="auto">
          {notebook.title}
        </p>
        <p className="mt-1 text-sm tracking-wide text-muted-foreground">{lang}</p>
      </div>
    </div>
  );
}
