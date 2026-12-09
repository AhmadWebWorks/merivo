# Merivo Phase 4 — plans and Paddle billing

## Decisions
- Free: up to 100 products and 2 workspace users (owner included).
- Premium: monthly recurring subscription; removes the Free product and user caps.
- Paddle is the billing provider.
- Workspace roles remain separate from plan entitlements. Only the workspace owner can start/manage billing. Existing owner/admin/member data permissions continue to govern workspace operations.

## Database foundation
- `workspace_subscriptions` stores the server-side plan and Paddle subscription mirror.
- `billing_webhook_events` stores event IDs and raw event payloads for idempotent webhook processing.
- Database triggers enforce the Free product and user limits, including concurrent inserts.
- Premium entitlements are active only while the subscription status is `active` or `trialing`; `past_due`, `paused`, and `canceled` fail closed to Free limits.
- Client sessions can read their workspace subscription but cannot write subscription state or webhook records.
- Authenticated clients cannot directly write order lines or stock history, and cannot update product stock. These writes use the trusted transactional workflows.

## Webhook processing
- The Edge Function verifies Paddle's signature against the unmodified request body.
- The service-role-only `merivo_process_paddle_subscription_event` database function records and processes each event in one transaction.
- The event row is locked while processing, preventing concurrent duplicate deliveries from applying twice.
- Older events are recorded but ignored when a newer subscription event is already applied.
- Events for a superseded subscription are ignored, except a new `subscription.created` event can replace a canceled, paused, or past-due subscription.
- Processing failures return HTTP 500 so Paddle can retry; successful and ignored events are marked processed.
- Supported lifecycle events: `subscription.created`, `subscription.updated`, and `subscription.canceled`. Unknown events are safely recorded and ignored.

## Supabase Edge Function secrets
Set these in Supabase Dashboard → Project Settings → Edge Functions → Secrets:

- `PADDLE_API_KEY`: Paddle sandbox API key while testing.
- `PADDLE_PREMIUM_MONTHLY_PRICE_ID`: Paddle monthly recurring Premium price ID (starts with `pri_`).
- `PADDLE_WEBHOOK_SECRET`: secret generated for the Paddle notification destination.
- `PADDLE_ENVIRONMENT`: `sandbox` for testing; change to `live` only after Paddle approves the seller account and live credentials are configured.

Supabase provides `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` to Edge Functions.

## Paddle setup
1. Create/verify the Paddle seller account and complete its review.
2. Start in Paddle Sandbox. Create a Premium product and a monthly recurring price.
3. Copy the price ID into `PADDLE_PREMIUM_MONTHLY_PRICE_ID`.
4. Create a notification destination pointing to:
   `https://jldiwfiotdzzubjcfebu.supabase.co/functions/v1/merivo-paddle-webhook`
5. Subscribe to `subscription.created`, `subscription.updated`, and `subscription.canceled`. Copy the destination's endpoint secret into `PADDLE_WEBHOOK_SECRET`.
6. Add the sandbox API key and set `PADDLE_ENVIRONMENT=sandbox`.
7. Test a checkout and lifecycle changes with Paddle's sandbox/simulator before switching to live.

## Security and entitlement model
- Checkout requires a valid Supabase user and an owner membership.
- Paddle API credentials stay in Supabase Edge Function secrets; the browser never receives them.
- Database RLS enforces workspace membership for tenant data and owner/admin roles for restricted category, deletion, and workspace-settings actions.
- Transactional order lines and stock movement history are read-only to authenticated clients; atomic database functions perform the writes.
- Product stock cannot be directly updated by authenticated clients; stock changes use the inventory/order transaction functions.
- Product and member caps are enforced inside database triggers, not only in the UI.
- Only the owner can start checkout. Subscription rows are readable by workspace members but writable only by trusted server-side code.
