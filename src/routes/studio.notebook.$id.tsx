import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { StudioEditor } from "@/components/studio/StudioEditor";
import { getStudioNotebook } from "@/lib/studio.functions";

export const Route = createFileRoute("/studio/notebook/$id")({
  validateSearch: (search: Record<string, unknown>): { auto?: boolean } =>
    search["auto"] === true || search["auto"] === "true" ? { auto: true } : {},
  component: EditNotebook,
});

function EditNotebook() {
  const { id } = Route.useParams();
  const { auto } = Route.useSearch();
  const navigate = Route.useNavigate();
  const load = useServerFn(getStudioNotebook);
  const query = useQuery({
    queryKey: ["studio-notebook", id],
    queryFn: () => load({ data: { id } }),
    gcTime: 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
  });
  if (query.isPending) return <p className="py-20 text-center text-muted-foreground">Opening your notebook…</p>;
  if (query.isError) {
    return (
      <p role="alert" className="py-20 text-center text-destructive">
        {query.error.message}
      </p>
    );
  }
  if (!query.data) {
    return (
      <div className="py-20 text-center">
        <p className="text-xl text-muted-foreground">This notebook does not exist anymore.</p>
        <Link to="/studio" className="mt-4 inline-block text-primary underline">
          Back to your notebooks
        </Link>
      </div>
    );
  }
  return (
    <StudioEditor
      key={id}
      initial={query.data.notebook}
      initialUrls={query.data.urls}
      autoStart={auto === true}
      onAutoStarted={() => {
        void navigate({ to: ".", search: {}, replace: true });
      }}
    />
  );
}
