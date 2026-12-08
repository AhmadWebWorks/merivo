"use client"

import { useMemo, useState } from "react"
import { Plus, ShoppingCart } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EmptyState, OrderStatusBadge, orderStatuses, PageHeader, PageSkeleton, Panel, SearchInput } from "@/components/dashboard/shared"
import { TablePagination, usePagination } from "@/components/dashboard/table-pagination"
import { updateOrderStatus } from "@/lib/actions"
import { formatCurrency, formatDate } from "@/lib/format"
import { useDemoState } from "@/lib/store"
import type { OrderStatus } from "@/lib/types"
import { cn } from "@/lib/utils"
import { CreateOrderDialog } from "./create-order-dialog"
import { OrderDetailsSheet } from "./order-details-sheet"

export function OrdersView() {
  const state = useDemoState()
  const [query, setQuery] = useState("")
  const [status, setStatus] = useState("all")
  const [channel, setChannel] = useState("all")
  const [dateRange, setDateRange] = useState("all")
  const [sort, setSort] = useState("newest")
  const [selected, setSelected] = useState<string | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkStatus, setBulkStatus] = useState<OrderStatus>("processing")
  const [creating, setCreating] = useState(false)

  const customerById = useMemo(() => new Map(state?.customers.map((c) => [c.id, c]) ?? []), [state])

  const filtered = useMemo(() => {
    if (!state) return []
    const q = query.trim().toLowerCase()
    const cutoff = dateRange === "all" ? null : Date.now() - Number(dateRange) * 24 * 60 * 60 * 1000
    return state.orders
      .filter((o) => {
        const c = customerById.get(o.customerId)
        return (
          (status === "all" || o.status === status) &&
          (channel === "all" || o.channel === channel) &&
          (!cutoff || new Date(o.createdAt).getTime() >= cutoff) &&
          (!q ||
            o.number.toLowerCase().includes(q) ||
            c?.name.toLowerCase().includes(q) ||
            c?.company.toLowerCase().includes(q))
        )
      })
      .sort((a, b) => sort === "oldest"
        ? a.createdAt.localeCompare(b.createdAt)
        : sort === "highest"
          ? b.total - a.total
          : sort === "lowest"
            ? a.total - b.total
            : b.createdAt.localeCompare(a.createdAt))
  }, [state, query, status, channel, dateRange, sort, customerById])

  const pagination = usePagination(filtered, 12, `${query}|${status}|${channel}|${dateRange}|${sort}`)

  if (!state) return <PageSkeleton rows={8} />
  const currency = state.settings.preferences.currency
  const counts = Object.fromEntries(orderStatuses.map((s) => [s, state.orders.filter((o) => o.status === s).length]))
  const visibleIds = pagination.pageItems.map((o) => o.id)
  const selectedVisible = visibleIds.filter((id) => selectedIds.includes(id))
  const allVisibleSelected = visibleIds.length > 0 && selectedVisible.length === visibleIds.length

  function toggleVisible(checked: boolean) {
    setSelectedIds((current) => checked
      ? [...new Set([...current, ...visibleIds])]
      : current.filter((id) => !visibleIds.includes(id)))
  }

  function applyBulkStatus() {
    if (!state) return
    const eligible = state.orders.filter((o) => selectedIds.includes(o.id) && o.status !== "cancelled")
    if (!eligible.length) {
      toast.error("No eligible orders selected", { description: "Cancelled orders cannot be updated." })
      return
    }
    let updated = 0
    for (const order of eligible) {
      const result = updateOrderStatus(order.id, bulkStatus)
      if (result.ok) updated += 1
    }
    toast.success(`${updated} order${updated === 1 ? "" : "s"} updated`, {
      description: `Status changed to ${bulkStatus}.`,
    })
    setSelectedIds([])
  }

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
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <Select value={channel} onValueChange={setChannel}>
              <SelectTrigger className="w-full sm:w-36" aria-label="Filter by channel">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All channels</SelectItem>
                <SelectItem value="online">Online</SelectItem>
                <SelectItem value="wholesale">Wholesale</SelectItem>
                <SelectItem value="in-store">In-store</SelectItem>
              </SelectContent>
            </Select>
            <Select value={dateRange} onValueChange={setDateRange}>
              <SelectTrigger className="w-full sm:w-36" aria-label="Filter by date">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Any time</SelectItem>
                <SelectItem value="7">Last 7 days</SelectItem>
                <SelectItem value="30">Last 30 days</SelectItem>
                <SelectItem value="90">Last 90 days</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger className="col-span-2 w-full sm:col-span-1 sm:w-40" aria-label="Sort orders">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Newest first</SelectItem>
                <SelectItem value="oldest">Oldest first</SelectItem>
                <SelectItem value="highest">Highest total</SelectItem>
                <SelectItem value="lowest">Lowest total</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {selectedIds.length > 0 && (
          <div className="flex flex-col gap-3 border-b border-border bg-muted/40 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2 text-sm font-medium">
              <span className="tabular-nums">{selectedIds.length}</span>
              selected
              <button type="button" className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" onClick={() => setSelectedIds([])}>
                Clear
              </button>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Select value={bulkStatus} onValueChange={(value) => setBulkStatus(value as OrderStatus)}>
                <SelectTrigger className="w-full sm:w-44" aria-label="Bulk order status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="processing">Mark processing</SelectItem>
                  <SelectItem value="shipped">Mark shipped</SelectItem>
                  <SelectItem value="delivered">Mark delivered</SelectItem>
                </SelectContent>
              </Select>
              <Button size="sm" onClick={applyBulkStatus}>Apply to selected</Button>
            </div>
          </div>
        )}

        {filtered.length === 0 ? (
          <EmptyState
            icon={ShoppingCart}
            title="No orders found"
            description={state.orders.length ? "No orders match the current filters." : "Orders you create will appear here."}
            action={<Button variant="outline" onClick={() => { setQuery(""); setStatus("all"); setChannel("all"); setDateRange("all"); setSort("newest"); setSelectedIds([]) }}>Clear filters</Button>}
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10 pl-4">
                    <Checkbox
                      aria-label="Select all orders on this page"
                      checked={allVisibleSelected ? true : selectedVisible.length > 0 ? "indeterminate" : false}
                      onCheckedChange={(checked) => toggleVisible(checked === true)}
                    />
                  </TableHead>
                  <TableHead>Order</TableHead>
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
                  const isChecked = selectedIds.includes(o.id)
                  return (
                    <TableRow key={o.id} className="cursor-pointer" data-state={isChecked ? "selected" : undefined} onClick={() => setSelected(o.id)}>
                      <TableCell className="pl-4" onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          aria-label={`Select order ${o.number}`}
                          checked={isChecked}
                          onCheckedChange={(checked) => setSelectedIds((current) => checked === true ? [...current, o.id] : current.filter((id) => id !== o.id))}
                        />
                      </TableCell>
                      <TableCell>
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
