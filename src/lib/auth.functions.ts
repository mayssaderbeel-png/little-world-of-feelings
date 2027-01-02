import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// An invitation can only be redeemed by a verified Supabase identity with the invited email.
export const provisionStudioInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ isInvited: boolean }> => {
    const email = typeof context.claims.email === "string"
      ? context.claims.email.trim().toLowerCase()
      : "";
    if (!email || context.claims.email_verified !== true) {
      return { isInvited: false };
    }

    const { data: invitation, error: invitationError } = await supabaseAdmin
      .from("invitations")
      .select("role, used_at")
      .eq("email", email)
      .maybeSingle();

    if (invitationError) {
      console.error("Could not check studio invitation", invitationError.message);
      throw new Error("Could not verify your studio invitation.");
    }
    if (!invitation) return { isInvited: false };

    const { data: existingRole, error: roleReadError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", invitation.role)
      .maybeSingle();

    if (roleReadError) throw new Error("Could not verify your studio access.");
    if (existingRole) return { isInvited: true };
    if (invitation.used_at) return { isInvited: false };

    const { error: provisionError } = await supabaseAdmin
      .from("user_roles")
      .upsert(
        { user_id: context.userId, role: invitation.role },
        { onConflict: "user_id,role" },
      );

    if (provisionError) {
      console.error("Could not provision invited studio user", provisionError.message);
      throw new Error("Could not prepare your private studio access.");
    }

    await supabaseAdmin
      .from("invitations")
      .update({ used_at: new Date().toISOString() })
      .eq("email", email)
      .is("used_at", null);

    return { isInvited: true };
  });
