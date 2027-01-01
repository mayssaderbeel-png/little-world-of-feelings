import { APIError, createAuthServer } from "@lovable.dev/lovable-auth-js/server";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Reuse one auth server instance for session reads and the /api/auth routes.
// Only addresses present in the invitations table can enter the private studio.
const auth = createAuthServer({
  setup: "lovable-auth",
  hooks: {
    session: {
      create: {
        before: async ({ user }) => {
          const email = user.email?.trim().toLowerCase();
          if (!email) throw new APIError(403, "not_invited");

          const { data: invitation, error: invitationError } = await supabaseAdmin
            .from("invitations")
            .select("role")
            .eq("email", email)
            .maybeSingle();

          if (invitationError || !invitation) {
            throw new APIError(403, "not_invited");
          }

          const { error: roleError } = await supabaseAdmin
            .from("user_roles")
            .upsert(
              { user_id: user.id, role: invitation.role },
              { onConflict: "user_id,role" },
            );

          if (roleError) {
            console.error("Could not provision the invited user's role", roleError.message);
            throw new Error("Could not prepare your private studio access.");
          }

          await supabaseAdmin
            .from("invitations")
            .update({ used_at: new Date().toISOString() })
            .eq("email", email)
            .is("used_at", null);
        },
      },
    },
  },
});

export function getAuth() {
  return auth;
}
