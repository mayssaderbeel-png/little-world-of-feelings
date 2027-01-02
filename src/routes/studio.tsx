import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState, type ReactNode } from "react";
import type { Session } from "@supabase/supabase-js";
import { Bow } from "@/components/site/Ornaments";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { getStudioAccess } from "@/lib/studio.functions";
import { provisionStudioInvitation } from "@/lib/auth.functions";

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
  const search = Route.useSearch();
  const [session, setSession] = useState<Session | null>(null);
  const [isPending, setIsPending] = useState(true);
  const [signInPending, setSignInPending] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const checkAccess = useServerFn(getStudioAccess);
  const provisionInvitation = useServerFn(provisionStudioInvitation);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      setSession(data.session);
      if (error) setAuthError(error.message);
      setIsPending(false);
    }).catch((error: unknown) => {
      if (!active) return;
      setAuthError(error instanceof Error ? error.message : "Could not read your sign-in session.");
      setIsPending(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setIsPending(false);
      setAuthError(null);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const access = useQuery({
    queryKey: ["studio-access", session?.user.id],
    queryFn: async () => {
      await provisionInvitation();
      return checkAccess();
    },
    enabled: !!session,
    retry: false,
  });

  const signInWithGoogle = async () => {
    setSignInPending(true);
    setAuthError(null);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/studio` },
    });
    if (error) {
      setAuthError(error.message);
      setSignInPending(false);
    }
  };

  const signOut = async () => {
    const { error } = await supabase.auth.signOut();
    if (error) setAuthError(error.message);
    setSession(null);
  };

  if (!session) {
    if (isPending) return <Gate title="Opening the door…">{null}</Gate>;
    return (
      <Gate title="This room is private. Sign in to write, illustrate and publish your notebooks.">
        {(search.error || authError) && (
          <p role="alert" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            Sign-in did not complete. {authError ?? search.error_description ?? "Please try again with the Google account invited to this studio."}
          </p>
        )}
        <Button onClick={() => void signInWithGoogle()} disabled={signInPending} size="lg" className="rounded-full px-10">
          {signInPending ? "Opening…" : "Continue with Google"}
        </Button>
      </Gate>
    );
  }

  const signOutButton = (
    <Button onClick={() => void signOut()} variant="outline" size="sm" className="rounded-full">
      Sign out
    </Button>
  );

  if (access.isPending) return <Gate title="Opening the door…">{null}</Gate>;
  if (access.isError) {
    return (
      <Gate title="The studio could not be opened just now.">
        <p role="alert" className="text-sm text-destructive">
          {access.error instanceof Error ? access.error.message : "Please try again."}
        </p>
        <Button onClick={() => void access.refetch()} className="rounded-full">
          Try again
        </Button>
        {signOutButton}
      </Gate>
    );
  }
  if (!access.data.isAdmin) {
    return (
      <Gate title={`This studio belongs to its author only. You are signed in as ${session.user.email ?? "another account"}.`}>
        {signOutButton}
      </Gate>
    );
  }

  const displayName = session.user.user_metadata?.["full_name"] ?? session.user.email ?? "Signed in";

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
              {displayName}
            </span>
            {signOutButton}
          </div>
        </div>
      </header>
      <div className="flex-1">
        <Outlet />
      </div>
    </div>
  );
}
