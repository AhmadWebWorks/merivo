import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});

const validEmail = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Team management is not configured." }, 500);

  const authorization = req.headers.get("Authorization");
  if (!authorization) return json({ error: "Authentication required." }, 401);
  const auth = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await auth.auth.getUser();
  if (authError || !user || !user.email) return json({ error: "Please sign in again." }, 401);

  const mailAuth = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const body = await req.json().catch(() => ({}));
  const action = body?.action;
  const { data: ownMemberships, error: ownMembershipError } = await admin
    .from("workspace_memberships")
    .select("workspace_id,role,created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });
  if (ownMembershipError) return json({ error: "Could not load workspace access." }, 500);

  const activeMembership = ownMemberships?.[0] ?? null;
  const ownerMembership = activeMembership?.role === "owner" ? activeMembership : null;

  if (action === "list") {
    let members: unknown[] = [];
    let outgoingInvitations: unknown[] = [];
    let pendingCount = 0;
    let plan = "free";
    let memberLimit: number | null = 1;
    if (ownerMembership) {
      const [{ data: subscription }, { data: memberships, error: membersError }] = await Promise.all([
        admin.from("workspace_subscriptions").select("plan_key,status").eq("workspace_id", ownerMembership.workspace_id).maybeSingle(),
        admin.from("workspace_memberships").select("id,user_id,role,created_at").eq("workspace_id", ownerMembership.workspace_id).order("created_at", { ascending: true }),
      ]);
      if (membersError) return json({ error: "Could not load workspace members." }, 500);
      const premium = subscription?.plan_key === "premium" && ["active", "trialing"].includes(subscription.status);
      plan = premium ? "premium" : "free";
      memberLimit = premium ? 5 : 1;
      const { data: pending, error: pendingError } = await admin.from("workspace_invitations")
        .select("id,email,created_at,expires_at")
        .eq("workspace_id", ownerMembership.workspace_id)
        .eq("status", "pending")
        .gt("expires_at", new Date().toISOString())
        .order("created_at", { ascending: false });
      if (pendingError) return json({ error: "Could not load pending invitations." }, 500);
      outgoingInvitations = pending ?? [];
      pendingCount = outgoingInvitations.length;
      members = await Promise.all((memberships ?? []).map(async (membership) => {
        const [{ data: profile }, { data: authUser }] = await Promise.all([
          admin.from("profiles").select("full_name").eq("id", membership.user_id).maybeSingle(),
          admin.auth.admin.getUserById(membership.user_id),
        ]);
        return {
          id: membership.id,
          user_id: membership.user_id,
          role: membership.role,
          created_at: membership.created_at,
          full_name: profile?.full_name || authUser?.user?.user_metadata?.full_name || "Workspace member",
          email: authUser?.user?.email ?? "",
        };
      }));
    }

    const { data: invitations, error: invitationError } = await admin
      .from("workspace_invitations")
      .select("id,workspace_id,email,created_at,expires_at,status,workspaces(name)")
      .eq("email", user.email.toLowerCase())
      .eq("status", "pending")
      .gt("expires_at", new Date().toISOString())
      .order("created_at", { ascending: false });
    if (invitationError) return json({ error: "Could not load invitations." }, 500);
    return json({ members, plan, member_limit: memberLimit, is_owner: !!ownerMembership, invitations: invitations ?? [], outgoing_invitations: outgoingInvitations, pending_count: pendingCount });
  }

  if (action === "invite") {
    if (!ownerMembership) return json({ error: "Only the workspace owner can invite team members." }, 403);
    const { data: subscription, error: subscriptionError } = await admin
      .from("workspace_subscriptions")
      .select("plan_key,status")
      .eq("workspace_id", ownerMembership.workspace_id)
      .maybeSingle();
    if (subscriptionError) return json({ error: "Could not verify this workspace plan." }, 500);
    const premium = subscription?.plan_key === "premium" && ["active", "trialing"].includes(subscription.status);
    if (!premium) return json({ error: "Team invitations are available on Premium. Free workspaces are owner-only." }, 403);

    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!validEmail(email)) return json({ error: "Enter a valid email address." }, 400);
    if (email === user.email.toLowerCase()) return json({ error: "You are already the workspace owner." }, 409);

    const { data: memberships, error: membershipLookupError } = await admin
      .from("workspace_memberships")
      .select("user_id")
      .eq("workspace_id", ownerMembership.workspace_id);
    if (membershipLookupError) return json({ error: "Could not check current workspace members." }, 500);

    let foundUser: any = null;
    for (let page = 1; page <= 100; page += 1) {
      const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
      if (error) return json({ error: "Could not look up that email address." }, 502);
      foundUser = data.users.find((candidate) => candidate.email?.toLowerCase() === email) ?? null;
      if (foundUser || data.users.length < 1000) break;
    }
    if (foundUser && (memberships ?? []).some((item) => item.user_id === foundUser.id)) {
      return json({ error: "That person is already a member of this workspace." }, 409);
    }

    const { data: invitationId, error: invitationError } = await admin.rpc("merivo_create_workspace_invitation", {
      p_workspace_id: ownerMembership.workspace_id,
      p_email: email,
      p_invited_by: user.id,
    });
    if (invitationError || !invitationId) {
      if (invitationError?.code === "23514") return json({ error: invitationError.message }, 409);
      if (invitationError?.code === "23505") return json({ error: "An invitation is already pending for this email." }, 409);
      if (invitationError?.code === "42501") return json({ error: "Only the workspace owner can invite members." }, 403);
      return json({ error: "The invitation could not be created. Please try again." }, 500);
    }

    const appRedirect = "https://merivo-pw21.vercel.app/auth/callback?next=/accept-invitation";
    const { data: invitedWorkspace, error: workspaceLookupError } = await admin.from("workspaces")
      .select("name").eq("id", ownerMembership.workspace_id).maybeSingle();
    if (workspaceLookupError || !invitedWorkspace) {
      await admin.from("workspace_invitations").delete().eq("id", invitationId);
      return json({ error: "Could not load the workspace details for this invitation." }, 500);
    }
    let deliveryError: string | null = null;

    if (!foundUser) {
      const { error } = await admin.auth.admin.inviteUserByEmail(email, {
        redirectTo: appRedirect,
        data: {
          merivo_workspace_invitation: invitationId,
          merivo_workspace_name: invitedWorkspace.name,
          merivo_invitation_password_setup: true,
        },
      });
      if (error) deliveryError = error.message;
    } else {
      // Keep the existing account and password intact; attach invitation context so
      // the secure one-time sign-in email can display the correct workspace name.
      const { error: metadataError } = await admin.auth.admin.updateUserById(foundUser.id, {
        user_metadata: {
          ...(foundUser.user_metadata ?? {}),
          merivo_workspace_invitation: invitationId,
          merivo_workspace_name: invitedWorkspace.name,
          merivo_invitation_password_setup: false,
        },
      });
      if (metadataError) deliveryError = metadataError.message;
      if (!deliveryError && !foundUser.email_confirmed_at) {
        const { error } = await mailAuth.auth.resend({
          type: "signup",
          email,
          options: { emailRedirectTo: appRedirect },
        });
        if (error) deliveryError = error.message;
      } else if (!deliveryError) {
        const { error } = await mailAuth.auth.signInWithOtp({
          email,
          options: { shouldCreateUser: false, emailRedirectTo: appRedirect },
        });
        if (error) deliveryError = error.message;
      }
    }

    if (deliveryError) {
      await admin.from("workspace_invitations").delete().eq("id", invitationId);
      return json({ error: "We couldn't send the invitation email. Check the email settings and try again." }, 502);
    }
    return json({ success: true, invitation_id: invitationId, existing_account: !!foundUser });
  }

  if (action === "accept") {
    const invitationId = typeof body?.invitation_id === "string" ? body.invitation_id : "";
    if (!invitationId) return json({ error: "Choose an invitation." }, 400);
    const { data: invitation, error } = await admin.from("workspace_invitations")
      .select("id,workspace_id,email,expires_at,status")
      .eq("id", invitationId)
      .eq("email", user.email.toLowerCase())
      .eq("status", "pending")
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();
    if (error || !invitation) return json({ error: "This invitation is invalid or has expired." }, 404);

    const { error: membershipError } = await admin.from("workspace_memberships").insert({
      workspace_id: invitation.workspace_id,
      user_id: user.id,
      role: "member",
    });
    if (membershipError && membershipError.code !== "23505") {
      if (membershipError.code === "23514") return json({ error: "This workspace has reached its Free-plan member limit." }, 409);
      return json({ error: "Could not join this workspace. Please try again." }, 500);
    }
    const { data: accepted, error: acceptUpdateError } = await admin.from("workspace_invitations")
      .update({ status: "accepted", accepted_at: new Date().toISOString() })
      .eq("id", invitation.id).eq("status", "pending").select("id").maybeSingle();
    if (acceptUpdateError || !accepted) return json({ error: "Your workspace membership was created, but the invitation status could not be updated. Contact the workspace owner." }, 500);
    return json({ success: true, workspace_id: invitation.workspace_id });
  }

  if (action === "cancel") {
    if (!ownerMembership) return json({ error: "Only the workspace owner can cancel invitations." }, 403);
    const invitationId = typeof body?.invitation_id === "string" ? body.invitation_id : "";
    if (!invitationId) return json({ error: "Choose an invitation." }, 400);
    const { data: cancelled, error } = await admin.from("workspace_invitations")
      .update({ status: "cancelled" })
      .eq("id", invitationId)
      .eq("workspace_id", ownerMembership.workspace_id)
      .eq("status", "pending")
      .select("id")
      .maybeSingle();
    if (error || !cancelled) return json({ error: "That pending invitation could not be cancelled." }, 404);
    return json({ success: true });
  }

  if (action === "remove") {
    if (!ownerMembership) return json({ error: "Only the workspace owner can remove members." }, 403);
    const memberId = typeof body?.user_id === "string" ? body.user_id : "";
    if (!memberId) return json({ error: "Choose a workspace member." }, 400);
    if (memberId === user.id) return json({ error: "The workspace owner cannot remove themselves." }, 409);
    const { data: target } = await admin.from("workspace_memberships").select("user_id,role")
      .eq("workspace_id", ownerMembership.workspace_id).eq("user_id", memberId).maybeSingle();
    if (!target || target.role === "owner") return json({ error: "That workspace member could not be found." }, 404);
    const { error } = await admin.from("workspace_memberships").delete()
      .eq("workspace_id", ownerMembership.workspace_id).eq("user_id", memberId);
    if (error) return json({ error: "The member could not be removed. Please try again." }, 500);
    return json({ success: true });
  }

  return json({ error: "Unsupported team action." }, 400);
});
