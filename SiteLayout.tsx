import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { Bow } from "./Ornaments";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/library", label: "Library" },
  { to: "/favorites", label: "Favorites" },
  { to: "/a-little-note", label: "A little note" },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-1 px-4 py-3 sm:flex-row sm:justify-between">
        <Link to="/" className="flex items-center gap-2 text-foreground">
          <Bow className="h-6 w-8 text-primary" />
          <span className="font-script text-3xl leading-none">A little world of feelings</span>
        </Link>
        <nav className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-base">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              className="border-b border-transparent pb-0.5 text-muted-foreground transition hover:text-foreground data-[status=active]:border-primary data-[status=active]:text-foreground"
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-blush">
      <SiteHeader />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-border/70 px-4 py-8 text-center text-sm text-muted-foreground">
        <p className="font-script text-2xl text-foreground">A little world of feelings</p>
        <p className="mt-1 italic">Some feelings are too beautiful to remain unwritten.</p>
        <Link to="/studio" className="mt-3 inline-block text-xs underline-offset-4 hover:underline">
          Your Poetry Studio
        </Link>
      </footer>
    </div>
  );
}

export function PageTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mx-auto max-w-2xl px-4 pt-12 pb-8 text-center">
      <Bow className="mx-auto h-9 w-12 text-primary" />
      <h1 className="mt-2 font-script text-5xl text-foreground sm:text-6xl">{title}</h1>
      {subtitle && <p className="mt-3 text-lg italic text-muted-foreground">{subtitle}</p>}
    </div>
  );
}
