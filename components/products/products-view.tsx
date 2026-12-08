"use client"

import { useMemo, useState } from "react"
import { MoreHorizontal, Package, Pencil, Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog"
import { EmptyState, PageHeader, PageSkeleton, Panel, SearchInput, StockBadge } from "@/components/dashboard/shared"
import { TablePagination, usePagination } from "@/components/dashboard/table-pagination"
import { deleteProduct } from "@/lib/actions"
import { formatCurrency, formatDate, stockLevel } from "@/lib/format"
import { useDemoState } from "@/lib/store"
import type { Product } from "@/lib/types"
import { cn } from "@/lib/utils"
import { CategoriesPanel } from "./categories-panel"
import { ProductFormDialog } from "./product-form-dialog"

const statusStyles = {
  active: "bg-success/12 text-success",
  draft: "bg-muted text-muted-foreground",
  archived: "bg-destructive/10 text-destructive",
}

export function ProductsView() {
  const state = useDemoState()
  const [query, setQuery] = useState("")
  const [category, setCategory] = useState("all")
  const [status, setStatus] = useState("all")
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [deleting, setDeleting] = useState<Product | null>(null)

  const filtered = useMemo(() => {
    if (!state) return []
    const q = query.trim().toLowerCase()
    return state.products.filter(
      (p) =>
        (category === "all" || p.category === category) &&
        (status === "all" || p.status === status) &&
        (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q))
    )
  }, [state, query, category, status])

  const pagination = usePagination(filtered, 10, `${query}|${category}|${status}`)

  if (!state) return <PageSkeleton />
  const currency = state.settings.preferences.currency
  const hasFilters = query || category !== "all" || status !== "all"

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Products"
        description={`${state.products.length} products across ${state.categories.length} categories.`}
        actions={
          <Button onClick={openCreate} size="lg">
            <Plus data-icon="inline-start" />
            Add product
          </Button>
        }
      />

      <Tabs defaultValue="catalog">
        <TabsList>
          <TabsTrigger value="catalog">Catalog</TabsTrigger>
          <TabsTrigger value="categories">Categories</TabsTrigger>
        </TabsList>

        <TabsContent value="catalog" className="mt-4">
          <Panel>
            <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center">
              <SearchInput value={query} onChange={setQuery} label="Search products" placeholder="Search name or SKU" />
              <div className="flex gap-2">
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger className="w-full sm:w-40" aria-label="Filter by category">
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
                <Select value={status} onValueChange={setStatus}>
                  <SelectTrigger className="w-full sm:w-36" aria-label="Filter by status">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="archived">Archived</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={Package}
                title={hasFilters ? "No products match your filters" : "Your catalog is empty"}
                description={hasFilters ? "Try a different search term or clear the filters." : "Add your first product to start tracking stock and sales."}
                action={
                  hasFilters ? (
                    <Button variant="outline" onClick={() => { setQuery(""); setCategory("all"); setStatus("all") }}>
                      Clear filters
                    </Button>
                  ) : (
                    <Button onClick={openCreate}>Add product</Button>
                  )
                }
              />
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="pl-4">Product</TableHead>
                      <TableHead className="hidden md:table-cell">Category</TableHead>
                      <TableHead className="text-right">Price</TableHead>
                      <TableHead className="hidden text-right sm:table-cell">Stock</TableHead>
                      <TableHead className="hidden lg:table-cell">Status</TableHead>
                      <TableHead className="hidden xl:table-cell">Updated</TableHead>
                      <TableHead className="w-12 pr-4"><span className="sr-only">Actions</span></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pagination.pageItems.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell className="max-w-64 pl-4">
                          <p className="truncate font-medium">{p.name}</p>
                          <p className="font-mono text-xs text-muted-foreground">{p.sku}</p>
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground md:table-cell">{p.category}</TableCell>
                        <TableCell className="text-right font-medium tabular-nums">{formatCurrency(p.price, currency)}</TableCell>
                        <TableCell className="hidden text-right sm:table-cell">
                          <div className="flex flex-col items-end gap-0.5">
                            <span className="tabular-nums">{p.stock}</span>
                            <StockBadge level={stockLevel(p)} />
                          </div>
                        </TableCell>
                        <TableCell className="hidden lg:table-cell">
                          <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium capitalize", statusStyles[p.status])}>
                            {p.status}
                          </span>
                        </TableCell>
                        <TableCell className="hidden text-muted-foreground xl:table-cell">{formatDate(p.updatedAt)}</TableCell>
                        <TableCell className="pr-4">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${p.name}`}>
                                <MoreHorizontal />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onSelect={() => { setEditing(p); setFormOpen(true) }}>
                                <Pencil />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(p)}>
                                <Trash2 />
                                Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <TablePagination {...pagination} noun="products" />
              </>
            )}
          </Panel>
        </TabsContent>

        <TabsContent value="categories" className="mt-4">
          <CategoriesPanel categories={state.categories} products={state.products} currency={currency} />
        </TabsContent>
      </Tabs>

      <ProductFormDialog open={formOpen} onOpenChange={setFormOpen} product={editing}
        categories={state.categories}
        defaultReorderLevel={state.settings.preferences.lowStockThreshold}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "product"}?`}
        description="The product and its stock history will be removed. Past orders keep their line items."
        confirmLabel="Delete product"
        destructive
        onConfirm={() => {
          if (!deleting) return
          const r = deleteProduct(deleting.id)
          if (r.ok) toast.success("Product deleted", { description: deleting.name })
          else toast.error(r.error)
          setDeleting(null)
        }}
      />
    </div>
  )
}
