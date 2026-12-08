"use client"

import { useMemo, useState } from "react"
import { Eye, MoreHorizontal, Pencil, Plus, Trash2, Users } from "lucide-react"
import { toast } from "sonner"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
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
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog"
import { EmptyState, PageHeader, PageSkeleton, Panel, SearchInput, SegmentBadge } from "@/components/dashboard/shared"
import { TablePagination, usePagination } from "@/components/dashboard/table-pagination"
import { deleteCustomer } from "@/lib/actions"
import { customerStats } from "@/lib/analytics"
import { formatCurrency, formatRelative, initials } from "@/lib/format"
import { useDemoState } from "@/lib/store"
import type { Customer } from "@/lib/types"
import { CustomerFormDialog } from "./customer-form-dialog"
import { CustomerProfileSheet } from "./customer-profile-sheet"

export function CustomersView() {
  const state = useDemoState()
  const [query, setQuery] = useState("")
  const [segment, setSegment] = useState("all")
  const [sort, setSort] = useState("spent")
  const [viewing, setViewing] = useState<string | null>(null)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [deleting, setDeleting] = useState<Customer | null>(null)

  const rows = useMemo(() => {
    if (!state) return []
    const q = query.trim().toLowerCase()
    return state.customers
      .filter(
        (c) =>
          (segment === "all" || c.segment === segment) &&
          (!q || [c.name, c.email, c.company, c.city, c.country].some((v) => v.toLowerCase().includes(q)))
      )
      .map((c) => ({ customer: c, ...customerStats(c, state.orders) }))
      .sort((a, b) =>
        sort === "spent"
          ? b.spent - a.spent
          : sort === "orders"
            ? b.orderCount - a.orderCount
            : sort === "recent"
              ? (b.lastOrderAt ?? "").localeCompare(a.lastOrderAt ?? "")
              : a.customer.name.localeCompare(b.customer.name)
      )
  }, [state, query, segment, sort])

  const pagination = usePagination(rows, 10, `${query}|${segment}|${sort}`)

  if (!state) return <PageSkeleton />
  const currency = state.settings.preferences.currency

  function openEdit(c: Customer | null) {
    setEditing(c)
    setFormOpen(true)
  }

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Customers"
        description={`${state.customers.length} customers · ${state.customers.filter((c) => c.segment === "wholesale").length} wholesale accounts`}
        actions={
          <Button size="lg" onClick={() => openEdit(null)}>
            <Plus data-icon="inline-start" />
            Add customer
          </Button>
        }
      />

      <Panel>
        <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center">
          <SearchInput value={query} onChange={setQuery} label="Search customers" placeholder="Name, email, company or city" />
          <div className="flex gap-2 sm:ml-auto">
            <Select value={segment} onValueChange={setSegment}>
              <SelectTrigger className="w-full sm:w-36" aria-label="Filter by segment">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All segments</SelectItem>
                <SelectItem value="retail">Retail</SelectItem>
                <SelectItem value="wholesale">Wholesale</SelectItem>
                <SelectItem value="vip">VIP</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sort} onValueChange={setSort}>
              <SelectTrigger className="w-full sm:w-44" aria-label="Sort customers">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="spent">Highest lifetime value</SelectItem>
                <SelectItem value="orders">Most orders</SelectItem>
                <SelectItem value="recent">Most recent order</SelectItem>
                <SelectItem value="name">Name A–Z</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState
            icon={Users}
            title={state.customers.length ? "No customers match" : "No customers yet"}
            description={state.customers.length ? "Try a different search or segment." : "Add your first customer to start taking orders."}
            action={<Button variant="outline" onClick={() => { setQuery(""); setSegment("all") }}>Clear filters</Button>}
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Customer</TableHead>
                  <TableHead className="hidden lg:table-cell">Location</TableHead>
                  <TableHead className="hidden text-right sm:table-cell">Orders</TableHead>
                  <TableHead className="text-right">Lifetime value</TableHead>
                  <TableHead className="hidden md:table-cell">Last order</TableHead>
                  <TableHead className="w-12 pr-4"><span className="sr-only">Actions</span></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pagination.pageItems.map(({ customer: c, orderCount, spent, lastOrderAt }) => (
                  <TableRow key={c.id} className="cursor-pointer" onClick={() => setViewing(c.id)}>
                    <TableCell className="pl-4">
                      <div className="flex items-center gap-3">
                        <Avatar className="size-8">
                          <AvatarFallback className="bg-secondary text-xs font-semibold text-secondary-foreground">{initials(c.name)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 max-w-48">
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              className="truncate font-medium outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/50"
                              onClick={(e) => { e.stopPropagation(); setViewing(c.id) }}
                            >
                              {c.name}
                            </button>
                            <SegmentBadge segment={c.segment} />
                          </div>
                          <p className="truncate text-xs text-muted-foreground">{c.company || c.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden text-muted-foreground lg:table-cell">{c.city}, {c.country}</TableCell>
                    <TableCell className="hidden text-right tabular-nums sm:table-cell">{orderCount}</TableCell>
                    <TableCell className="text-right font-medium tabular-nums">{formatCurrency(spent, currency)}</TableCell>
                    <TableCell className="hidden text-muted-foreground md:table-cell">{lastOrderAt ? formatRelative(lastOrderAt) : "—"}</TableCell>
                    <TableCell className="pr-4" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${c.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onSelect={() => setViewing(c.id)}><Eye />View profile</DropdownMenuItem>
                          <DropdownMenuItem onSelect={() => openEdit(c)}><Pencil />Edit</DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(c)}><Trash2 />Delete</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePagination {...pagination} noun="customers" />
          </>
        )}
      </Panel>

      <CustomerProfileSheet
        customerId={viewing}
        onOpenChange={(o) => !o && setViewing(null)}
        onEdit={(c) => { setViewing(null); openEdit(c) }}
      />
      <CustomerFormDialog open={formOpen} onOpenChange={setFormOpen} customer={editing} />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Delete ${deleting?.name ?? "customer"}?`}
        description="Customers with existing orders are kept for your records and can't be deleted."
        confirmLabel="Delete customer"
        destructive
        onConfirm={() => {
          if (!deleting) return
          const r = deleteCustomer(deleting.id)
          if (r.ok) toast.success("Customer deleted", { description: deleting.name })
          else toast.error("Customer not deleted", { description: r.error })
          setDeleting(null)
        }}
      />
    </div>
  )
}
