"use client"

import { useMemo, useState } from "react"
import { BarChart3, DollarSign, Percent, Receipt, ShoppingCart, TrendingUp } from "lucide-react"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { CategoryBarChart, OrdersBarChart, RevenueAreaChart } from "@/components/charts/charts"
import { EmptyState, KpiCard, PageHeader, PageSkeleton, Panel } from "@/components/dashboard/shared"
import {
  categoryBreakdown,
  channelBreakdown,
  dailySeries,
  monthlySeries,
  ordersInRange,
  percentChange,
  productPerformance,
} from "@/lib/analytics"
import { formatCurrency, formatNumber, formatPercent } from "@/lib/format"
import { useDemoState } from "@/lib/store"
import { cn } from "@/lib/utils"

const ranges = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "6m", label: "6 months" },
  { value: "12m", label: "12 months" },
] as const

type Range = (typeof ranges)[number]["value"]

export function AnalyticsView() {
  const state = useDemoState()
  const [range, setRange] = useState<Range>("6m")
  if (!state) return <PageSkeleton />

  const currency = state.settings.preferences.currency
  const now = new Date()
  const isDaily = range === "7d" || range === "30d"
  const units = range === "7d" ? 7 : range === "30d" ? 30 : range === "6m" ? 6 : 12
  const start = isDaily
    ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - units + 1)
    : new Date(now.getFullYear(), now.getMonth() - units + 1, 1)
  const previousEnd = new Date(start.getTime() - 1)
  const series = isDaily
    ? dailySeries(state.orders, state.products, units, now)
    : monthlySeries(state.orders, state.products, units, now)
  const prevSeries = isDaily
    ? dailySeries(state.orders, state.products, units, previousEnd)
    : monthlySeries(state.orders, state.products, units, previousEnd)
  const inRange = ordersInRange(state.orders, start, new Date(now.getTime() + 1))

  const totals = (items: typeof series) => ({
    revenue: items.reduce((a, p) => a + p.revenue, 0),
    profit: items.reduce((a, p) => a + p.profit, 0),
    orders: items.reduce((a, p) => a + p.orders, 0),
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
  const performance = productPerformance(inRange, state.products).filter((p) => p.revenue > 0).slice(0, 8)
  const best = series.reduce((m, p) => (p.revenue > m.revenue ? p : m), series[0])
  const bestChannel = Object.entries(channels).sort((a, b) => b[1] - a[1])[0]
  const periodLabel = range === "7d" ? "last 7 days" : range === "30d" ? "last 30 days" : `last ${units} months`

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Analytics"
        description="Understand sales trends, compare performance and see what drives your revenue."
        actions={
          <div role="radiogroup" aria-label="Analytics date range" className="flex flex-wrap gap-1 rounded-lg border border-border bg-card p-1">
            {ranges.map((r) => (
              <button
                key={r.value}
                role="radio"
                aria-checked={range === r.value}
                onClick={() => setRange(r.value)}
                className={cn(
                  "h-8 rounded-md px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  range === r.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {r.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Revenue" value={formatCurrency(cur.revenue, currency, { compact: true })} icon={DollarSign} {...delta(cur.revenue, prev.revenue)} deltaLabel={hasPrev ? "vs. previous period" : periodLabel} />
        <KpiCard label="Orders" value={formatNumber(cur.orders)} icon={Receipt} {...delta(cur.orders, prev.orders)} deltaLabel={hasPrev ? "vs. previous period" : "excluding cancelled"} />
        <KpiCard label="Average order value" value={formatCurrency(aov, currency)} icon={ShoppingCart} {...delta(aov, prevAov)} deltaLabel={hasPrev ? "vs. previous period" : "per order"} />
        <KpiCard
          label="Estimated gross margin"
          value={`${margin.toFixed(1)}%`}
          icon={Percent}
          {...(hasPrev
            ? { delta: `${margin - prevMargin >= 0 ? "+" : ""}${(margin - prevMargin).toFixed(1)} pts`, tone: margin >= prevMargin ? "positive" : "negative", deltaLabel: "vs. previous period" }
            : { deltaLabel: `${formatCurrency(cur.profit, currency, { compact: true })} estimated gross profit` })}
        />
      </div>

      <Panel
        title="Revenue and gross profit"
        description={best && best.revenue > 0 ? `Strongest ${isDaily ? "day" : "month"}: ${best.label.replace("*", "")} at ${formatCurrency(best.revenue, currency)}` : undefined}
        contentClassName="p-4 pt-5"
      >
        <RevenueAreaChart data={series} currency={currency} showProfit />
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 px-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-2"><span className="h-0.5 w-4 bg-chart-1" aria-hidden="true" />Revenue</span>
          <span className="flex items-center gap-2"><span className="h-0.5 w-4 border-t-2 border-dashed border-chart-3" aria-hidden="true" />Estimated gross profit</span>
          <span className="ml-auto">* Current period to date</span>
        </div>
        <p className="mt-3 border-t border-border/70 px-2 pt-3 text-xs leading-5 text-muted-foreground">
          Gross profit is an estimate using current product costs; historical cost changes are not stored in this demo.
        </p>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Orders per period" contentClassName="p-4 pt-5">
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
          {channelTotal === 0 ? (
            <EmptyState icon={TrendingUp} title="No channel data yet" description="Channel performance will appear when sales are recorded." />
          ) : (
            <ul className="flex flex-col gap-4 p-5">
              {(Object.entries(channels) as [string, number][]).sort((a, b) => b[1] - a[1]).map(([ch, v]) => {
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
          )}
          {bestChannel && bestChannel[1] > 0 && (
            <p className="border-t border-border/70 px-5 py-3 text-xs text-muted-foreground">
              Leading channel: <span className="font-semibold capitalize text-foreground">{bestChannel[0]}</span>
            </p>
          )}
        </Panel>

        <Panel title="Product performance" description="Top products by revenue" className="lg:col-span-2">
          {performance.length === 0 ? (
            <EmptyState icon={ShoppingCart} title="No product sales yet" description="Product performance appears once orders are placed." />
          ) : (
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
          )}
        </Panel>
      </div>
    </div>
  )
}
