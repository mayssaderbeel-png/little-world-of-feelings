import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { ArrowLeft, ImagePlus, Save, Send, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  LANGUAGES,
  fontsFor,
  type Language,
  type NotebookWithPages,
  type Theme,
} from "@/lib/notebook-types";
import {
  saveNotebook,
  setNotebookPublished,
  uploadIllustration,
} from "@/lib/studio.functions";

type Props = {
  initial: NotebookWithPages;
  initialUrls: Record<string, string>;
  autoStart?: boolean;
  onAutoStarted?: () => void;
};

function readDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("Could not read this image.")));
    reader.addEventListener("error", () => reject(new Error("Could not read this image.")));
    reader.readAsDataURL(file);
  });
}

export function StudioEditor({ initial, initialUrls, autoStart = false, onAutoStarted }: Props) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const save = useServerFn(saveNotebook);
  const publish = useServerFn(setNotebookPublished);
  const upload = useServerFn(uploadIllustration);
  const [notebook, setNotebook] = useState<NotebookWithPages>(() => structuredClone(initial));
  const [urls, setUrls] = useState<Record<string, string>>({ ...initialUrls });
  const [busyImage, setBusyImage] = useState<string | null>(null);

  useEffect(() => {
    if (autoStart) onAutoStarted?.();
  }, [autoStart, onAutoStarted]);

  const update = (patch: Partial<NotebookWithPages>) =>
    setNotebook((current) => ({ ...current, ...patch }));
  const updateTheme = (patch: Partial<Theme>) =>
    setNotebook((current) => ({ ...current, theme: { ...current.theme, ...patch } }));
  const updatePage = (id: string, patch: Partial<NotebookWithPages["pages"][number]>) =>
    setNotebook((current) => ({
      ...current,
      pages: current.pages.map((page) => page.id === id ? { ...page, ...patch } : page),
    }));

  const saveMutation = useMutation({
    mutationFn: () => save({
      data: {
        id: notebook.id,
        title: notebook.title,
        subtitle: notebook.subtitle,
        language: notebook.language,
        atmosphere: notebook.atmosphere,
        finalText: notebook.finalText,
        coverPrompt: notebook.coverPrompt,
        coverImagePath: notebook.coverImagePath,
        theme: notebook.theme,
        pages: notebook.pages,
      },
    }),
    onSuccess: async () => {
      toast.success("Your notebook has been saved.");
      await queryClient.invalidateQueries({ queryKey: ["studio-notebooks"] });
      await queryClient.invalidateQueries({ queryKey: ["library"] });
    },
    onError: (error) => toast.error(error.message),
  });

  const uploadImage = async (file: File, pageId: string | null) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Please choose an image file.");
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      toast.error("Please choose an image smaller than 6 MB.");
      return;
    }
    const target = pageId ?? "cover";
    setBusyImage(target);
    try {
      const dataUrl = await readDataUrl(file);
      const result = await upload({ data: { notebookId: notebook.id, pageId, dataUrl } });
      if (!result.ok) throw new Error(result.error);
      if (pageId) {
        updatePage(pageId, { imagePath: result.path });
      } else {
        update({ coverImagePath: result.path });
      }
      setUrls((current) => ({ ...current, [result.path]: result.url }));
      toast.success("Image added.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not upload the image.");
    } finally {
      setBusyImage(null);
    }
  };

  const publishNotebook = async () => {
    try {
      await saveMutation.mutateAsync();
      await publish({ data: { id: notebook.id, published: true } });
      toast.success("Your notebook is published.");
      await queryClient.invalidateQueries({ queryKey: ["studio-notebooks"] });
      await queryClient.invalidateQueries({ queryKey: ["library"] });
      await navigate({ to: "/studio" });
    } catch (error) {
      if (error instanceof Error) toast.error(error.message);
    }
  };

  const isBusy = saveMutation.isPending || busyImage !== null;
  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/studio" className="mb-3 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" /> Back to your notebooks
          </Link>
          <h1 className="font-display text-3xl italic text-foreground">Design your notebook</h1>
          <p className="text-muted-foreground">Your words stay yours. Make every page feel like you.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" className="rounded-full" disabled={isBusy} onClick={() => saveMutation.mutate()}>
            <Save className="mr-2 size-4" /> Save
          </Button>
          <Button className="rounded-full" disabled={isBusy || !notebook.title.trim()} onClick={publishNotebook}>
            <Send className="mr-2 size-4" /> Save & publish
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
        <section className="space-y-6">
          <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
            <h2 className="mb-4 font-display text-xl italic">The cover</h2>
            <div className="grid gap-5 sm:grid-cols-[180px_1fr]">
              <div className="flex min-h-56 flex-col items-center justify-center rounded-2xl border border-border p-3" style={{ background: notebook.theme.coverColor, color: notebook.theme.coverTextColor }}>
                {notebook.coverImagePath && urls[notebook.coverImagePath] ? (
                  <img src={urls[notebook.coverImagePath]} alt="Notebook cover" className="mb-3 max-h-24 max-w-full rounded-lg object-cover" />
                ) : <span className="mb-3 text-3xl">♡</span>}
                <span className="text-center font-display text-xl italic">{notebook.title || "Your title"}</span>
                {notebook.subtitle && <span className="mt-2 text-center text-sm">{notebook.subtitle}</span>}
              </div>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="book-title">Title</Label>
                  <Input id="book-title" value={notebook.title} maxLength={200} onChange={(e) => update({ title: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="book-subtitle">Subtitle</Label>
                  <Input id="book-subtitle" value={notebook.subtitle} maxLength={300} onChange={(e) => update({ subtitle: e.target.value })} />
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-border px-4 py-2 text-sm hover:bg-muted">
                  <ImagePlus className="size-4" />
                  {busyImage === "cover" ? "Uploading…" : "Upload cover photo"}
                  <input type="file" accept="image/*" className="hidden" disabled={isBusy} onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void uploadImage(file, null);
                    e.currentTarget.value = "";
                  }} />
                </label>
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-card p-5 shadow-soft sm:p-6">
            <h2 className="mb-4 font-display text-xl italic">Your poem pages</h2>
            <div className="space-y-5">
              {notebook.pages.map((page, index) => (
                <div key={page.id} className="rounded-2xl border border-border bg-background/70 p-4">
                  <div className="mb-3 flex items-center justify-between gap-3">
                    <h3 className="font-medium">{page.kind === "poem" ? `Page ${index + 1} · Writing` : `Page ${index + 1} · Photo`}</h3>
                    {page.kind === "illustration" && (
                      <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-primary">
                        <ImagePlus className="size-4" />
                        {busyImage === page.id ? "Uploading…" : "Choose photo"}
                        <input type="file" accept="image/*" className="hidden" disabled={isBusy} onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) void uploadImage(file, page.id);
                          e.currentTarget.value = "";
                        }} />
                      </label>
                    )}
                  </div>
                  {page.kind === "poem" ? (
                    <Textarea
                      value={page.body}
                      onChange={(e) => updatePage(page.id, { body: e.target.value })}
                      rows={Math.min(16, Math.max(5, page.body.split("\n").length + 2))}
                      dir={notebook.language === "ar" ? "rtl" : "auto"}
                      className="font-serif text-lg leading-relaxed"
                    />
                  ) : (
                    <div className="grid min-h-40 place-items-center overflow-hidden rounded-xl border border-dashed border-border bg-muted/30">
                      {page.imagePath && urls[page.imagePath] ? (
                        <img src={urls[page.imagePath]} alt="" className="max-h-72 w-full object-contain" />
                      ) : <p className="px-4 text-center text-sm text-muted-foreground">Upload your own photo for this page. If you leave it empty, the page stays softly decorated.</p>}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className="space-y-6">
          <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
            <h2 className="mb-4 font-display text-xl italic">Notebook settings</h2>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="book-language">Language</Label>
                <select id="book-language" value={notebook.language} onChange={(e) => update({ language: LANGUAGES.find((item) => item.value === e.target.value)?.value ?? notebook.language })} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                  {LANGUAGES.map((language) => <option key={language.value} value={language.value}>{language.label}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="book-atmosphere">Atmosphere</Label>
                <Input id="book-atmosphere" value={notebook.atmosphere} onChange={(e) => update({ atmosphere: e.target.value })} maxLength={200} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="book-final">Last page message</Label>
                <Input id="book-final" value={notebook.finalText} onChange={(e) => update({ finalText: e.target.value })} maxLength={2000} />
              </div>
            </div>
          </div>

          <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
            <h2 className="mb-4 font-display text-xl italic">Colors & typography</h2>
            <div className="grid grid-cols-2 gap-4">
              {([
                ["coverColor", "Cover"],
                ["coverColor2", "Cover detail"],
                ["coverTextColor", "Cover text"],
                ["pageColor", "Pages"],
                ["textColor", "Poem text"],
                ["accentColor", "Decorations"],
              ] as const).map(([key, label]) => (
                <label key={key} className="space-y-2 text-sm">
                  <span className="block text-muted-foreground">{label}</span>
                  <input type="color" value={notebook.theme[key]} onChange={(e) => updateTheme({ [key]: e.target.value })} className="h-10 w-full cursor-pointer rounded-lg border border-border bg-background p-1" />
                </label>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              <Label htmlFor="book-font-size">Poem text size</Label>
              <input id="book-font-size" type="range" min="2" max="8" step="0.2" value={notebook.theme.fontSize} onChange={(e) => updateTheme({ fontSize: Number(e.target.value) })} className="w-full" />
            </div>
            <div className="mt-4 space-y-2">
              <Label htmlFor="book-align">Text alignment</Label>
              <select id="book-align" value={notebook.theme.align} onChange={(e) => updateTheme({ align: e.target.value === "start" ? "start" : "center" })} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                <option value="center">Centered</option>
                <option value="start">Start</option>
              </select>
            </div>
            <div className="mt-4 space-y-2">
              <Label htmlFor="book-body-font">Poem font</Label>
              <select id="book-body-font" value={notebook.theme.bodyFont} onChange={(e) => updateTheme({ bodyFont: e.target.value })} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                {fontsFor(notebook.language, "body").map(([key, font]) => <option key={key} value={key}>{font.label}</option>)}
              </select>
            </div>
            <div className="mt-4 space-y-2">
              <Label htmlFor="book-title-font">Cover title font</Label>
              <select id="book-title-font" value={notebook.theme.titleFont} onChange={(e) => updateTheme({ titleFont: e.target.value })} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                {fontsFor(notebook.language, "title").map(([key, font]) => <option key={key} value={key}>{font.label}</option>)}
              </select>
            </div>
          </div>
          <div className="rounded-3xl border border-border bg-card p-5 shadow-soft">
            <h2 className="mb-2 font-display text-xl italic">A little reminder</h2>
            <p className="text-sm leading-relaxed text-muted-foreground">You choose every photo yourself. No images are generated. Save your changes before publishing your notebook.</p>
            <Button variant="ghost" className="mt-3 rounded-full text-destructive" onClick={() => navigate({ to: "/studio" })}>
              <Trash2 className="mr-2 size-4" /> Leave editor
            </Button>
          </div>
        </aside>
      </div>
    </div>
  );
}
