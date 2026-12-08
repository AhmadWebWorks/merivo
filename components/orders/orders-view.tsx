"use client"

import { useMemo, useState } from "react"
import { Plus, ShoppingCart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EmptyState, OrderStatusBadge, orderStatuses, PageHeader, PageSkeleton, Panel, SearchInput } from "@/components/dashboard/shared"
import { TablePagination, usePagination } from "@/components/dashboard/table-pagination"
import { formatCurrency, formatDate } from "@/lib/format"
import { useDemoState } from "@/lib/store"
import { cn } from "@/lib/utils"
import { CreateOrderDialog } from "./create-order-dialog"
import { OrderDetailsSheet } from "./order-details-sheet"

export function OrdersView() {
  const state = useDemoState()
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("all")
  const [channel, setChannel] = useState("all")
  const [selected, setSelected] = useState<string | null>(null)
  const [creating, setCreating] = useState(false)

  const customerById = useMemo(() => new Map(state?.customers.map((c) => [c.id, c]) ?? []), [state])

  const filtered = useMemo(() => {
    if (!state) return []
    const q = query.trim().toLowerCase()
    return state.orders.filter((o) => {
      const c = customerById.get(o.customerId)
      return (
        (status === "all" || o.status === status) &&
        (channel === "all" || o.channel === channel) &&
        (!q ||
          o.number.toLowerCase().includes(q) ||
          c?.name.toLowerCase().includes(q) ||
          c?.company.toLowerCase().includes(q))
      )
    })
  }, [state, query, status, channel, customerById])

  const pagination = usePagination(filtered, 12, `${query}|${status}|${channel}`)

  if (!state) return <PageSkeleton rows={8} />
  const currency = state.settings.preferences.currency
  const counts = Object.fromEntries(orderStatuses.map((s) => [s, state.orders.filter((o) => o.status === s).length]))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Orders"
        description={`${state.orders.length} orders · ${counts.pending} awaiting processing`}
        actions={
          <Button size="lg" onClick={() => setCreating(true)}>
            <Plus data-icon="inline-start" />
            Create order
          </Button>
        }
      />

      <div className="-mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <div role="tablist" aria-label="Filter by status" className="flex w-max gap-1 rounded-lg border border-border bg-card p-1">
          {["all", ...orderStatuses].map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={status === s}
              onClick={() => setStatus(s)}
              className={cn(
                "flex h-8 items-center gap-2 rounded-md px-3 text-sm font-medium capitalize transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                status === s ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              {s}
              <span className={cn("rounded-full px-1.5 text-xs tabular-nums", status === s ? "bg-primary-foreground/20" : "bg-muted")}>
                {s === "all" ? state.orders.length : counts[s]}
              </span>
            </button>
          ))}
        </div>
      </div>

      <Panel>
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput value={query} onChange={setQuery} label="Search orders" placeholder="Order number or customer" />
          <Select value={channel} onValueChange={setChannel}>
            <SelectTrigger className="w-full sm:w-40" aria-label="Filter by channel">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All channels</SelectItem>
              <SelectItem value="online">Online</SelectItem>
              <SelectItem value="wholesale">Wholesale</SelectItem>
              <SelectItem value="in-store">In-store</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="No orders found"
            description={state.orders.length ? "No orders match the current filters." : "Orders you create will appear here."}
            action={<Button variant="outline" onClick={() => { setQuery(""); setStatus("all"); setChannel("all") }}>Clear filters</Button>}
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Order</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead className="hidden md:table-cell">Date</TableHead>
                  <TableHead className="hidden lg:table-cell">Channel</TableHead>
                  <TableHead className="hidden sm:table-cell">Status</TableHead>
                  <TableHead className="pr-4 text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map((o) => {
                  const c = customerById.get(o.customerId)
                  return (
                    <TableRow key={o.id} className="cursor-pointer" onClick={() => setSelected(o.id)}>
                      <TableCell className="pl-4">
                        <button
                          type="button"
                          className="font-mono text-sm font-medium text-primary outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                          onClick={(e) => { e.stopPropagation(); setSelected(o.id) }}
                        >
                          {o.number}
                        </button>
                        <p className="text-xs text-muted-foreground sm:hidden"><OrderStatusBadge status={o.status} /></p>
                      </TableCell>
                      <TableCell className="max-w-48">
                        <p className="truncate font-medium">{c?.name ?? "Unknown customer"}</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {o.items.reduce((s, i) => s + i.quantity, 0)} items{c?.company ? ` · ${c.company}` : ""}
                        </p>
                      </TableCell>
                      <TableCell className="hidden text-muted-foreground md:table-cell">{formatDate(o.createdAt)}</TableCell>
                      <TableCell className="hidden capitalize text-muted-foreground lg:table-cell">{o.channel}</TableCell>
                      <TableCell className="hidden sm:table-cell"><OrderStatusBadge status={o.status} /></TableCell>
                      <TableCell className="pr-4 text-right font-medium tabular-nums">{formatCurrency(o.total, currency)}</TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
            <TablePagination {...pagination} noun="orders" />
          </>
        )}
      </Panel>

      <OrderDetailsSheet orderId={selected} onOpenChange={(o) => !o && setSelected(null)} />
      <CreateOrderDialog open={creating} onOpenChange={setCreating} state={state} onCreated={setSelected} />
    </div>
  )
}
