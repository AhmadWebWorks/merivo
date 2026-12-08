"use client"

import { useMemo, useState } from "react"
import { AlertTriangle, ArrowDownRight, ArrowUpRight, Boxes, DollarSign, History, PackageX } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { EmptyState, KpiCard, PageHeader, PageSkeleton, Panel, SearchInput, StockBadge } from "@/components/dashboard/shared"
import { TablePagination, usePagination } from "@/components/dashboard/table-pagination"
import { formatCurrency, formatNumber, formatRelative, stockLevel } from "@/lib/format"
import { useDemoState } from "@/lib/store"
import type { Product } from "@/lib/types"
import { cn } from "@/lib/utils"
import { AdjustStockDialog } from "./adjust-stock-dialog"

export function InventoryView() {
  const state = useDemoState()
  const [query, setQuery] = useState("")
  const [level, setLevel] = useState("all")
  const [category, setCategory] = useState("all")
  const [adjusting, setAdjusting] = useState<Product | null>(null)

  const tracked = useMemo(() => state?.products.filter((p) => p.status !== "archived") ?? [], [state])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return tracked
      .filter(
        (p) =>
          (level === "all" || stockLevel(p) === level) &&
          (category === "all" || p.category === category) &&
          (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
      )
      .sort((a, b) => a.stock / Math.max(a.reorderLevel, 1) - b.stock / Math.max(b.reorderLevel, 1))
  }, [tracked, query, level, category])

  const pagination = usePagination(filtered, 10, `${query}|${level}|${category}`)

  if (!state) return <PageSkeleton />
  const currency = state.settings.preferences.currency
  const units = tracked.reduce((s, p) => s + p.stock, 0)
  const value = tracked.reduce((s, p) => s + p.stock * p.cost, 0)
  const low = tracked.filter((p) => stockLevel(p) === "low").length
  const out = tracked.filter((p) => stockLevel(p) === "out").length
  const productName = new Map(state.products.map((p) => [p.id, p.name]))

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Inventory" description="Monitor stock levels and record every adjustment." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Units on hand" value={formatNumber(units)} icon={Boxes} deltaLabel={`across ${tracked.length} products`} />
        <KpiCard label="Stock value (cost)" value={formatCurrency(value, currency, { compact: true })} icon={DollarSign} deltaLabel="at unit cost" />
        <KpiCard label="Low stock" value={String(low)} icon={AlertTriangle} tone="warning" delta={low ? "Reorder soon" : "All clear"} />
        <KpiCard label="Out of stock" value={String(out)} icon={PackageX} tone={out ? "negative" : "positive"} delta={out ? "Unavailable to sell" : "None"} />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel className="xl:col-span-2">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center">
            <SearchInput value={query} onChange={setQuery} label="Search inventory" placeholder="Search name or SKU" />
            <div className="flex gap-2">
              <Select value={level} onValueChange={setLevel}>
                <SelectTrigger className="w-full sm:w-36" aria-label="Filter by stock level">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All levels</SelectItem>
                  <SelectItem value="in-stock">In stock</SelectItem>
                  <SelectItem value="low">Low stock</SelectItem>
                  <SelectItem value="out">Out of stock</SelectItem>
                </SelectContent>
              </Select>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger className="w-full sm:w-36" aria-label="Filter by category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All categories</SelectItem>
                  {state.categories.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {filtered.length === 0 ? (
            <EmptyState icon={Boxes} title="No items match" description="Adjust your search or filters to see inventory items." />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="pl-4">Product</TableHead>
                    <TableHead className="min-w-36">On hand</TableHead>
                    <TableHead className="hidden text-right md:table-cell">Reorder at</TableHead>
                    <TableHead className="hidden text-right lg:table-cell">Suggested top-up</TableHead>
                    <TableHead className="pr-4 text-right"><span className="sr-only">Actions</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {pagination.pageItems.map((p) => {
                    const lvl = stockLevel(p)
                    const pct = Math.min(100, (p.stock / Math.max(p.reorderLevel * 3, 1)) * 100)
                    return (
                      <TableRow key={p.id}>
                        <TableCell className="max-w-56 pl-4">
                          <p className="truncate font-medium">{p.name}</p>
                          <p className="font-mono text-xs text-muted-foreground">{p.sku}</p>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between gap-3">
                              <span className="font-medium tabular-nums">{p.stock}</span>
                              <StockBadge level={lvl} />
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
                              <div
                                className={cn("h-full rounded-full", lvl === "out" ? "bg-destructive" : lvl === "low" ? "bg-warning" : "bg-primary")}
                                style={{ width: `${Math.max(pct, lvl === "out" ? 0 : 4)}%` }}
                              />
                            </div>
                          </div>
                        </TableCell>
                        <TableCell className="hidden text-right text-muted-foreground tabular-nums md:table-cell">{p.reorderLevel}</TableCell>
                        <TableCell className="hidden text-right tabular-nums lg:table-cell">
                          {lvl === "in-stock" ? <span className="text-muted-foreground">—</span> : <span className="font-medium text-foreground">{Math.max(p.reorderLevel * 2 - p.stock, p.reorderLevel)} units</span>}
                        </TableCell>
                        <TableCell className="pr-4 text-right">
                          <Button variant="outline" size="sm" onClick={() => setAdjusting(p)}>
                            Adjust
                          </Button>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
              <TablePagination {...pagination} noun="items" />
            </>
          )}
        </Panel>

        <Panel title="Stock movements" description="Most recent adjustments" className="xl:self-start">
          {state.stockMovements.length === 0 ? (
            <EmptyState icon={History} title="No movements yet" description="Stock adjustments and order fulfilment will appear here." />
          ) : (
            <ul className="divide-y divide-border">
              {state.stockMovements.slice(0, 10).map((m) => (
                <li key={m.id} className="flex items-center gap-3 px-5 py-3">
                  <span
                    className={cn(
                      "flex size-8 shrink-0 items-center justify-center rounded-full",
                      m.change > 0 ? "bg-success/12 text-success" : "bg-warning/12 text-warning"
                    )}
                  >
                    {m.change > 0 ? <ArrowUpRight className="size-4" aria-hidden="true" /> : <ArrowDownRight className="size-4" aria-hidden="true" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{productName.get(m.productId) ?? "Removed product"}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {m.reason} · {formatRelative(m.createdAt)}
                    </p>
                  </div>
                  <span className={cn("text-sm font-semibold tabular-nums", m.change > 0 ? "text-success" : "text-foreground")}>
                    {m.change > 0 ? "+" : ""}
                    {m.change}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>

      <AdjustStockDialog product={adjusting} onOpenChange={(o) => !o && setAdjusting(null)} />
    </div>
  )
}
