# Phase 3 — Merivo infrastructure

## Dedicated backend

- Supabase project: `Merivo`
- Project ref: `jldiwfiotdzzubjcfebu`
- Region: `ap-south-1` (Mumbai)
- Project URL: `https://jldiwfiotdzzubjcfebu.supabase.co`
- Vercel project: `merivo-pw21`

This backend is separate from the Ahmad-WebWorks employee portal project. Do not point Merivo at the employee portal database.

## Current database foundation

The first schema is provisioned and RLS-enabled:

- `profiles`: account display information, keyed to Supabase Auth users
- `workspaces`: business identity, currency, timezone and preferences
- `workspace_memberships`: user-to-workspace relationship and role
- `categories`, `products`, `customers`
- `orders`, `order_items`
- `stock_movements`
- `activity_logs`

A new Auth user gets a profile, a workspace and an owner membership through a database trigger. Workspace names are taken from Auth user metadata (`business_name`); display names use `full_name`.

## Tenant isolation and access rules

- Every operational record carries a `workspace_id`.
- RLS is enabled on every public application table.
- Workspace reads and data access require membership.
- Only workspace owners/admins can update workspace settings and manage categories.
- Operational members can read and work with products, customers, orders and stock.
- Only workspace admins can delete products, customers and orders.
- Membership-management writes are not exposed to ordinary clients; invitation flows will be added with a trusted server-side operation.
- Security helper functions live in the non-exposed `private` schema. Public/anonymous execution is revoked.
- Composite foreign keys keep related records inside the same workspace.

## Applied database migrations

The following migrations were applied to the dedicated Supabase project and verified in its migration history:

1. `merivo_multi_tenant_core`
2. `harden_merivo_workspace_foreign_keys`
3. `tighten_merivo_function_and_item_policies`
4. `move_merivo_security_helpers_private`

Supabase security/performance advisor returned no warnings after hardening.

## Environment variables

Vercel has the following public configuration in Development, Preview and Production:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

These are publishable client configuration values, not service-role secrets. RLS is the security boundary. Never add a Supabase secret/service-role key to a `NEXT_PUBLIC_*` variable or browser bundle.

## Authentication implementation branch

The draft PR `phase-3/auth-foundation` adds:

- Pinned `@supabase/ssr@0.12.7` and `@supabase/supabase-js@2.114.0` dependencies.
- Browser and request-scoped server clients using cookie-backed PKCE sessions.
- Next.js 16 `proxy.ts` refresh and route protection for `/workspace`.
- Real email/password sign-up and sign-in; signup requires an email-confirmation round trip.
- Auth callback and email-confirmation landing page.
- Password recovery and password update screens.
- Authenticated `/workspace` reads profile, membership and workspace data through RLS.
- `/dashboard` remains the sample-data demo and is not used as a real user's workspace.

Preview build: READY at `https://merivo-pw21-1dbsw1v0k-ahmadwebworks.vercel.app` (commit `07db529`).

### Required Supabase email verification setting

The production and preview callback URLs have been added by the project owner.

In Supabase Dashboard → Authentication → Providers → Email, enable **Confirm email**. This setting must remain enabled. The signup UI refuses to keep a session returned immediately after signup, and the database bootstrap trigger now provisions a profile/workspace only when `auth.users.email_confirmed_at` becomes non-null.

The trigger runs on signup for already-confirmed users and on the transition from unconfirmed to confirmed. Unverified registrations do not receive a Merivo workspace or membership. Supabase Auth also enforces unique email identities; confirmation proves access to the mailbox. This does not by itself prevent someone from owning multiple separate email addresses.

Do not consider the verification flow fully tested until an actual signup email is received, the link is completed, and the user can then sign in.

## Remaining Phase 3 implementation

1. Add the supported Supabase SSR/client packages and session handling to the Next.js app.
2. Replace the demo-only sign-up/sign-in simulation with real Supabase Auth.
3. Keep the existing sample-data experience available at a clearly labelled Demo route, independent of authentication.
4. Build authenticated workspace data access and map existing TypeScript models to database records.
5. Move all business mutations to validated, tenant-scoped operations; order creation/status changes must update stock transactionally.
6. Add account recovery, email verification and logout/session expiry handling.
7. Verify isolation with two separate test accounts and confirm neither can read or mutate the other's workspace.
8. Add database migrations to the repository as canonical source files before production rollout.

## Important boundaries

- Do not seed fictional demo products/customers/orders into real customer workspaces.
- Do not automatically import browser-local demo data into a new account.
- Do not remove the demo reset feature from the demo experience.
- Do not use service-role credentials in client code.
- Do not start pricing/subscription work in this phase.
