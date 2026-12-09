-- Explicitly deny all client access to raw Paddle webhook payloads.
create policy "No client access to billing webhook events"
  on public.billing_webhook_events
  for all to anon, authenticated
  using (false)
  with check (false);
