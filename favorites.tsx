import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { BookCard } from "@/components/site/BookCard";
import { PageTitle, SiteLayout } from "@/components/site/SiteLayout";
import { useFavorites } from "@/lib/favorites";
import { imageUrl } from "@/lib/notebook-types";
import { libraryQuery } from "@/lib/queries";

export const Route = createFileRoute("/favorites")({
  head: () => ({
    meta: [
      { title: "Favorites — A little world of feelings" },
      { name: "description", content: "The notebooks you kept close to your heart." },
      { property: "og:title", content: "Favorites — A little world of feelings" },
      { property: "og:description", content: "The notebooks you kept close to your heart." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(libraryQuery),
  component: Favorites,
  errorComponent: FavoritesError,
  notFoundComponent: () => <SiteLayout><PageTitle title="Not found" /></SiteLayout>,
});

function FavoritesError({ error }: ErrorComponentProps) {
  return (
    <SiteLayout>
      <PageTitle title="Favorites" subtitle={error.message} />
    </SiteLayout>
  );
}

function Favorites() {
  const { data: notebooks } = useSuspenseQuery(libraryQuery);
  const favorites = useFavorites();
  const mine = notebooks.filter((n) => favorites.includes(n.id));
  return (
    <SiteLayout>
      <PageTitle title="Favorites" subtitle="The notebooks you kept close to your heart, saved on this device." />
      <div className="mx-auto max-w-6xl px-4 pb-20">
        {mine.length === 0 ? (
          <div className="py-12 text-center">
            <p className="text-xl text-muted-foreground italic">
              Nothing here yet. Tap the little heart on a notebook to keep it.
            </p>
            <Link to="/library" className="mt-6 inline-block rounded-full border border-primary px-7 py-3 text-primary transition hover:bg-accent">
              Explore the notebooks
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3 lg:grid-cols-4">
            {mine.map((n) => (
              <BookCard key={n.id} notebook={n} resolve={imageUrl} />
            ))}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
