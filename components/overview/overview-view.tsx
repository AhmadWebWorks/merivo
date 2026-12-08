"use client"

import Link from "next/link"
import {
  ArrowRight,
  Boxes,
  CircleCheck,
  DollarSign,
  Package,
  Receipt,
  Settings,
  ShoppingCart,
  Users,
  type LucideIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { RevenueAreaChart } from "@/components/charts/charts"
import { EmptyState, KpiCard, OrderStatusBadge, PageHeader, PageSkeleton, Panel, StockBadge } from "@/components/dashboard/shared"
import { monthBounds, monthlySeries, ordersInRange, percentChange, sumRevenue } from "@/lib/analytics"
import { formatCurrency, formatPercent, formatRelative, stockLevel } from "@/lib/format"
import { useDemoState } from "@/lib/store"
import type { ActivityType } from "@/lib/types"

const activityIcons: Record<ActivityType, LucideIcon> = {
  order: ShoppingCart,
  product: Package,
  inventory: Boxes,
  customer: Users,
  settings: Settings,
  system: CircleCheck,
}

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"
}

export function OverviewView() {
  const state = useDemoState()
  if (!state) return <PageSkeleton />

  const currency = state.settings.preferences.currency
  const now = new Date()
  const thisMonth = monthBounds(now, 0)
  const lastMonth = monthBounds(now, 1)
  const current = ordersInRange(state.orders, thisMonth.start, thisMonth.end)
  // Compare month-to-date against the same number of days last month for a fair delta.
  const elapsed = now.getTime() - thisMonth.start.getTime()
  const previous = ordersInRange(state.orders, lastMonth.start, new Date(lastMonth.start.getTime() + elapsed))

  const revenue = sumRevenue(current)
  const prevRevenue = sumRevenue(previous)
  const validCurrent = current.filter((o) => o.status !== "cancelled")
  const validPrev = previous.filter((o) => o.status !== "cancelled")
  const aov = validCurrent.length ? revenue / validCurrent.length : 0
  const prevAov = validPrev.length ? prevRevenue / validPrev.length : 0
  const activeCustomers = new Set(
    ordersInRange(state.orders, new Date(now.getTime() - 90 * 864e5), now).map((o) => o.customerId)
  ).size

  const series = monthlySeries(state.orders, state.products, 12, now)
  const yearRevenue = series.reduce((s, p) => s + p.revenue, 0)

  const alerts = state.products
    .filter((p) => p.status === "active" && stockLevel(p) !== "in-stock")
    .sort((a, b) => a.stock - b.stock)
  const customerName = new Map(state.customers.map((c) => [c.id, c.name]))
  const tone = (n: number): "positive" | "negative" | "neutral" =>
    n > 0 ? "positive" : n < 0 ? "negative" : "neutral"
  const revDelta = percentChange(revenue, prevRevenue)
  const ordDelta = percentChange(validCurrent.length, validPrev.length)
  const aovDelta = percentChange(aov, prevAov)

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title={`${greeting()}, ${state.settings.account.name.split(" ")[0]}`}
        description={`Here's how ${state.settings.business.name} is doing this month.`}
        actions={
          <>
            <Button asChild variant="outline" size="lg">
              <Link href="/dashboard/analytics">View analytics</Link>
            </Button>
            <Button asChild size="lg">
              <Link href="/dashboard/orders">Manage orders</Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Revenue (month to date)" value={formatCurrency(revenue, currency)} icon={DollarSign} delta={formatPercent(revDelta)} tone={tone(revDelta)} deltaLabel="vs. same period last month" />
        <KpiCard label="Orders" value={String(validCurrent.length)} icon={Receipt} delta={formatPercent(ordDelta)} tone={tone(ordDelta)} deltaLabel="vs. same period last month" />
        <KpiCard label="Average order value" value={formatCurrency(aov, currency)} icon={ShoppingCart} delta={formatPercent(aovDelta)} tone={tone(aovDelta)} deltaLabel="vs. same period last month" />
        <KpiCard label="Active customers" value={String(activeCustomers)} icon={Users} deltaLabel={`ordered in the last 90 days · ${state.customers.length} total`} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel
          title="Revenue"
          description={`${formatCurrency(yearRevenue, currency)} over the last 12 months`}
          className="xl:col-span-2"
          action={
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/analytics">
                Details <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
          }
          contentClassName="p-4 pt-5"
        >
          <RevenueAreaChart data={series} currency={currency} className="xl:h-80" />
          <p className="mt-2 px-2 text-xs text-muted-foreground">* Current month to date</p>
        </Panel>

        <Panel
          title="Stock alerts"
          description={alerts.length ? `${alerts.length} products need attention` : "Everything is well stocked"}
          action={
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/inventory">Inventory</Link>
            </Button>
          }
        >
          {alerts.length === 0 ? (
            <EmptyState icon={CircleCheck} title="All stocked up" description="No active products are below their reorder level." />
          ) : (
            <ul className="divide-y divide-border">
              {alerts.slice(0, 6).map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{p.name}</p>
                    <StockBadge level={stockLevel(p)} />
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold tabular-nums">{p.stock}</p>
                    <p className="text-xs text-muted-foreground">of {p.reorderLevel} min</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel
          title="Recent orders"
          className="xl:col-span-2"
          action={
            <Button asChild variant="ghost" size="sm">
              <Link href="/dashboard/orders">
                All orders <ArrowRight data-icon="inline-end" />
              </Link>
            </Button>
          }
        >
          {state.orders.length === 0 ? (
            <EmptyState icon={ShoppingCart} title="No orders yet" description="New orders will show up here." />
          ) : (
            <ul className="divide-y divide-border">
              {state.orders.slice(0, 6).map((o) => (
                <li key={o.id} className="flex items-center gap-4 px-5 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{customerName.get(o.customerId) ?? "Unknown customer"}</p>
                    <p className="text-xs text-muted-foreground">
                      <span className="font-mono">{o.number}</span> · {formatRelative(o.createdAt)}
                    </p>
                  </div>
                  <span className="hidden sm:block"><OrderStatusBadge status={o.status} /></span>
                  <span className="w-24 text-right text-sm font-semibold tabular-nums">{formatCurrency(o.total, currency)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Activity">
          {state.activity.length === 0 ? (
            <EmptyState icon={CircleCheck} title="No activity yet" description="Changes across the workspace will be logged here." />
          ) : (
            <ol className="flex flex-col gap-0 px-5 py-4">
              {state.activity.slice(0, 7).map((a, i, arr) => {
                const Icon = activityIcons[a.type]
                return (
                  <li key={a.id} className="relative flex gap-3 pb-4 last:pb-0">
                    {i < arr.length - 1 && <span className="absolute top-8 bottom-0 left-3.5 w-px bg-border" aria-hidden="true" />}
                    <span className="relative flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-primary">
                      <Icon className="size-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className="text-sm leading-snug text-pretty">{a.message}</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">{formatRelative(a.createdAt)}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </Panel>
      </div>
    </div>
  )
}
