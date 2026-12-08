"use client"

import { Mail, MapPin, Pencil, Phone, ShoppingCart } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { EmptyState, OrderStatusBadge, SegmentBadge } from "@/components/dashboard/shared"
import { customerStats } from "@/lib/analytics"
import { formatCurrency, formatDate, initials } from "@/lib/format"
import { useDemoState } from "@/lib/store"
import type { Customer } from "@/lib/types"

export function CustomerProfileSheet({
  customerId,
  onOpenChange,
  onEdit,
}: {
  customerId: string | null
  onOpenChange: (open: boolean) => void
  onEdit: (customer: Customer) => void
}) {
  const state = useDemoState()
  const customer = state?.customers.find((c) => c.id === customerId)
  const currency = state?.settings.preferences.currency ?? "USD"
  const stats = customer && state ? customerStats(customer, state.orders) : null
  const valid = stats?.orders.filter((o) => o.status !== "cancelled").length ?? 0

  return (
    <Sheet open={!!customerId} onOpenChange={onOpenChange}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {customer && stats && (
          <>
            <SheetHeader className="border-b border-border">
              <div className="flex items-center gap-3">
                <Avatar className="size-12">
                  <AvatarFallback className="bg-secondary font-heading font-semibold text-secondary-foreground">
                    {initials(customer.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <SheetTitle className="truncate font-heading text-lg">{customer.name}</SheetTitle>
                    <SegmentBadge segment={customer.segment} />
                  </div>
                  <SheetDescription>
                    {customer.company || "Individual customer"} · since {formatDate(customer.createdAt)}
                  </SheetDescription>
                </div>
              </div>
            </SheetHeader>

            <div className="flex flex-col gap-6 px-4 pb-6">
              <dl className="grid grid-cols-3 divide-x divide-border rounded-lg border border-border">
                <div className="p-3">
                  <dt className="text-xs text-muted-foreground">Lifetime value</dt>
                  <dd className="mt-1 font-heading font-bold tabular-nums">{formatCurrency(stats.spent, currency, { compact: true })}</dd>
                </div>
                <div className="p-3">
                  <dt className="text-xs text-muted-foreground">Orders</dt>
                  <dd className="mt-1 font-heading font-bold tabular-nums">{stats.orderCount}</dd>
                </div>
                <div className="p-3">
                  <dt className="text-xs text-muted-foreground">Avg. order</dt>
                  <dd className="mt-1 font-heading font-bold tabular-nums">
                    {formatCurrency(valid ? stats.spent / valid : 0, currency, { compact: true })}
                  </dd>
                </div>
              </dl>

              <section aria-labelledby="cust-contact" className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <h3 id="cust-contact" className="text-sm font-semibold">Contact</h3>
                  <Button variant="outline" size="sm" onClick={() => onEdit(customer)}>
                    <Pencil data-icon="inline-start" />
                    Edit
                  </Button>
                </div>
                <ul className="flex flex-col gap-2 text-sm text-muted-foreground">
                  <li className="flex items-center gap-2"><Mail className="size-4" aria-hidden="true" /><a className="hover:text-foreground" href={`mailto:${customer.email}`}>{customer.email}</a></li>
                  <li className="flex items-center gap-2"><Phone className="size-4" aria-hidden="true" />{customer.phone}</li>
                  <li className="flex items-center gap-2"><MapPin className="size-4" aria-hidden="true" />{customer.city}, {customer.country}</li>
                </ul>
                {customer.notes && <p className="mt-2 rounded-lg bg-muted p-3 text-sm leading-relaxed">{customer.notes}</p>}
              </section>

              <section aria-labelledby="cust-orders">
                <h3 id="cust-orders" className="text-sm font-semibold">Order history</h3>
                {stats.orders.length === 0 ? (
                  <EmptyState icon={ShoppingCart} title="No orders yet" description="Orders placed by this customer will appear here." className="py-8" />
                ) : (
                  <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                    {stats.orders.slice(0, 15).map((o) => (
                      <li key={o.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div>
                          <p className="font-mono text-sm font-medium">{o.number}</p>
                          <p className="text-xs text-muted-foreground">
                            {formatDate(o.createdAt)} · {o.items.length} line{o.items.length === 1 ? "" : "s"}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-sm font-medium tabular-nums">{formatCurrency(o.total, currency)}</span>
                          <OrderStatusBadge status={o.status} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
                {stats.orders.length > 15 && (
                  <p className="mt-2 text-xs text-muted-foreground">Showing the 15 most recent of {stats.orders.length} orders.</p>
                )}
              </section>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  )
}
