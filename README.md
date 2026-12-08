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

## Current demo boundaries

- The dashboard currently runs as a browser-based demo with sample data stored locally in the visitor's browser.
- Sign-in and account creation are demonstration flows only. They do not create or authenticate real accounts.
- The marketing contact form is a preview and does not send or store messages.
- Currency preferences control currency formatting/display. They do not perform live foreign-exchange conversion.
- Analytics and operational figures in the demo are derived from the sample or locally entered workspace records.

These boundaries are intentional until the authenticated, persistent backend phase is implemented.

## Differentiation

Merivo takes workflow cues from established business and productivity products—strong operational navigation, clear data presentation, and fast search/actions—while keeping its own visual identity and a simpler connected workflow for smaller and growing businesses.

Its intended distinction is the combination of:
- A single operational model across orders, products, inventory and customers.
- Practical inventory-to-order workflows rather than isolated data screens.
- Business-focused analytics connected to recorded workspace activity.
- A calm, responsive interface that remains usable on smaller screens.

These are product goals and design choices, not claims of market leadership or independently measured performance.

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

## Roadmap boundary

The current phase establishes the product structure and brand. Persistent data, real authentication and connected backend services belong to the next infrastructure phase; paid plans and advanced commercial features belong to a later phase.
