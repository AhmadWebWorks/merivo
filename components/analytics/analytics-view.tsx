"use client"

import { useState } from "react"
import { BarChart3, DollarSign, Percent, Receipt, ShoppingCart } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CategoryBarChart, OrdersBarChart, RevenueAreaChart } from "@/components/charts/charts"
import { EmptyState, KpiCard, PageHeader, PageSkeleton, Panel } from "@/components/dashboard/shared"
import {
  categoryBreakdown,
  channelBreakdown,
  monthlySeries,
  ordersInRange,
  percentChange,
  productPerformance,
} from "@/lib/analytics"
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format"
import { useDemoState } from "@/lib/store"
import { cn } from "@/lib/utils"

const ranges = [
  { value: 3, label: "3 months" },
  { value: 6, label: "6 months" },
  { value: 12, label: "12 months" },
]

export function AnalyticsView() {
  const state = useDemoState()
  const [months, setMonths] = useState(6)
  if (!state) return <PageSkeleton />

  const currency = state.settings.preferences.currency
  const now = new Date()
  const series = monthlySeries(state.orders, state.products, months, now)
  const prevSeries = monthlySeries(state.orders, state.products, months * 2, now).slice(0, months)
  const start = new Date(now.getFullYear(), now.getMonth() - months + 1, 1)
  const inRange = ordersInRange(state.orders, start, new Date(now.getTime() + 1))

  const totals = (s: typeof series) => ({
    revenue: s.reduce((a, p) => a + p.revenue, 0),
    profit: s.reduce((a, p) => a + p.profit, 0),
    orders: s.reduce((a, p) => a + p.orders, 0),
  })
  const cur = totals(series)
  const prev = totals(prevSeries)
  const hasPrev = prev.orders > 0
  const aov = cur.orders ? cur.revenue / cur.orders : 0
  const prevAov = prev.orders ? prev.revenue / prev.orders : 0
  const margin = cur.revenue ? (cur.profit / cur.revenue) * 100 : 0
  const prevMargin = prev.revenue ? (prev.profit / prev.revenue) * 100 : 0

  const delta = (a: number, b: number) => {
    if (!hasPrev) return {}
    const d = percentChange(a, b)
    return { delta: formatPercent(d), tone: (d >= 0 ? "positive" : "negative") as "positive" | "negative", deltaLabel: "vs. previous period" }
  }

  const categories = categoryBreakdown(inRange, state.products)
  const channels = channelBreakdown(inRange)
  const channelTotal = Object.values(channels).reduce((a, b) => a + b, 0)
  const performance = productPerformance(inRange, state.products).slice(0, 8)
  const best = series.reduce((m, p) => (p.revenue > m.revenue ? p : m), series[0])

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Analytics"
        description="Sales trends, revenue summaries and product performance from your order data."
        actions={
          <div role="radiogroup" aria-label="Date range" className="flex gap-1 rounded-lg border border-border bg-card p-1">
            {ranges.map((r) => (
              <button
                key={r.value}
                role="radio"
                aria-checked={months === r.value}
                onClick={() => setMonths(r.value)}
                className={cn(
                  "h-8 rounded-md px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  months === r.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Revenue" value={formatCurrency(cur.revenue, currency, { compact: true })} icon={DollarSign} {...delta(cur.revenue, prev.revenue)} deltaLabel={hasPrev ? "vs. previous period" : `last ${months} months`} />
        <KpiCard label="Orders" value={formatNumber(cur.orders)} icon={Receipt} {...delta(cur.orders, prev.orders)} deltaLabel={hasPrev ? "vs. previous period" : "excluding cancelled"} />
        <KpiCard label="Average order value" value={formatCurrency(aov, currency)} icon={ShoppingCart} {...delta(aov, prevAov)} deltaLabel={hasPrev ? "vs. previous period" : "per completed order"} />
        <KpiCard
          label="Gross margin"
          value={`${margin.toFixed(1)}%`}
          icon={Percent}
          {...(hasPrev
            ? { delta: `${margin - prevMargin >= 0 ? "+" : ""}${(margin - prevMargin).toFixed(1)} pts`, tone: margin >= prevMargin ? "positive" : "negative", deltaLabel: "vs. previous period" }
            : { deltaLabel: `${formatCurrency(cur.profit, currency, { compact: true })} gross profit` })}
        />
      </div>

      <Panel
        title="Revenue and gross profit"
        description={best && best.revenue > 0 ? `Strongest month: ${best.label} at ${formatCurrency(best.revenue, currency)}` : undefined}
        contentClassName="p-4 pt-5"
      >
        <RevenueAreaChart data={series} currency={currency} showProfit />
        <div className="mt-3 flex gap-5 px-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-2"><span className="h-0.5 w-4 bg-chart-1" aria-hidden="true" />Revenue</span>
          <span className="flex items-center gap-2"><span className="h-0.5 w-4 border-t-2 border-dashed border-chart-3" aria-hidden="true" />Gross profit</span>
          <span className="ml-auto">* Current month to date</span>
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Orders per month" contentClassName="p-4 pt-5">
          <OrdersBarChart data={series} />
        </Panel>
        <Panel title="Revenue by category" contentClassName="p-4 pt-5">
          {categories.length === 0 ? (
            <EmptyState icon={BarChart3} title="No sales in this period" description="Category revenue appears once orders are placed." />
          ) : (
            <CategoryBarChart data={categories} currency={currency} />
          )}
        </Panel>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Panel title="Sales channels" description="Share of revenue">
          <ul className="flex flex-col gap-4 p-5">
            {(Object.entries(channels) as [string, number][]).map(([ch, v]) => {
              const pct = channelTotal ? (v / channelTotal) * 100 : 0
              return (
                <li key={ch} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium capitalize">{ch}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {formatCurrency(v, currency, { compact: true })} · {pct.toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
                  </div>
                </li>
              )
            })}
          </ul>
        </Panel>

        <Panel title="Product performance" description="Top products by revenue in this period" className="lg:col-span-2">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-5">Product</TableHead>
                <TableHead className="text-right">Units</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
                <TableHead className="hidden pr-5 text-right sm:table-cell">Margin</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {performance.map((row, i) => (
                <TableRow key={row.product.id}>
                  <TableCell className="max-w-56 pl-5">
                    <div className="flex items-center gap-3">
                      <span className="w-4 text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                      <div className="min-w-0">
                        <p className="truncate font-medium">{row.product.name}</p>
                        <p className="text-xs text-muted-foreground">{row.product.category}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{formatNumber(row.units)}</TableCell>
                  <TableCell className="text-right font-medium tabular-nums">{formatCurrency(row.revenue, currency)}</TableCell>
                  <TableCell className="hidden pr-5 text-right text-muted-foreground tabular-nums sm:table-cell">{row.margin.toFixed(0)}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Panel>
      </div>
    </div>
  )
}
