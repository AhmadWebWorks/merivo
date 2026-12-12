import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const escapeHtml = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
}[char] ?? char));
const sameSecret = (left: string, right: string) => {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let i = 0; i < left.length; i += 1) diff |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return diff === 0;
};

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const dispatchSecret = Deno.env.get("MERIVO_NOTIFICATION_DISPATCH_SECRET")?.trim();
  const suppliedSecret = req.headers.get("x-merivo-dispatch-secret") ?? "";
  if (!dispatchSecret || !sameSecret(dispatchSecret, suppliedSecret)) {
    return json({ error: "Notification dispatcher is not authorized." }, 401);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")?.trim();
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")?.trim();
  const brevoKey = Deno.env.get("BREVO_API_KEY")?.trim();
  const fromEmail = Deno.env.get("MERIVO_NOTIFICATION_FROM_EMAIL")?.trim();
  const fromName = Deno.env.get("MERIVO_NOTIFICATION_FROM_NAME")?.trim() || "Merivo";
  if (!supabaseUrl || !serviceKey || !brevoKey || !fromEmail) {
    return json({ error: "Email delivery is not configured. Set BREVO_API_KEY and MERIVO_NOTIFICATION_FROM_EMAIL." }, 503);
  }

  const admin = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: events, error: queueError } = await admin
    .from("workspace_notification_outbox")
    .select("id,workspace_id,event_type,payload,attempts,workspaces(name,owner_id)")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(25);
  if (queueError) return json({ error: "Could not read notification queue." }, 500);

  let sent = 0;
  let failed = 0;
  for (const event of events ?? []) {
    const workspace = Array.isArray(event.workspaces) ? event.workspaces[0] : event.workspaces;
    const ownerId = workspace?.owner_id;
    const workspaceName = workspace?.name || "your Merivo workspace";
    if (!ownerId) {
      await admin.from("workspace_notification_outbox").update({
        status: "failed", attempts: Number(event.attempts) + 1, last_error: "Workspace owner is unavailable.",
      }).eq("id", event.id);
      failed += 1;
      continue;
    }

    const { data: ownerResult, error: ownerError } = await admin.auth.admin.getUserById(ownerId);
    const recipient = ownerResult?.user?.email;
    if (ownerError || !recipient) {
      await admin.from("workspace_notification_outbox").update({
        status: Number(event.attempts) + 1 >= 5 ? "failed" : "pending",
        attempts: Number(event.attempts) + 1,
        last_error: "Workspace owner email is unavailable.",
      }).eq("id", event.id);
      failed += 1;
      continue;
    }

    const payload = event.payload ?? {};
    const isOrder = event.event_type === "new_order";
    const subject = isOrder
      ? `New order ${payload.order_number ?? ""} · ${workspaceName}`
      : `Low stock alert · ${workspaceName}`;
    const title = isOrder ? "A new order has been placed" : "Inventory needs attention";
    const detail = isOrder
      ? `<p><strong>Order:</strong> ${escapeHtml(payload.order_number)}</p><p><strong>Customer:</strong> ${escapeHtml(payload.customer || "Walk-in customer")}</p><p><strong>Channel:</strong> ${escapeHtml(payload.channel)}</p><p><strong>Total:</strong> ${escapeHtml(payload.amount)}</p>`
      : `<p><strong>Product:</strong> ${escapeHtml(payload.product_name)}</p><p><strong>SKU:</strong> ${escapeHtml(payload.sku || "—")}</p><p><strong>Available stock:</strong> ${escapeHtml(payload.stock)}</p><p><strong>Reorder threshold:</strong> ${escapeHtml(payload.reorder_level)}</p>`;
    const htmlContent = `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:32px;color:#172033"><p style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#667085">MERIVO · BUSINESS NOTIFICATION</p><h1 style="font-size:24px">${escapeHtml(title)}</h1><p>Your workspace <strong>${escapeHtml(workspaceName)}</strong> has a new update.</p>${detail}<p style="margin-top:28px"><a href="https://merivo-pw21.vercel.app/workspace" style="display:inline-block;background:#273a8a;color:#fff;text-decoration:none;padding:12px 20px;border-radius:8px">Open workspace</a></p></div>`;

    try {
      const response = await fetch("https://api.brevo.com/v3/smtp/email", {
        method: "POST",
        headers: { "api-key": brevoKey, "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({
          sender: { name: fromName, email: fromEmail },
          to: [{ email: recipient }],
          subject,
          htmlContent,
          tags: ["merivo-workspace-notification", event.event_type],
        }),
      });
      if (!response.ok) {
        const responseText = (await response.text()).slice(0, 500);
        throw new Error(`Brevo returned ${response.status}: ${responseText}`);
      }
      await admin.from("workspace_notification_outbox").update({
        status: "sent", sent_at: new Date().toISOString(), attempts: Number(event.attempts) + 1, last_error: null,
      }).eq("id", event.id);
      sent += 1;
    } catch (error) {
      const message = error instanceof Error ? error.message.slice(0, 500) : "Email delivery failed.";
      await admin.from("workspace_notification_outbox").update({
        status: Number(event.attempts) + 1 >= 5 ? "failed" : "pending",
        attempts: Number(event.attempts) + 1,
        last_error: message,
      }).eq("id", event.id);
      failed += 1;
    }
  }

  return json({ processed: (events ?? []).length, sent, failed });
});
