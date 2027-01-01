import { useMutation } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Sparkles } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ATMOSPHERES, LANGUAGES, type Language } from "@/lib/notebook-types";
import { splitPoem } from "@/lib/split-poem";
import { createNotebook } from "@/lib/studio.functions";

export const Route = createFileRoute("/studio/new")({ component: NewNotebook });

const AI = "__ai__";

function NewNotebook() {
  const navigate = useNavigate();
  const create = useServerFn(createNotebook);
  const [title, setTitle] = useState("");
  const [language, setLanguage] = useState<Language>("en");
  const [atmosphere, setAtmosphere] = useState(AI);
  const [custom, setCustom] = useState("");
  const [text, setText] = useState("");
  const pageCount = splitPoem(text).length;

  const mutation = useMutation({
    mutationFn: (withAi: boolean) =>
      create({
        data: { title, language, text, atmosphere: atmosphere === AI ? "" : atmosphere === "custom" ? custom.trim() : atmosphere },
      }).then((r) => ({ ...r, withAi })),
    onSuccess: async ({ id, withAi }) => {
      await navigate({ to: "/studio/notebook/$id", params: { id }, search: withAi ? { auto: true } : {} });
    },
    onError: (e) => toast.error(e.message),
  });
  const ready = title.trim().length > 0 && pageCount > 0 && !mutation.isPending;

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
                <SelectItem value={AI}>Let AI suggest it</SelectItem>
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
            onChange={(e) => setText(e.target.value)}
            dir={language === "ar" ? "rtl" : "ltr"}
            lang={language}
            rows={18}
            className="font-serif text-lg leading-relaxed"
            placeholder="Paste the complete poem here. Leave an empty line between stanzas."
          />
          <p className="text-sm text-muted-foreground" data-testid="page-estimate">
            {pageCount === 0
              ? "The poem will be divided into balanced pages, keeping stanzas together."
              : `This poem will fill ${pageCount} poetry ${pageCount === 1 ? "page" : "pages"}, each followed by its illustration.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button size="lg" className="rounded-full" disabled={!ready} onClick={() => mutation.mutate(true)}>
            <Sparkles className="size-5" /> Create with AI design & illustrations
          </Button>
          <Button size="lg" variant="outline" className="rounded-full" disabled={!ready} onClick={() => mutation.mutate(false)}>
            Create and design it myself
          </Button>
        </div>
      </div>
    </div>
  );
}
