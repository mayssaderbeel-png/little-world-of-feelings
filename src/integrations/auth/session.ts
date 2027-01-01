import { getAuth } from "@/integrations/supabase/auth-factory";

/**
 * Resolve the current session for the root route. On the server the auth
 * adapter safely returns a signed-out session; the browser auth provider
 * hydrates the real session after the page loads.
 */
export async function loadSession() {
  const auth = await getAuth();
  const { data, error } = await auth.getSession();
  if (error) throw error;
  return data.session;
}
