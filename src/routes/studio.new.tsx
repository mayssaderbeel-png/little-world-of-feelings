import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ATMOSPHERES, LANGUAGES, type Language } from "@/lib/notebook-types";
import { splitPoemIntoPages } from "@/lib/split-poem";
import { createNotebook } from "@/lib/studio.functions";

export const Route = createFileRoute("/studio/new")({ component: NewNotebook });

function NewNotebook() {
  const navigate = useNavigate();
  const create = useServerFn(createNotebook);
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<Language>("en");
  const [atmosphere, setAtmosphere] = useState(ATMOSPHERES[0]);
  const [custom, setCustom] = useState("");
  const [text, setText] = useState("");
  const [pageCount, setPageCount] = useState(1);
  const maxPages = Math.max(1, text.replace(/\r\n?/g, "\n").split("\n").filter((line) => line.trim().length > 0).length);
  const pagePreview = splitPoemIntoPages(text, Math.min(pageCount, maxPages));

  const mutation = useMutation({
    mutationFn: () =>
      create({
        data: {
          title,
          language,
          text,
          pageCount: Math.min(pageCount, maxPages),
          atmosphere: atmosphere === "custom" ? custom.trim() : atmosphere,
        },
      }),
    onSuccess: async ({ id }) => {
      await navigate({ to: "/studio/notebook/$id", params: { id } });
    },
    onError: (e) => toast.error(e.message),
  });
  const ready = title.trim().length > 0 && text.trim().length > 0 && pagePreview.length > 0 && !mutation.isPending;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-display text-3xl text-foreground italic">A new notebook</h1>
      <p className="text-muted-foreground">
        Paste your poem exactly as you wrote it. Your words are never rewritten or corrected, only laid out on pages.
      </p>
      <div className="mt-6 space-y-5 rounded-3xl border border-border bg-card p-6 shadow-soft">
        <div className="space-y-2">
          <Label htmlFor="nb-title">Title</Label>
          <Input id="nb-title" value={title} onChange={(e) => setTitle(e.target.value)} dir="auto" maxLength={200} />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="nb-lang">Language</Label>
            <Select value={language} onValueChange={(v) => setLanguage(LANGUAGES.find((l) => l.value === v)?.value ?? "en")}>
              <SelectTrigger id="nb-lang" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l.value} value={l.value}>
                    {l.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="nb-atmo">Visual atmosphere</Label>
            <Select value={atmosphere} onValueChange={setAtmosphere}>
              <SelectTrigger id="nb-atmo" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ATMOSPHERES.map((a) => (
                  <SelectItem key={a} value={a}>
                    {a}
                  </SelectItem>
                ))}
                <SelectItem value="custom">Describe my own…</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        {atmosphere === "custom" && (
          <div className="space-y-2">
            <Label htmlFor="nb-custom">Your atmosphere</Label>
            <Input id="nb-custom" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="For example: a quiet seaside at dawn, pale blue and pearl" maxLength={200} />
          </div>
        )}
        <div className="space-y-2">
          <Label htmlFor="nb-text">Your poem</Label>
          <Textarea
            id="nb-text"
            value={text}
            onChange={(e) => {
              const nextText = e.target.value;
              const nextMax = Math.max(1, nextText.replace(/\r\n?/g, "\n").split("\n").filter((line) => line.trim().length > 0).length);
              setText(nextText);
              setPageCount((current) => Math.min(current, nextMax));
            }}
            dir={language === "ar" ? "rtl" : "ltr"}
            lang={language}
            rows={18}
            className="font-serif text-lg leading-relaxed"
            placeholder="Paste the complete poem here. Leave an empty line between stanzas."
          />
          <div className="grid gap-2 rounded-2xl border border-border/70 bg-background/60 p-4 sm:grid-cols-[1fr_120px] sm:items-center">
            <div className="space-y-1">
              <Label htmlFor="nb-page-count">How many pages should your notebook have?</Label>
              <p className="text-sm text-muted-foreground">Your poem will be divided vertically into consecutive lines across the pages.</p>
            </div>
            <Input
              id="nb-page-count"
              type="number"
              min={1}
              max={maxPages}
              value={Math.min(pageCount, maxPages)}
              onChange={(e) => setPageCount(Math.max(1, Math.min(maxPages, Number(e.target.value) || 1)))}
            />
          </div>
          <p className="text-sm text-muted-foreground" data-testid="page-estimate">
            {pagePreview.length === 0
              ? "Add your poem to preview the page layout."
              : `Your notebook will have exactly ${pagePreview.length} writing ${pagePreview.length === 1 ? "page" : "pages"}. You can edit each page next.`}
          </p>
        </div>
        <Button size="lg" className="rounded-full" disabled={!ready} onClick={() => mutation.mutate()}>
          Create my notebook
        </Button>
      </div>
    </div>
  );
}
