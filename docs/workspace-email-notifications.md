# Merivo workspace email notifications

## What is implemented

- A database trigger queues an email event whenever an order is created, including walk-in orders.
- A database trigger queues a low-stock email when stock crosses from above a product's configured reorder level to at/below it.
- The queue is private to the Supabase service role.
- The deployed `merivo-notifications` Edge Function sends queued events to the workspace owner's confirmed Auth email using Brevo.
- Failed delivery is retried on subsequent dispatches and marked failed after five attempts.

## One-time Supabase configuration required

The Edge Function is deployed, but email delivery remains disabled until the Brevo sender credentials and webhook authentication secret are configured. Do not commit these values or paste them into GitHub.

1. In Supabase Dashboard → Project Settings → Edge Functions → Secrets, add:
   - `BREVO_API_KEY`: a Brevo transactional email API key.
   - `MERIVO_NOTIFICATION_FROM_EMAIL`: a sender address verified in Brevo (do not use an unverified forwarder).
   - `MERIVO_NOTIFICATION_FROM_NAME`: optional; defaults to `Merivo`.
   - `MERIVO_NOTIFICATION_DISPATCH_SECRET`: a newly generated high-entropy random secret.
2. In Supabase Dashboard → Database → Webhooks, create an `INSERT` webhook for `public.workspace_notification_outbox`.
   - URL: `https://jldiwfiotdzzubjcfebu.supabase.co/functions/v1/merivo-notifications`
   - Method: `POST`
   - Add request header `x-merivo-dispatch-secret` with the exact same value as `MERIVO_NOTIFICATION_DISPATCH_SECRET`.
   - Send the row payload. The Edge Function deliberately ignores the webhook body and reads pending rows using the service role.
3. Save the webhook and send a test event. A new order or a stock-level threshold crossing should enqueue an event and trigger the dispatcher.

## Verification

Check `public.workspace_notification_outbox` using an authorized database session:

- `status = 'pending'`: waiting for delivery / retry.
- `status = 'sent'`: Brevo accepted the email.
- `status = 'failed'`: five attempts were exhausted or the workspace owner address is unavailable.
- `last_error` contains a bounded diagnostic message for failures.

The webhook header is a secret. Never expose it in frontend code, public documentation, client-side requests, or Git.
