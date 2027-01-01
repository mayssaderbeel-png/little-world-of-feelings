import { createFileRoute } from "@tanstack/react-router";
import { auth } from "@/integrations/auth/auth.server";

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: auth.routes(),
  },
});
