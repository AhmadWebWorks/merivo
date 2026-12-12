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
  const fields = header.split(";").map((part) => part.trim()).filter(Boolean);
  const timestamp = fields.find((part) => part.startsWith("ts="))?.slice(3).trim();
  const signatures = fields.filter((part) => part.startsWith("h1=")).map((part) => part.slice(3).trim());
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

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const secret = (Deno.env.get("PADDLE_WEBHOOK_SECRET") ?? Deno.env.get("PADDLE_WEBHOOK_SECRET_KEY"))?.trim();
  const url = Deno.env.get("SUPABASE_URL")?.trim();
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();

  // Never expose secret values. Log and report only the names of missing settings.
  const missing: string[] = [];
  if (!secret) missing.push("PADDLE_WEBHOOK_SECRET (or PADDLE_WEBHOOK_SECRET_KEY)");
  if (!url) missing.push("SUPABASE_URL");
  if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
  if (missing.length) {
    console.error("Paddle webhook configuration missing:", missing.join(", "));
    return json({ error: "Webhook configuration is incomplete.", missing }, 503);
  }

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

  if (!event?.event_id || !event?.event_type || !event?.data) {
    return json({ error: "Malformed Paddle event." }, 400);
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { error: insertError } = await admin.from("billing_webhook_events").upsert({
    event_id: event.event_id,
    event_type: event.event_type,
    occurred_at: event.occurred_at ?? null,
    payload: event,
  }, { onConflict: "event_id", ignoreDuplicates: true });

  if (insertError) {
    console.error("Could not record Paddle event", insertError);
    return json({ error: "Could not record event." }, 500);
  }

  const { data: recorded } = await admin.from("billing_webhook_events")
    .select("processed_at")
    .eq("event_id", event.event_id)
    .maybeSingle();

  if (recorded?.processed_at) return json({ received: true, duplicate: true });

  const handled = ["subscription.created", "subscription.updated", "subscription.canceled"];
  if (!handled.includes(event.event_type)) {
    await admin.from("billing_webhook_events")
      .update({ processed_at: new Date().toISOString(), processing_error: null })
      .eq("event_id", event.event_id);
    return json({ received: true, ignored: true });
  }

  const subscription = event.data;
  const workspaceId = subscription?.custom_data?.workspace_id;
  const subscriptionId = subscription?.id;
  if (!subscriptionId) return json({ error: "Subscription ID missing." }, 400);

  let targetWorkspaceId = workspaceId;
  if (!targetWorkspaceId) {
    const { data: existing } = await admin.from("workspace_subscriptions")
      .select("workspace_id")
      .eq("provider_subscription_id", subscriptionId)
      .maybeSingle();
    targetWorkspaceId = existing?.workspace_id;
  }

  if (!targetWorkspaceId) {
    await admin.from("billing_webhook_events")
      .update({ processing_error: "Workspace could not be resolved from Paddle subscription metadata." })
      .eq("event_id", event.event_id);
    return json({ error: "Workspace mapping not found." }, 500);
  }

  const providerStatus = subscription.status ?? (event.event_type === "subscription.canceled" ? "canceled" : "active");
  const allowedStatuses = ["trialing", "active", "past_due", "paused", "canceled"];
  const status = allowedStatuses.includes(providerStatus) ? providerStatus : "past_due";
  const firstItem = subscription.items?.[0];
  const period = subscription.current_billing_period;
  const scheduledCancel = subscription.scheduled_change?.action === "cancel";

  const { error: updateError } = await admin.from("workspace_subscriptions").upsert({
    workspace_id: targetWorkspaceId,
    plan_key: "premium",
    status,
    billing_provider: "paddle",
    provider_customer_id: subscription.customer_id ?? null,
    provider_subscription_id: subscriptionId,
    provider_price_id: firstItem?.price?.id ?? null,
    billing_interval: "month",
    current_period_start: period?.starts_at ?? null,
    current_period_end: period?.ends_at ?? null,
    cancel_at_period_end: scheduledCancel,
    canceled_at: status === "canceled" ? (subscription.canceled_at ?? new Date().toISOString()) : null,
    last_provider_event_at: event.occurred_at ?? new Date().toISOString(),
  }, { onConflict: "workspace_id" });

  if (updateError) {
    console.error("Could not sync Paddle subscription", updateError);
    await admin.from("billing_webhook_events")
      .update({ processing_error: "Subscription sync failed." })
      .eq("event_id", event.event_id);
    return json({ error: "Subscription sync failed." }, 500);
  }

  await admin.from("billing_webhook_events")
    .update({ processed_at: new Date().toISOString(), processing_error: null })
    .eq("event_id", event.event_id);

  return json({ received: true });
});
