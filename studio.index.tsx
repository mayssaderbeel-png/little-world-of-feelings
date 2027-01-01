import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { CoverThumb } from "@/components/site/BookCard";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { LANGUAGES } from "@/lib/notebook-types";
import { deleteNotebook, listStudioNotebooks, setNotebookPublished } from "@/lib/studio.functions";

export const Route = createFileRoute("/studio/")({ component: StudioHome });

function StudioHome() {
  const qc = useQueryClient();
  const list = useServerFn(listStudioNotebooks);
  const publish = useServerFn(setNotebookPublished);
  const remove = useServerFn(deleteNotebook);
  const query = useQuery({ queryKey: ["studio-notebooks"], queryFn: () => list() });
  const refresh = async () => {
    await Promise.all([qc.invalidateQueries({ queryKey: ["studio-notebooks"] }), qc.invalidateQueries({ queryKey: ["library"] })]);
  };
  const unpublish = useMutation({
    mutationFn: (id: string) => publish({ data: { id, published: false } }),
    onSuccess: async () => {
      toast.success("Notebook unpublished. It is a private draft again.");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const del = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: async () => {
      toast.success("Notebook deleted.");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-foreground italic">Your notebooks</h1>
          <p className="text-muted-foreground">Drafts stay private until you publish them.</p>
        </div>
        <Button asChild size="lg" className="rounded-full">
          <Link to="/studio/new">
            <Plus className="size-5" /> New notebook
          </Link>
        </Button>
      </div>

      {query.isPending && <p className="py-16 text-center text-muted-foreground">Loading your notebooks…</p>}
      {query.isError && (
        <p role="alert" className="py-16 text-center text-destructive">
          {query.error.message}
        </p>
      )}
      {query.data && query.data.notebooks.length === 0 && (
        <div className="mt-10 rounded-3xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <p className="text-xl text-muted-foreground italic">No notebooks yet. Paste your first poem to begin.</p>
        </div>
      )}
      {query.data && (
        <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-5">
          {query.data.notebooks.map((n) => {
            const urls = query.data.urls;
            return (
              <li key={n.id}>
                <Link to="/studio/notebook/$id" params={{ id: n.id }} className="block transition hover:-translate-y-1" aria-label={`Edit ${n.title}`}>
                  <CoverThumb notebook={n} resolve={(p) => (p ? (urls[p] ?? null) : null)} />
                </Link>
                <div className="mt-3 space-y-2">
                  <p className="truncate text-lg text-foreground" dir="auto">
                    {n.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <Badge variant={n.status === "published" ? "default" : "secondary"}>
                      {n.status === "published" ? "Published" : "Draft"}
                    </Badge>
                    {LANGUAGES.find((l) => l.value === n.language)?.label}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline" className="rounded-full">
                      <Link to="/studio/notebook/$id" params={{ id: n.id }}>
                        Edit
                      </Link>
                    </Button>
                    {n.status === "published" && (
                      <Button size="sm" variant="outline" className="rounded-full" onClick={() => unpublish.mutate(n.id)} disabled={unpublish.isPending}>
                        Unpublish
                      </Button>
                    )}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="ghost" className="rounded-full text-destructive">
                          Delete
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete “{n.title}”?</AlertDialogTitle>
                          <AlertDialogDescription>
                            The notebook, its pages and its illustrations will be removed for good.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Keep it</AlertDialogCancel>
                          <AlertDialogAction onClick={() => del.mutate(n.id)}>Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
