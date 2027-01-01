import { createFileRoute, Link } from "@tanstack/react-router";
import heroImage from "@/assets/hero.jpg";
import { Bow, Flower, Heart, PearlDivider } from "@/components/site/Ornaments";
import { SiteLayout } from "@/components/site/SiteLayout";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "A little world of feelings — a poetry library" },
      { name: "description", content: "Welcome to my little world: illustrated poetry notebooks in Arabic, French and English." },
      { property: "og:title", content: "A little world of feelings" },
      { property: "og:description", content: "Some feelings are too beautiful to remain unwritten." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <SiteLayout>
      <section className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 md:grid-cols-2 md:py-20">
        <Flower className="animate-float-soft pointer-events-none absolute top-6 left-2 size-16 text-primary-glow/50" />
        <Heart className="animate-float-soft pointer-events-none absolute right-6 bottom-6 size-8 text-primary/40" />
        <div className="animate-fade-up text-center md:text-start">
          <p className="text-sm tracking-[0.35em] text-muted-foreground uppercase">A poetry library</p>
          <h1 className="mt-4 font-script text-6xl leading-[1.05] text-foreground sm:text-7xl lg:text-8xl">
            A little world of feelings
          </h1>
          <PearlDivider className="mt-6 md:justify-start" />
          <p className="mt-6 font-display text-2xl text-foreground italic sm:text-3xl">Welcome to my little world.</p>
          <p className="mt-3 text-xl text-muted-foreground">Some feelings are too beautiful to remain unwritten.</p>
          <Link
            to="/library"
            className="bg-rose-gradient mt-9 inline-flex items-center gap-3 rounded-full px-9 py-4 text-lg tracking-wide text-primary-foreground shadow-soft transition hover:-translate-y-0.5 hover:brightness-105"
          >
            <Bow className="h-5 w-7" />
            Explore the notebooks
          </Link>
        </div>
        <div className="relative mx-auto w-full max-w-md">
          <div className="absolute -inset-3 rotate-2 rounded-[2rem] border border-gold/60 bg-card/60" />
          <img
            src={heroImage}
            alt="An open vintage notebook with a pink ribbon, pearls, peonies and a porcelain teacup"
            width={1000}
            height={1333}
            fetchPriority="high"
            className="relative aspect-[3/4] w-full -rotate-1 rounded-[1.75rem] border-8 border-card object-cover shadow-book"
          />
          <Bow className="absolute -top-7 left-1/2 h-16 w-24 -translate-x-1/2 text-primary drop-shadow" />
        </div>
      </section>
    </SiteLayout>
  );
}
