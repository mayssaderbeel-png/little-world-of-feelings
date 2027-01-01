import { createFileRoute } from "@tanstack/react-router";

const PATH = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/[0-9a-f-]{36}\.(jpg|png|webp)$/;

// Serves the pictures of PUBLISHED notebooks only. Drafts are shown in the studio through signed links.
export const Route = createFileRoute("/api/public/img/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const path = params._splat ?? "";
        const notebookId = PATH.exec(path)?.[1];
        if (!notebookId) return new Response("Not found", { status: 404 });
        const { supabasePublic, supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data: nb } = await supabasePublic.from("notebooks").select("id").eq("id", notebookId).maybeSingle();
        if (!nb) return new Response("Not found", { status: 404 });
        const { data: file, error } = await supabaseAdmin.storage.from("notebook-images").download(path);
        if (error || !file) return new Response("Not found", { status: 404 });
        return new Response(file, {
          headers: {
            "Content-Type": file.type || "image/jpeg",
            "Cache-Control": "public, max-age=86400",
          },
        });
      },
    },
  },
});
