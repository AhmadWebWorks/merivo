import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});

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
  if (authError || !user) return json({ error: "Please sign in again." }, 401);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: ownerMembership, error: ownerError } = await admin
    .from("workspace_memberships")
    .select("workspace_id,role")
    .eq("user_id", user.id)
    .eq("role", "owner")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();
  if (ownerError || !ownerMembership) return json({ error: "Only the workspace owner can manage team members." }, 403);

  const workspaceId = ownerMembership.workspace_id;
  const body = await req.json().catch(() => ({}));
  const action = body?.action;

  const [{ data: subscription }, { data: memberships, error: membersError }] = await Promise.all([
    admin.from("workspace_subscriptions").select("plan_key,status").eq("workspace_id", workspaceId).maybeSingle(),
    admin.from("workspace_memberships").select("id,user_id,role,created_at").eq("workspace_id", workspaceId).order("created_at", { ascending: true }),
  ]);
  if (membersError) return json({ error: "Could not load workspace members." }, 500);
  const premium = subscription?.plan_key === "premium" && ["active", "trialing"].includes(subscription.status);
  const memberLimit = premium ? null : 2;

  if (action === "list") {
    const members = await Promise.all((memberships ?? []).map(async (membership) => {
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
    return json({ members, plan: premium ? "premium" : "free", member_limit: memberLimit });
  }

  if (action === "add") {
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return json({ error: "Enter a valid email address." }, 400);
    if ((memberships ?? []).some((item) => item.role === "owner" && item.user_id === user.id)) {
      let foundUser: { id: string; email?: string; email_confirmed_at?: string | null } | null = null;
      for (let page = 1; page <= 100; page += 1) {
        const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
        if (error) return json({ error: "Could not look up that Merivo account." }, 502);
        foundUser = data.users.find((candidate) => candidate.email?.toLowerCase() === email) ?? null;
        if (foundUser || data.users.length < 1000) break;
      }
      if (!foundUser) return json({ error: "No Merivo account exists with that email. The person must register and verify their email first." }, 404);
      if (!foundUser.email_confirmed_at) return json({ error: "That account must verify its email before joining a workspace." }, 409);
      if (foundUser.id === user.id) return json({ error: "You are already the workspace owner." }, 409);
      if ((memberships ?? []).some((item) => item.user_id === foundUser!.id)) return json({ error: "That person is already a workspace member." }, 409);
      if (!premium && (memberships ?? []).length >= 2) return json({ error: "Free plan allows 2 workspace users, including the owner." }, 409);
      const { error } = await admin.from("workspace_memberships").insert({
        workspace_id: workspaceId,
        user_id: foundUser.id,
        role: "member",
      });
      if (error) {
        if (error.code === "23514") return json({ error: "Free plan allows 2 workspace users, including the owner." }, 409);
        return json({ error: "The account could not be added. Please try again." }, 500);
      }
      return json({ success: true });
    }
    return json({ error: "Only the workspace owner can add members." }, 403);
  }

  if (action === "remove") {
    const memberId = typeof body?.user_id === "string" ? body.user_id : "";
    if (!memberId) return json({ error: "Choose a workspace member." }, 400);
    if (memberId === user.id) return json({ error: "The workspace owner cannot remove themselves." }, 409);
    const target = (memberships ?? []).find((item) => item.user_id === memberId);
    if (!target || target.role === "owner") return json({ error: "That workspace member could not be found." }, 404);
    const { error } = await admin.from("workspace_memberships").delete().eq("workspace_id", workspaceId).eq("user_id", memberId);
    if (error) return json({ error: "The member could not be removed. Please try again." }, 500);
    return json({ success: true });
  }

  return json({ error: "Unsupported team action." }, 400);
});
