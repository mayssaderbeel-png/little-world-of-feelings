import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { BookCard } from "@/components/site/BookCard";
import { PageTitle, SiteLayout } from "@/components/site/SiteLayout";
import { imageUrl } from "@/lib/notebook-types";
import { libraryQuery } from "@/lib/queries";

export const Route = createFileRoute("/library")({
  head: () => ({
    meta: [
      { title: "The library — A little world of feelings" },
      { name: "description", content: "All the poetry notebooks, in Arabic, French and English. Choose one and open it." },
      { property: "og:title", content: "The library — A little world of feelings" },
      { property: "og:description", content: "All the poetry notebooks, in Arabic, French and English." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(libraryQuery),
  component: Library,
  errorComponent: LibraryError,
  notFoundComponent: () => <SiteLayout><PageTitle title="Not found" /></SiteLayout>,
});

function LibraryError({ error }: ErrorComponentProps) {
  return (
    <SiteLayout>
      <PageTitle title="The library" subtitle={error.message} />
    </SiteLayout>
  );
}

function Library() {
  const { data: notebooks } = useSuspenseQuery(libraryQuery);
  return (
    <SiteLayout>
      <PageTitle title="The library" subtitle="Choose a notebook, open it, and turn its pages slowly." />
      <div className="mx-auto max-w-6xl px-4 pb-20">
        {notebooks.length === 0 ? (
          <p className="py-16 text-center text-xl text-muted-foreground italic">
            The shelves are still waiting for their first notebook. Come back soon.
          </p>
        ) : (
          <div className="grid grid-cols-2 gap-x-6 gap-y-12 sm:grid-cols-3 lg:grid-cols-4">
            {notebooks.map((n) => (
              <BookCard key={n.id} notebook={n} resolve={imageUrl} />
            ))}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
