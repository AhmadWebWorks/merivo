import {
  BarChart3,
  Boxes,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Users,
} from "lucide-react"
import { LogoMark } from "@/components/brand/logo"

const bars = [38, 44, 41, 52, 49, 58, 55, 63, 60, 71, 78, 86]
const months = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]

const nav = [
  { icon: LayoutDashboard, label: "Overview", active: true },
  { icon: Package, label: "Products" },
  { icon: Boxes, label: "Inventory" },
  { icon: ShoppingCart, label: "Orders" },
  { icon: Users, label: "Customers" },
  { icon: BarChart3, label: "Analytics" },
  { icon: Settings, label: "Settings" },
]

const kpis = [
  { label: "Revenue", value: "$48,210", delta: "+12.4%" },
  { label: "Orders", value: "312", delta: "+8.1%" },
  { label: "Avg. order", value: "$154.52", delta: "+3.9%" },
  { label: "Low stock", value: "6 items", delta: "Review" },
]

const rows = [
  { id: "MRV-10284", name: "Elise Laurent", status: "Shipped", total: "$229.00" },
  { id: "MRV-10283", name: "Nordform Living", status: "Processing", total: "$1,412.00" },
  { id: "MRV-10282", name: "Daniel Kim", status: "Pending", total: "$96.00" },
]

export function ProductPreview() {
  return (
    <figure className="overflow-hidden rounded-xl border border-border bg-card shadow-2xl shadow-navy/20">
      <figcaption className="sr-only">
        Illustration of the Merivo overview dashboard showing revenue, orders,
        a monthly revenue chart and recent orders, using sample data.
      </figcaption>
      <div aria-hidden="true" className="flex items-center gap-2 border-b border-border bg-muted px-4 py-2.5">
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
        <span className="ml-3 hidden rounded-md bg-background px-3 py-0.5 text-[11px] text-muted-foreground sm:inline">
          app.merivo.example/dashboard
        </span>
        <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-secondary-foreground">
          Sample data
        </span>
      </div>
      <div aria-hidden="true" className="flex text-left">
        <div className="hidden w-48 shrink-0 flex-col gap-1 bg-sidebar p-3 md:flex">
          <div className="mb-3 flex items-center gap-2 px-1.5">
            <LogoMark className="size-6" />
            <span className="font-heading text-sm font-bold text-sidebar-accent-foreground">Merivo</span>
          </div>
          {nav.map(({ icon: Icon, label, active }) => (
            <div
              key={label}
              className={
                active
                  ? "flex items-center gap-2 rounded-md bg-sidebar-accent px-2 py-1.5 text-xs font-medium text-sidebar-accent-foreground"
                  : "flex items-center gap-2 rounded-md px-2 py-1.5 text-xs text-sidebar-foreground"
              }
            >
              <Icon className="size-3.5" />
              {label}
            </div>
          ))}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4 bg-muted/60 p-4 sm:p-5">
          <div className="flex items-baseline justify-between">
            <div>
              <p className="font-heading text-sm font-bold">Good morning, Jordan</p>
              <p className="text-[11px] text-muted-foreground">Here is how the business is doing this month.</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {kpis.map((k) => (
              <div key={k.label} className="rounded-lg border border-border bg-card p-3">
                <p className="text-[11px] text-muted-foreground">{k.label}</p>
                <p className="mt-1 font-heading text-base font-bold tabular-nums sm:text-lg">{k.value}</p>
                <p className={k.delta === "Review" ? "mt-0.5 text-[10px] font-medium text-warning" : "mt-0.5 text-[10px] font-medium text-success"}>
                  {k.delta}
                </p>
              </div>
            ))}
          </div>
          <div className="grid gap-3 lg:grid-cols-5">
            <div className="rounded-lg border border-border bg-card p-3 lg:col-span-3">
              <p className="text-xs font-semibold">Revenue — last 12 months</p>
              <div className="mt-3 flex h-32 items-end gap-1.5 sm:h-40">
                {bars.map((h, i) => (
                  <div key={i} className="flex flex-1 flex-col items-center gap-1">
                    <div
                      className={i === bars.length - 1 ? "w-full rounded-sm bg-primary" : "w-full rounded-sm bg-chart-2/50"}
                      style={{ height: `${h}%` }}
                    />
                    <span className="text-[9px] text-muted-foreground">{months[i]}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="hidden rounded-lg border border-border bg-card p-3 sm:block lg:col-span-2">
              <p className="text-xs font-semibold">Recent orders</p>
              <div className="mt-2 flex flex-col">
                {rows.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-2 border-b border-border py-2 last:border-0">
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-medium">{r.name}</p>
                      <p className="text-[10px] text-muted-foreground">{r.id}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[11px] font-semibold tabular-nums">{r.total}</p>
                      <p className="text-[10px] text-muted-foreground">{r.status}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </figure>
  )
}
