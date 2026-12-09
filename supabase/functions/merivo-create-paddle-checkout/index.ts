import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const apiKey = Deno.env.get("PADDLE_API_KEY");
  const priceId = Deno.env.get("PADDLE_PREMIUM_MONTHLY_PRICE_ID");
  const environment = Deno.env.get("PADDLE_ENVIRONMENT") ?? "sandbox";

  if (!supabaseUrl || !anonKey || !serviceKey) return json({ error: "Supabase function configuration is incomplete." }, 500);
  if (!apiKey || !priceId) return json({ error: "Paddle billing is not configured yet. Please contact the workspace owner." }, 503);
  if (!["sandbox", "live"].includes(environment)) return json({ error: "Invalid Paddle environment." }, 500);

  const authorization = req.headers.get("Authorization");
  if (!authorization) return json({ error: "Authentication required." }, 401);

  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user }, error: authError } = await authClient.auth.getUser();
  if (authError || !user) return json({ error: "Please sign in again." }, 401);

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: membership, error: membershipError } = await admin
    .from("workspace_memberships")
    .select("workspace_id, role")
    .eq("user_id", user.id)
    .eq("role", "owner")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (membershipError || !membership) return json({ error: "Only the workspace owner can manage billing." }, 403);

  const { data: current } = await admin
    .from("workspace_subscriptions")
    .select("plan_key,status")
    .eq("workspace_id", membership.workspace_id)
    .maybeSingle();

  if (current?.plan_key === "premium" && ["active", "trialing"].includes(current.status)) {
    return json({ error: "This workspace already has an active Premium subscription." }, 409);
  }

  const baseUrl = environment === "live" ? "https://api.paddle.com" : "https://sandbox-api.paddle.com";
  const response = await fetch(`${baseUrl}/transactions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      items: [{ price_id: priceId, quantity: 1 }],
      collection_mode: "automatic",
      custom_data: {
        workspace_id: membership.workspace_id,
        user_id: user.id,
        product: "merivo",
        plan: "premium",
        interval: "month",
      },
    }),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    console.error("Paddle transaction creation failed", response.status, result);
    return json({ error: "Paddle could not start checkout. Please try again later." }, 502);
  }

  const checkoutUrl = result?.data?.checkout?.url;
  if (typeof checkoutUrl !== "string" || !checkoutUrl.startsWith("https://")) {
    console.error("Paddle transaction response did not include a checkout URL");
    return json({ error: "Paddle did not return a valid checkout link." }, 502);
  }

  return json({ checkout_url: checkoutUrl });
});
