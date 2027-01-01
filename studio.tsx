import { ManageAccountButton, SignInButton, SignOutButton } from "@lovable.dev/lovable-auth-js";
import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, useRouter } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import type { ReactNode } from "react";
import { Bow } from "@/components/site/Ornaments";
import { Button } from "@/components/ui/button";
import { lovable } from "@/integrations/lovable-client";
import { getStudioAccess } from "@/lib/studio.functions";

export const Route = createFileRoute("/studio")({
  validateSearch: (search: Record<string, unknown>): { error?: string; error_description?: string } => {
    const error = search["error"];
    const description = search["error_description"];
    return {
      ...(typeof error === "string" ? { error } : {}),
      ...(typeof description === "string" ? { error_description: description } : {}),
    };
  },
  head: () => ({
    meta: [
      { title: "Your Poetry Studio — A little world of feelings" },
      { name: "description", content: "The private studio where the notebooks are written, illustrated and published." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Your Poetry Studio" },
      { property: "og:description", content: "The private studio of A little world of feelings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: StudioLayout,
});

function Gate({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-blush px-4">
      <div className="w-full max-w-md rounded-3xl border border-border bg-card px-8 py-10 text-center shadow-soft">
        <Bow className="mx-auto h-10 w-14 text-primary" />
        <h1 className="mt-3 font-script text-5xl text-foreground">Your Poetry Studio</h1>
        <p className="mt-3 text-lg text-muted-foreground">{title}</p>
        <div className="mt-6 flex flex-col items-center gap-3">{children}</div>
        <Link to="/" className="mt-6 inline-block text-sm text-muted-foreground underline-offset-4 hover:underline">
          Back to the website
        </Link>
      </div>
    </div>
  );
}

function StudioLayout() {
  const router = useRouter();
  const search = Route.useSearch();
  const { data: session, isPending } = lovable.auth.useSession();
  const checkAccess = useServerFn(getStudioAccess);
  const access = useQuery({
    queryKey: ["studio-access", session?.user.id],
    queryFn: () => checkAccess(),
    enabled: !!session,
  });

  if (!session) {
    if (isPending) return <Gate title="Opening the door…">{null}</Gate>;
    return (
      <Gate title="This room is private. Sign in to write, illustrate and publish your notebooks.">
        {search.error && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            Sign-in did not complete. {search.error_description ?? "Please try again with the email that owns this studio."}
          </p>
        )}
        <SignInButton
          callbackURL="/studio"
          errorCallbackURL="/studio"
          locale="en"
          onSignedIn={() => {
            void router.invalidate();
          }}
          render={(props, { pending, error }) => (
            <>
              <Button {...props} size="lg" className="rounded-full px-10">
                {pending ? "Opening…" : "Sign in"}
              </Button>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error.message}
                </p>
              )}
            </>
          )}
        />
      </Gate>
    );
  }

  const signOut = (
    <SignOutButton
      callbackURL="/"
      onSignedOut={() => {
        void router.invalidate();
      }}
    >
      <Button variant="outline" size="sm" className="rounded-full">
        Sign out
      </Button>
    </SignOutButton>
  );

  if (access.isPending) return <Gate title="Opening the door…">{null}</Gate>;
  if (access.isError) {
    return (
      <Gate title="The studio could not be opened just now.">
        <Button onClick={() => void access.refetch()} className="rounded-full">
          Try again
        </Button>
        {signOut}
      </Gate>
    );
  }
  if (!access.data.isAdmin) {
    return (
      <Gate title={`This studio belongs to its author only. You are signed in as ${session.user.email ?? session.user.name ?? "another account"}.`}>
        {signOut}
      </Gate>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-border bg-card">
        <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-6 gap-y-1">
            <Link to="/studio" className="flex items-center gap-2 font-script text-3xl leading-none text-foreground">
              <Bow className="h-6 w-8 text-primary" />
              Your Poetry Studio
            </Link>
            <nav className="flex gap-4 text-base text-muted-foreground">
              <Link to="/studio" activeOptions={{ exact: true }} className="hover:text-foreground data-[status=active]:text-foreground">
                Notebooks
              </Link>
              <Link to="/studio/notes" className="hover:text-foreground data-[status=active]:text-foreground">
                A little note
              </Link>
              <Link to="/library" className="hover:text-foreground">
                View website
              </Link>
            </nav>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden max-w-40 truncate text-sm text-muted-foreground md:inline">
              {session.user.name ?? session.user.email ?? "Signed in"}
            </span>
            <ManageAccountButton>
              <Button variant="ghost" size="sm" className="hidden rounded-full sm:inline-flex">
                Account
              </Button>
            </ManageAccountButton>
            {signOut}
          </div>
        </div>
      </header>
      <div className="flex-1">
        <Outlet />
      </div>
    </div>
  );
}
