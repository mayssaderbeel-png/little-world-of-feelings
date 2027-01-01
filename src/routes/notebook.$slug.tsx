import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound, type ErrorComponentProps } from "@tanstack/react-router";
import { ArrowLeft, Heart } from "lucide-react";
import { useMemo, useState } from "react";
import { Book } from "@/components/book/Book";
import { PageView } from "@/components/book/PageView";
import { buildSides } from "@/components/book/sides";
import { PageTitle, SiteLayout } from "@/components/site/SiteLayout";
import { toggleFavorite, useFavorites } from "@/lib/favorites";
import { imageUrl } from "@/lib/notebook-types";
import { notebookQuery } from "@/lib/queries";

export const Route = createFileRoute("/notebook/$slug")({
  loader: async ({ context, params }) => {
    const nb = await context.queryClient.ensureQueryData(notebookQuery(params.slug));
    if (!nb) throw notFound();
    return { title: nb.title };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} — A little world of feelings` },
          { name: "description", content: `Open the notebook “${loaderData.title}” and turn its pages.` },
          { property: "og:title", content: loaderData.title },
          { property: "og:description", content: "A poetry notebook from A little world of feelings." },
          { property: "og:type", content: "book" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "Notebook — A little world of feelings" }, { name: "robots", content: "noindex" }],
  }),
  component: Reader,
  errorComponent: ReaderError,
  notFoundComponent: ReaderMissing,
});

function ReaderError({ error }: ErrorComponentProps) {
  return (
    <SiteLayout>
      <PageTitle title="This notebook did not open" subtitle={error.message} />
    </SiteLayout>
  );
}

function ReaderMissing() {
  return (
    <SiteLayout>
      <PageTitle title="This notebook is not on the shelves" subtitle="It may have been put away for now." />
      <p className="pb-20 text-center">
        <Link to="/library" className="rounded-full border border-primary px-7 py-3 text-primary hover:bg-accent">
          Back to the library
        </Link>
      </p>
    </SiteLayout>
  );
}

function Reader() {
  const { slug } = Route.useParams();
  const { data: nb } = useSuspenseQuery(notebookQuery(slug));
  const [side, setSide] = useState(0);\n  const [bookMode, setBookMode] = useState<"auto" | "single" | "spread">("auto");
  const favorites = useFavorites();
  const sides = useMemo(() => (nb ? buildSides(nb) : []), [nb]);
  if (!nb) return <ReaderMissing />;
  const isFav = favorites.includes(nb.id);
  return (
    <div
      className="flex h-dvh flex-col overflow-hidden"
      style={{ background: `radial-gradient(ellipse at top, color-mix(in srgb, ${nb.theme.coverColor} 38%, var(--background)), var(--background) 75%)` }}
    >
      <header className="grid shrink-0 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
        <Link to="/library" className="inline-flex items-center gap-2 rounded-full border border-border bg-card/80 px-4 py-2 text-sm text-foreground hover:bg-accent">
          <ArrowLeft className="size-4" /> Library
        </Link>
        <p className="truncate text-center text-xl text-foreground" dir="auto">
          {nb.title}
        </p>
        <button
          type="button"
          onClick={() => toggleFavorite(nb.id)}
          aria-pressed={isFav}
          aria-label={isFav ? "Remove from favorites" : "Add to favorites"}
          className="inline-flex size-10 items-center justify-center rounded-full border border-border bg-card/80 text-primary hover:bg-accent"
        >
          <Heart className="size-5" fill={isFav ? "currentColor" : "none"} />
        </button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col px-3 pb-4 sm:px-8">
        <div className="mb-2 flex shrink-0 justify-center gap-2 sm:hidden" aria-label="Book layout">
          <button type="button" onClick={() => setBookMode("single")} aria-pressed={bookMode === "single"} className={`rounded-full border px-4 py-1.5 text-xs transition ${bookMode === "single" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card/80 text-foreground"}`}>One page</button>
          <button type="button" onClick={() => setBookMode("spread")} aria-pressed={bookMode === "spread"} className={`rounded-full border px-4 py-1.5 text-xs transition ${bookMode === "spread" ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card/80 text-foreground"}`}>Two pages</button>
        </div>
        <div className="min-h-0 flex-1">
          <Book
            count={sides.length}
            rtl={nb.language === "ar"}
            side={side}
            onSideChange={setSide}
            paper={nb.theme.pageColor}
            mode={bookMode}
            keyboard
            renderSide={(i) => {
              const s = sides[i];
              return s ? <PageView side={s} notebook={nb} resolve={imageUrl} /> : null;
            }}
          />
        </div>
      </div>
    </div>
  );
}
