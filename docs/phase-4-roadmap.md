# Merivo Phase 4 Roadmap

Last updated: December 11, 2026

## Priority order

### 4A — Backend payment verification and subscription lifecycle
**Status: ON HOLD**
- Verify Paddle webhook delivery and signature handling.
- Confirm a completed checkout activates the correct workspace only through a verified webhook.
- Test renewals, payment failures, cancellation, expiration, duplicate events, and out-of-order events.
- Confirm live Paddle credentials and seller approval before live billing.

Do not spend time on additional checkout redesign or lifecycle tests until the tier boundaries and core app stability work is complete.

### 4B — Enforce tier boundaries
**Status: Implemented in the current change; production verification pending**
- Free: maximum 20 products.
- Free: exactly 1 workspace member (owner only).
- Premium: maximum 100 products.
- Premium: maximum 5 workspace members total, including the owner.
- Enforce product and member caps in Postgres, including invitation seat reservations and concurrent inserts.
- Reflect actual usage and limits in Products, Team, and Billing screens.

### 4C — Premium features
**Status: Implemented in the current change; production verification pending**
1. Advanced Analytics: custom date range selection plus CSV and Excel-compatible export.
2. Invoicing & Sales Reports: detailed order history, invoice issue/due/paid tracking, and customer purchase insights.
3. Printable Order Receipts: a dedicated print layout for delivered orders, with the workspace business name and complete order item details.

Premium routes and export endpoints must independently verify the workspace's active/trialing Premium entitlement.

### 4D — Core app stability and usability
**Status: Foundation implemented; production smoke tests remain**
- Enforce Free product creation at 20 on the server action and in the existing Postgres trigger; keep Premium at 100.
- Hide Free-plan invitation controls and reject Free invitation requests in the Edge Function; the database invitation RPC and member trigger remain authoritative.
- Complete invitation authentication and acceptance so the verified invitee is matched by email, accepts the specific workspace invitation, and receives membership in that workspace.
- Keep authenticated sessions intact when workspace membership lookups fail; do not sign users out for transient lookup errors or missing workspace provisioning.
- Highlight Plan & Billing in the sidebar and remove the sample-demo CTA from the authenticated workspace overview.
- Display the Premium price as $13.99 USD per month before checkout.
- Verify the new reports, invoice tracking, and receipt layouts on desktop and mobile.
- Confirm errors and loading states remain clear and consistent.

### 4E — Security and release readiness
**Status: Remaining**
- Audit workspace isolation and role permissions.
- Verify that no client-side request can bypass plan entitlements.
- Review RLS, database functions, and Edge Function authorization.
- Complete the 4A webhook/lifecycle tests only after 4B–4D are stable.
- Perform a final production smoke test before enabling live billing.

## Test workspace cleanup
- Workspace: Ahmad Electronics.
- Expected membership: owner only.
- The second test account's workspace membership was removed; the separate Merivo login account was retained.
