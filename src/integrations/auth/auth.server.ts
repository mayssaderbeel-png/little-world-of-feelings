import { createAuthServer } from "@lovable.dev/lovable-auth-js/server";

// Reuse one auth server instance for session reads and the /api/auth routes.
const auth = createAuthServer({ setup: "lovable-auth" });

export function getAuth() {
  return auth;
}
