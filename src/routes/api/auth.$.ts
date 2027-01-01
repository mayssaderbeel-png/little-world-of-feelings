import { createFileRoute } from "@tanstack/react-router";
import { getAuth } from "@/integrations/auth/auth.server";

export const Route = createFileRoute("/api/auth/$")(getAuth().routes());
