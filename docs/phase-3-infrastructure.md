# Phase 3 — Merivo authentic infrastructure

## Dedicated backend

- Supabase project: `Merivo`
- Project ref: `jldiwfiotdzzubjcfebu`
- Region: `ap-south-1` (Mumbai)
- Project URL: `https://jldiwfiotdzzubjcfebu.supabase.co`
- Vercel project: `merivo-pw21`
- Frontend: Next.js 16.5, React 19, TypeScript
- Auth packages: pinned `@supabase/ssr@0.12.7` and `@supabase/supabase-js@2.114.0`

This backend is separate from the Ahmad-WebWorks employee portal project. Never point Merivo at the employee portal database.

## Authentication and demo separation

- `/sign-in` uses Supabase email/password authentication; invalid credentials stay on the login page.
- `/get-started` registers with Supabase Auth and sends a confirmation email.
- Supabase Auth **Confirm email is ON**, verified from the owner's latest dashboard screenshot. New signups are enabled, anonymous sign-ins are OFF, and the Email provider is enabled.
- A workspace is provisioned only on the actual `auth.users.email_confirmed_at` NULL-to-timestamp transition.
- Sign-in checks for a workspace membership and signs out any Auth user without one.
- Auth callback, password recovery, password update, cookie-backed server sessions and protected `/workspace` routes are implemented.
- `/dashboard` remains a separate public, browser-local sample-data demo. It is never used as a login fallback and never becomes a user's real workspace.
- Supabase default confirmation email templates are used; no custom SMTP provider or paid service was configured.

## Database schema and tenant security

The ten public application tables are:
- `profiles`, `workspaces`, `workspace_memberships`
- `categories`, `products`, `customers`
- `orders`, `order_items`
- `stock_movements`, `activity_logs`

Security properties verified against the live project:
- RLS is enabled on all 10 of 10 public application tables.
- Workspace data policies require membership; admin-only operations use the owner/admin role.
- Composite foreign keys prevent cross-workspace product, customer, order and category references.
- Security helper functions live in the non-exposed `private` schema.
- Anonymous Data API table, sequence and function privileges have been revoked.
- Direct authenticated writes to orders, order items and stock movements are revoked. Product stock cannot be updated directly.
- Atomic operations are exposed through SECURITY INVOKER public RPC wrappers that call explicitly authenticated SECURITY DEFINER implementations in the private schema.
- Security advisor reports no RLS/function exposure findings. It does report **Leaked Password Protection Disabled**: the Supabase project does not have the paid-plan leaked-password screening feature enabled. Do not upgrade or add a paid service without owner approval; the app enforces an 8-character minimum and email verification. Performance advisor reports only informational unused indexes on the empty database; health advisor returns no findings.

## Connected workspace operations

- Overview: reads real workspace identity, role and database counts.
- Products: create, view and edit product details; owner/admin delete; optional SKU is supported. Stock cannot be changed from the product editor.
- Customers: create, view and edit customer records; owner/admin delete; optional email and customer notes are supported.
- Inventory: adjust stock with positive/negative whole-number changes, prevent negative stock, and view the latest movement ledger.
- Orders: create an order with up to three product lines in the current UI; the database RPC supports up to 100 lines. Stock availability is locked and checked, order items are recorded, and stock is reserved in one transaction.
- Order lifecycle: pending → processing → shipped → delivered; pending/processing orders may be cancelled, with stock restored atomically. Invalid transitions are rejected.
- Analytics: workspace revenue, order counts, average order value, six-month revenue trend, top products and inventory cost value are calculated from real database records.
- Settings: owners/admins can atomically update business name, default currency (45 supported ISO currency codes), timezone and profile display name.
- Activity log entries are recorded for inventory and order actions.

## Migrations

All applied migration versions now have matching source files in `supabase/migrations/`. The initial four core migration files were reconstructed from the verified live schema and policies so a fresh project can replay the schema. Verify a clean replay against a disposable Supabase project before relying on it for production disaster recovery.

## Environment and secrets

Vercel Development, Preview and Production contain:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

These are public client configuration values. No service-role/secret key is exposed to the browser. Keep all future privileged credentials server-only.

## Still required before Phase 3 sign-off

1. Complete one real signup using the owner's inbox, open the Supabase confirmation email, verify the callback, then sign in with the same credentials.
2. Confirm the new user receives exactly one profile, workspace and owner membership.
3. Test password recovery end-to-end.
4. Create a second real test account and verify cross-workspace read/write isolation. Do not invent email addresses or create accounts without the owner's approval.
5. Test product/customer create and duplicate optional fields; test inventory adjustment, order reservation, insufficient-stock rejection, cancellation restock and status transition restrictions using real workspace data.
6. Run a fresh-project migration replay and automated browser tests at mobile and desktop sizes.
7. Verify the latest production deployment and manually exercise the live UI.
8. Review whether category management, product image storage and richer analytics drill-downs belong in Phase 3 or Phase 4; do not imply they are already live.

## Boundaries

- Do not seed demo products/customers/orders into real customer workspaces.
- Do not automatically import browser-local demo data into a new account.
- Do not remove the demo reset feature from the demo.
- Do not add service-role credentials to client code.
- Do not start Phase 4 plans, subscriptions or pricing until the Phase 3 sign-off checklist is complete.
- Currency display supports the existing currency list; it does not perform live FX conversion.
