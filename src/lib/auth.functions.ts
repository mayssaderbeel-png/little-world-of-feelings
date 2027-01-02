import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

// Only verified identities can receive a role. The site owner's verified email is
// permanently allowlisted; other users must redeem a one-time invitation.
export const provisionStudioInvitation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ isInvited: boolean }> => {
    // Supabase access tokens do not consistently include email_verified as a JWT claim.
    // Verify the account through the trusted Auth Admin API instead.
    const { data: authUser, error: authUserError } = await supabaseAdmin.auth.admin.getUserById(context.userId);
    if (authUserError || !authUser.user) {
      console.error("Could not verify studio account", authUserError?.message);
      throw new Error("Could not verify your Google account.");
    }
    const email = typeof authUser.user.email === "string"
      ? authUser.user.email.trim().toLowerCase()
      : "";
    if (!email || !authUser.user.email_confirmed_at) {
      return { isInvited: false };
    }

    const isOwner = email === "mayssaderbeel@gmail.com";
    const { data: invitation, error: invitationError } = await supabaseAdmin
      .from("invitations")
      .select("role, used_at")
      .eq("email", email)
      .maybeSingle();

    if (invitationError) {
      console.error("Could not check studio invitation", invitationError.message);
      throw new Error("Could not verify your studio invitation.");
    }
    if (!isOwner && (!invitation || invitation.used_at)) {
      return { isInvited: false };
    }

    const role = isOwner ? "admin" : invitation!.role;
    const { data: existingRole, error: roleReadError } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", context.userId)
      .eq("role", role)
      .maybeSingle();

    if (roleReadError) throw new Error("Could not verify your studio access.");
    if (existingRole) return { isInvited: true };

    const { error: provisionError } = await supabaseAdmin
      .from("user_roles")
      .upsert(
        { user_id: context.userId, role },
        { onConflict: "user_id,role" },
      );

    if (provisionError) {
      console.error("Could not provision invited studio user", provisionError.message);
      throw new Error("Could not prepare your private studio access.");
    }

    if (invitation && !invitation.used_at) {
      await supabaseAdmin
        .from("invitations")
        .update({ used_at: new Date().toISOString() })
        .eq("email", email)
        .is("used_at", null);
    }

    return { isInvited: true };
  });
