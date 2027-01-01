import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { Note } from "@/lib/notebook-types";
import { deleteNote, listStudioNotes, saveNote } from "@/lib/studio.functions";

export const Route = createFileRoute("/studio/notes")({ component: StudioNotes });

const EMPTY = { id: null as string | null, title: "", body: "", isPublished: true };

function StudioNotes() {
  const qc = useQueryClient();
  const list = useServerFn(listStudioNotes);
  const save = useServerFn(saveNote);
  const remove = useServerFn(deleteNote);
  const query = useQuery({ queryKey: ["studio-notes"], queryFn: () => list() });
  const [form, setForm] = useState(EMPTY);
  const refresh = async () => {
    await Promise.all([qc.invalidateQueries({ queryKey: ["studio-notes"] }), qc.invalidateQueries({ queryKey: ["notes"] })]);
  };
  const saveMut = useMutation({
    mutationFn: () => save({ data: form }),
    onSuccess: async () => {
      toast.success(form.isPublished ? "Your note is saved and visible to visitors." : "Your note is saved as hidden.");
      setForm(EMPTY);
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const delMut = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: async () => {
      toast.success("Note deleted.");
      await refresh();
    },
    onError: (e) => toast.error(e.message),
  });
  const edit = (n: Note) => setForm({ id: n.id, title: n.title, body: n.body, isPublished: n.isPublished });

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 lg:grid-cols-2">
      <div>
        <h1 className="font-display text-3xl text-foreground italic">A little note</h1>
        <p className="text-muted-foreground">Write a message to your visitors.</p>
        <div className="mt-5 space-y-4 rounded-3xl border border-border bg-card p-6 shadow-soft">
          <div className="space-y-2">
            <Label htmlFor="note-title">Title (optional)</Label>
            <Input id="note-title" dir="auto" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} maxLength={200} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="note-body">Your message</Label>
            <Textarea id="note-body" dir="auto" rows={9} className="text-lg" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
          </div>
          <div className="flex items-center gap-3">
            <Switch id="note-pub" checked={form.isPublished} onCheckedChange={(v) => setForm({ ...form, isPublished: v })} />
            <Label htmlFor="note-pub">Visible to visitors</Label>
          </div>
          <div className="flex gap-3">
            <Button className="rounded-full" disabled={form.body.trim() === "" || saveMut.isPending} onClick={() => saveMut.mutate()}>
              {form.id ? "Save changes" : "Add note"}
            </Button>
            {form.id && (
              <Button variant="outline" className="rounded-full" onClick={() => setForm(EMPTY)}>
                Cancel
              </Button>
            )}
          </div>
        </div>
      </div>
      <div>
        <h2 className="font-display text-2xl text-foreground italic">Your notes</h2>
        {query.isPending && <p className="mt-4 text-muted-foreground">Loading…</p>}
        {query.isError && (
          <p role="alert" className="mt-4 text-destructive">
            {query.error.message}
          </p>
        )}
        {query.data?.length === 0 && <p className="mt-4 text-muted-foreground italic">No notes yet.</p>}
        <ul className="mt-4 space-y-4">
          {query.data?.map((n) => (
            <li key={n.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={n.isPublished ? "default" : "secondary"}>{n.isPublished ? "Visible" : "Hidden"}</Badge>
                {n.title && (
                  <span className="text-lg text-foreground" dir="auto">
                    {n.title}
                  </span>
                )}
              </div>
              <p className="mt-2 line-clamp-4 whitespace-pre-wrap text-card-foreground" dir="auto">
                {n.body}
              </p>
              <div className="mt-3 flex gap-2">
                <Button size="sm" variant="outline" className="rounded-full" onClick={() => edit(n)}>
                  Edit
                </Button>
                <Button size="sm" variant="ghost" className="rounded-full text-destructive" onClick={() => delMut.mutate(n.id)} disabled={delMut.isPending}>
                  Delete
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
