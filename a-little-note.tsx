import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, type ErrorComponentProps } from "@tanstack/react-router";
import { PearlDivider } from "@/components/site/Ornaments";
import { PageTitle, SiteLayout } from "@/components/site/SiteLayout";
import { notesQuery } from "@/lib/queries";

export const Route = createFileRoute("/a-little-note")({
  head: () => ({
    meta: [
      { title: "A little note — A little world of feelings" },
      { name: "description", content: "Little messages from the author to her readers." },
      { property: "og:title", content: "A little note — A little world of feelings" },
      { property: "og:description", content: "Little messages from the author to her readers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(notesQuery),
  component: Notes,
  errorComponent: NotesError,
  notFoundComponent: () => <SiteLayout><PageTitle title="Not found" /></SiteLayout>,
});

function NotesError({ error }: ErrorComponentProps) {
  return (
    <SiteLayout>
      <PageTitle title="A little note" subtitle={error.message} />
    </SiteLayout>
  );
}

function Notes() {
  const { data: notes } = useSuspenseQuery(notesQuery);
  return (
    <SiteLayout>
      <PageTitle title="A little note" subtitle="A few words, from me to you." />
      <div className="mx-auto max-w-2xl space-y-8 px-4 pb-20">
        {notes.length === 0 && (
          <p className="py-10 text-center text-xl text-muted-foreground italic">No notes yet. One is surely on its way.</p>
        )}
        {notes.map((n) => (
          <article key={n.id} className="rounded-3xl border border-border bg-card px-7 py-8 shadow-soft sm:px-10" dir="auto">
            {n.title && <h2 className="font-display text-2xl text-foreground italic">{n.title}</h2>}
            <p className="mt-3 text-lg leading-relaxed whitespace-pre-wrap text-card-foreground">{n.body}</p>
            <PearlDivider className="mt-6" />
            <p className="mt-3 text-center text-sm text-muted-foreground" dir="ltr">
              {new Date(n.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}
            </p>
          </article>
        ))}
      </div>
    </SiteLayout>
  );
}
