import { createAuthServer } from "@lovable.dev/lovable-auth-js/server";
import { AUTH_SETUP } from "@/integrations/auth/setup";

// Reuse one auth server instance for session reads and the /api/auth routes.
export const auth = createAuthServer({ setup: AUTH_SETUP });
