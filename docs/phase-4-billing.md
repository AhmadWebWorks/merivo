# Merivo Phase 4 — plans and Paddle billing

## Decisions
- Free: up to 100 products and 2 workspace users (owner included).
- Premium: monthly recurring subscription; removes the Free product and user caps.
- Paddle is the billing provider.
- Workspace roles remain separate from plan entitlements. Only the workspace owner can start/manage billing. Existing owner/admin/member data permissions continue to govern workspace operations.

## Database foundation
- `workspace_subscriptions` stores the server-side plan and Paddle subscription mirror.
- `billing_webhook_events` stores event IDs for idempotent webhook processing.
- Database triggers enforce the Free product and user limits, including concurrent inserts.
- Client sessions can read their workspace subscription but cannot write subscription state or webhook records.

## Supabase Edge Function secrets
Set these in Supabase Dashboard → Project Settings → Edge Functions → Secrets (or the Edge Functions secrets page):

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

## Security model
- Checkout requires a valid Supabase user and an owner membership.
- Paddle API credentials stay in Supabase Edge Function secrets; the browser never receives them.
- The webhook verifies `Paddle-Signature` against the unmodified request body before parsing or writing data.
- Duplicate event IDs are ignored after successful processing.
- The webhook is the source of truth for Premium activation and lifecycle changes. A browser redirect never upgrades an account.
- Premium access is treated as active only for `active` or `trialing` provider statuses. Past-due, paused, and canceled subscriptions do not bypass Free limits.

## Current boundary
The monthly price amount, Paddle product/price, seller approval, and live credentials must be configured in the Paddle account. No live payment has been enabled by this code.
