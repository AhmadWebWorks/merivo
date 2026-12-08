"use client"

import { Check } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const panels = [
  {
    value: "orders",
    label: "Orders",
    title: "From checkout to doorstep, without the spreadsheet.",
    points: [
      "Create orders against available stock — overselling is blocked",
      "Move orders through pending, processing, shipped and delivered",
      "Cancelling an order returns its units to inventory",
    ],
    visual: <OrdersVisual />,
  },
  {
    value: "inventory",
    label: "Inventory",
    title: "Know what to reorder before customers notice.",
    points: [
      "Per-product reorder levels with clear low-stock indicators",
      "Add, remove or set stock with a recorded reason",
      "A movement log that explains every change",
    ],
    visual: <InventoryVisual />,
  },
  {
    value: "analytics",
    label: "Analytics",
    title: "The bigger picture, in plain numbers.",
    points: [
      "Revenue, orders and estimated gross-profit trends across 7 days, 30 days, 6 months or 12 months",
      "Category mix and channel split at a glance",
      "Product performance ranked by revenue, units and margin",
    ],
    visual: <AnalyticsVisual />,
  },
]

export function ProductOverview() {
  return (
    <section id="product" aria-labelledby="product-title" className="scroll-mt-20 border-y border-border bg-muted py-20 md:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold text-primary">Product overview</p>
          <h2 id="product-title" className="mt-3 text-3xl font-bold text-balance md:text-4xl">
            One workspace. Every part of the operation.
          </h2>
        </div>
        <Tabs defaultValue="orders" className="mt-10">
          <TabsList className="h-10">
            {panels.map((p) => (
              <TabsTrigger key={p.value} value={p.value} className="px-4">
                {p.label}
              </TabsTrigger>
            ))}
          </TabsList>
          {panels.map((p) => (
            <TabsContent key={p.value} value={p.value} className="mt-6">
              <div className="grid items-center gap-10 rounded-xl border border-border bg-card p-6 md:grid-cols-2 md:p-10">
                <div>
                  <h3 className="text-2xl font-bold text-balance">{p.title}</h3>
                  <ul className="mt-6 flex flex-col gap-3">
                    {p.points.map((pt) => (
                      <li key={pt} className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
                        <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
                <div aria-hidden="true">{p.visual}</div>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </div>
    </section>
  )
}

const statuses = [
  { label: "Pending", count: 4, width: "18%" },
  { label: "Processing", count: 7, width: "32%" },
  { label: "Shipped", count: 11, width: "50%" },
  { label: "Delivered", count: 22, width: "100%" },
]

function OrdersVisual() {
  return (
    <div className="flex flex-col gap-3 rounded-lg bg-muted p-5">
      <p className="text-xs font-semibold text-muted-foreground">Fulfilment pipeline · sample</p>
      {statuses.map((s) => (
        <div key={s.label} className="flex items-center gap-3">
          <span className="w-20 text-xs text-muted-foreground">{s.label}</span>
          <div className="h-7 flex-1 rounded-md bg-background">
            <div className="flex h-full items-center rounded-md bg-primary px-2 text-[11px] font-semibold text-primary-foreground" style={{ width: s.width }}>
              {s.count}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

const stock = [
  { name: "Brass Task Lamp", qty: 14, reorder: 6 },
  { name: "Wool Floor Cushion", qty: 7, reorder: 8 },
  { name: "Rattan Lounge Chair", qty: 3, reorder: 3 },
  { name: "Ceramic Pour-Over", qty: 0, reorder: 10 },
]

function InventoryVisual() {
  return (
    <div className="flex flex-col divide-y divide-border rounded-lg bg-muted px-5 py-2">
      {stock.map((s) => {
        const state = s.qty === 0 ? "Out of stock" : s.qty <= s.reorder ? "Low stock" : "In stock"
        const tone = s.qty === 0 ? "text-destructive" : s.qty <= s.reorder ? "text-warning" : "text-success"
        return (
          <div key={s.name} className="flex items-center justify-between gap-3 py-3">
            <div>
              <p className="text-sm font-medium">{s.name}</p>
              <p className="text-xs text-muted-foreground">Reorder at {s.reorder}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold tabular-nums">{s.qty} units</p>
              <p className={`text-xs font-medium ${tone}`}>{state}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

const mix = [
  { label: "Furniture", value: 31 },
  { label: "Lighting", value: 24 },
  { label: "Textiles", value: 21 },
  { label: "Kitchen", value: 14 },
  { label: "Other", value: 10 },
]

function AnalyticsVisual() {
  return (
    <div className="rounded-lg bg-muted p-5">
      <p className="text-xs font-semibold text-muted-foreground">Revenue by category · sample</p>
      <div className="mt-4 flex h-3 overflow-hidden rounded-full">
        {mix.map((m, i) => (
          <div key={m.label} className={`h-full ${["bg-primary", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"][i]}`} style={{ width: `${m.value}%` }} />
        ))}
      </div>
      <ul className="mt-4 grid grid-cols-2 gap-2">
        {mix.map((m, i) => (
          <li key={m.label} className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className={`size-2 rounded-sm ${["bg-primary", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"][i]}`} />
            <span>{m.label}</span>
            <span className="ml-auto tabular-nums">{m.value}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
