# Merivo

**Business, in control.**

Merivo is a business operations workspace for managing products, inventory, orders, customers and performance insights from one connected interface.

## Product direction

Merivo follows a **Calm Power** design direction: clear hierarchy, deliberate spacing, useful information density and restrained indigo accents. The interface should feel capable and dependable without becoming visually noisy.

### Brand identity

- **Name:** Merivo
- **Core line:** Business, in control.
- **Brand character:** precise, calm, capable and approachable
- **Primary accent:** indigo
- **Core surfaces:** cool neutral light theme and deep navy dark theme
- **Mark:** custom geometric M monogram in a dark rounded-square app mark
- **Typography:** Inter for interface text, Manrope for headings and brand emphasis

Keep the public identity consistent across the marketing site, authentication screens, dashboard, browser icon and app metadata. Avoid unrelated gradients, decorative effects, or a second competing logo.

## Product structure

The dashboard navigation is organised around the work a business owner performs:

| Group | Modules | Purpose |
| --- | --- | --- |
| Business | Overview | A concise view of business activity and priorities |
| Operations | Orders, Products, Inventory, Customers | Day-to-day records and workflows |
| Insights | Analytics | Revenue, order, product and category performance |
| Workspace | Settings | Business profile, preferences, account and demo data |

The marketing site introduces the product in this order: hero, capabilities, product walkthrough, product principles, contact preview and demo call to action.

## Product principles

1. **Connected workflows:** changes to orders, stock and customer history should remain consistent.
2. **Clarity over clutter:** prioritise useful information and obvious next actions.
3. **Operator-first:** optimise for everyday business tasks, not decorative dashboards.
4. **Honest product communication:** clearly label sample data and unfinished integrations; never imply a feature is live when it is only a preview.

## Demo and authenticated workspace

- `/dashboard` is a separate public sample-data demo. Its records are local to the visitor's browser and are never treated as a real business workspace.
- `/sign-in` and `/get-started` use Supabase email/password authentication. New registrations must confirm their email before a workspace is provisioned; login never falls back to the demo.
- `/workspace` and its modules use the signed-in user's tenant-scoped Supabase data.
- Products and customers can be created in the authenticated workspace.
- Inventory adjustments and order creation/status transitions use database transactions that update stock and movement history together.
- The marketing contact form is a preview and does not send or store messages.
- Currency preferences control currency formatting/display. They do not perform live foreign-exchange conversion.
- The demo's analytics and operational figures are derived from sample or locally entered demo records.

## Differentiation

Merivo takes workflow cues from established business and productivity products—strong operational navigation, clear data presentation, and fast search/actions—while keeping its own visual identity and a simpler connected workflow for smaller and growing businesses.

Its intended distinction is the combination of:
- A single operational model across orders, products, inventory and customers.
- Practical inventory-to-order workflows rather than isolated data screens.
- Business-focused analytics connected to recorded workspace activity.
- A calm, responsive interface that remains usable on smaller screens.

These are product goals and design choices, not claims of market leadership or independently measured performance.

### Competitor benchmark notes

This is a scope and positioning comparison, not a claim that Merivo currently matches these products feature-for-feature.

| Reference product | Established strength observed | Merivo's current response |
| --- | --- | --- |
| Shopify Admin | Commerce-centred back office for orders, fulfilment, inventory, returns and store operations | Keep the order-to-stock relationship central, with a simpler standalone business workspace |
| Zoho Inventory | Deeper inventory operations such as multi-warehouse stock, item tracking, purchasing, shipping and integrations | Focus the current product on understandable product, stock and order workflows before expanding into advanced warehouse operations |
| Odoo | Broad modular business suite spanning sales, CRM, finance, inventory and other business functions | Resist becoming a sprawling ERP; keep the first experience focused on the connected operational essentials |
| Linear (interface reference) | Strong information hierarchy, fast navigation and focused interaction patterns | Use restrained visual language and keyboard-friendly navigation without copying its product identity |

Benchmark references:
- Shopify Admin and order operations: https://help.shopify.com/en/manual/shopify-admin and https://help.shopify.com/en/manual/fulfillment/managing-orders
- Zoho Inventory capabilities: https://www.zoho.com/us/inventory/features/
- Odoo application breadth: https://www.odoo.com/page/all-apps

The practical differentiation to protect is focus: one approachable workspace for the essential daily operating loop—products, inventory, orders, customers and the insight connecting them. Advanced integrations, multi-warehouse operations, accounting and automation should be deliberate future decisions, not implied current capabilities.

## Technology

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- shadcn/ui and Radix primitives
- Recharts
- Vercel deployment

## Development

```bash
pnpm install
pnpm dev
```

Run the production build locally with:

```bash
pnpm build
```

## Phase 3 infrastructure

The dedicated Supabase architecture, workspace isolation model, and remaining implementation checklist are documented in [Phase 3 infrastructure](docs/phase-3-infrastructure.md). The live backend foundation is provisioned; the current demo sign-in remains a demo until real Auth is integrated into the application.

## Roadmap boundary

The current phase establishes the product structure and brand. Persistent data, real authentication and connected backend services belong to the next infrastructure phase; paid plans and advanced commercial features belong to a later phase.
