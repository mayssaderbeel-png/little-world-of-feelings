// Created by the Lovable Auth integration. Edit to tune SDK options; it is
// only re-created when deleted.
import { createAuthServer, type AuthServer } from "@lovable.dev/lovable-auth-js/server";

import { AUTH_SETUP } from "@/integrations/auth/setup";

let instance: AuthServer | null = null;

export function getAuth(): AuthServer {
  if (!instance) {
    instance = createAuthServer({
      setup: AUTH_SETUP,
      trustRequestOrigin: true,
      errorURL: "/studio",
      hooks: {
        session: {
          create: {
            // Gives the studio role to an invited email the first time it signs in.
            before: async ({ user }) => {
              const email = user.email?.toLowerCase();
              if (!email) return;
              const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
              const { data: invite, error } = await supabaseAdmin
                .from("invitations")
                .select("id, role")
                .eq("email", email)
                .is("used_at", null)
                .maybeSingle();
              if (error) throw new Error(`Could not read invitations: ${error.message}`);
              if (!invite) return;
              const { error: roleError } = await supabaseAdmin
                .from("user_roles")
                .upsert({ user_id: user.id, role: invite.role }, { onConflict: "user_id,role", ignoreDuplicates: true });
              if (roleError) throw new Error(`Could not grant the role: ${roleError.message}`);
              await supabaseAdmin.from("invitations").update({ used_at: new Date().toISOString() }).eq("id", invite.id);
            },
          },
        },
      },
    });
  }
  return instance;
}
