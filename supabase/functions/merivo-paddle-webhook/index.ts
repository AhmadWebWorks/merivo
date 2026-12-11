import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });

function constantTimeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let i = 0; i < a.length; i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch === 0;
}

async function verifyPaddleSignature(rawBody: string, header: string, secret: string) {
  const parts = Object.fromEntries(header.split(";").map((part) => {
    const index = part.indexOf("=");
    return index < 0 ? [part, ""] : [part.slice(0, index), part.slice(index + 1)];
  }));
  const timestamp = parts.ts;
  const signatures = header.split(";").filter((part) => part.startsWith("h1=")).map((part) => part.slice(3));
  if (!timestamp || !signatures.length || !/^\d+$/.test(timestamp)) return false;
  if (Math.abs(Date.now() / 1000 - Number(timestamp)) > 5) return false;

  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signed = `${timestamp}:${rawBody}`;
  const digest = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(signed));
  const expected = [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
  return signatures.some((signature) => constantTimeEqual(signature, expected));
}

function asIsoDate(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const secret = Deno.env.get("PADDLE_WEBHOOK_SECRET");
  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!secret || !url || !serviceKey) return json({ error: "Webhook is not configured." }, 500);

  const rawBody = await req.text();
  const signature = req.headers.get("Paddle-Signature") ?? "";
  if (!(await verifyPaddleSignature(rawBody, signature, secret))) {
    return json({ error: "Invalid webhook signature." }, 401);
  }

  let event: any;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return json({ error: "Invalid JSON payload." }, 400);
  }

  const occurredAt = asIsoDate(event?.occurred_at);
  if (!event?.event_id || !event?.event_type || !event?.data || !occurredAt) {
    return json({ error: "Malformed Paddle event." }, 400);
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const handled = ["subscription.created", "subscription.updated", "subscription.canceled"];
  let workspaceId: string | null = null;
  let subscriptionId: string | null = null;
  let status: string | null = null;
  let customerId: string | null = null;
  let priceId: string | null = null;
  let periodStart: string | null = null;
  let periodEnd: string | null = null;
  let cancelAtPeriodEnd: boolean | null = null;
  let canceledAt: string | null = null;

  if (handled.includes(event.event_type)) {
    const subscription = event.data;
    subscriptionId = typeof subscription.id === "string" ? subscription.id : null;
    if (!subscriptionId) return json({ error: "Subscription ID missing." }, 400);

    workspaceId = typeof subscription.custom_data?.workspace_id === "string"
      ? subscription.custom_data.workspace_id
      : null;

    if (!workspaceId) {
      const { data: existing, error: lookupError } = await admin
        .from("workspace_subscriptions")
        .select("workspace_id")
        .eq("provider_subscription_id", subscriptionId)
        .maybeSingle();
      if (lookupError) {
        console.error("Could not resolve subscription workspace", lookupError);
        return json({ error: "Subscription mapping lookup failed." }, 500);
      }
      workspaceId = existing?.workspace_id ?? null;
    }
    if (!workspaceId) return json({ error: "Workspace mapping not found." }, 500);

    const providerStatus = event.event_type === "subscription.canceled"
      ? "canceled"
      : subscription.status;
    const allowedStatuses = ["trialing", "active", "past_due", "paused", "canceled"];
    status = allowedStatuses.includes(providerStatus) ? providerStatus : "past_due";

    const firstItem = subscription.items?.[0];
    customerId = typeof subscription.customer_id === "string" ? subscription.customer_id : null;
    priceId = typeof firstItem?.price?.id === "string" ? firstItem.price.id : null;
    periodStart = asIsoDate(subscription.current_billing_period?.starts_at);
    periodEnd = asIsoDate(subscription.current_billing_period?.ends_at);
    cancelAtPeriodEnd = subscription.scheduled_change?.action === "cancel";
    canceledAt = asIsoDate(subscription.canceled_at);
  }

  const { data, error } = await admin.rpc("merivo_process_paddle_subscription_event", {
    p_event_id: event.event_id,
    p_event_type: event.event_type,
    p_occurred_at: occurredAt,
    p_payload: event,
    p_workspace_id: workspaceId,
    p_subscription_id: subscriptionId,
    p_status: status,
    p_customer_id: customerId,
    p_price_id: priceId,
    p_period_start: periodStart,
    p_period_end: periodEnd,
    p_cancel_at_period_end: cancelAtPeriodEnd,
    p_canceled_at: canceledAt,
  });

  if (error) {
    console.error("Paddle event processing failed", error);
    return json({ error: "Webhook processing failed. Paddle may safely retry this event." }, 500);
  }

  return json(data ?? { received: true });
});
