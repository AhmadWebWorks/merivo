"use client"

import { useState } from "react"
import { Mail, MapPin, Phone } from "lucide-react"
import { toast } from "sonner"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { ConfirmDialog } from "@/components/dashboard/confirm-dialog"
import { OrderStatusBadge, orderStatuses, SegmentBadge } from "@/components/dashboard/shared"
import { updateOrderStatus } from "@/lib/actions"
import { formatCurrency, formatDate } from "@/lib/format"
import { useDemoState } from "@/lib/store"
import type { OrderStatus } from "@/lib/types"

const steps: OrderStatus[] = ["pending", "processing", "shipped", "delivered"]

export function OrderDetailsSheet({
  orderId,
  onOpenChange,
}: {
  orderId: string | null
  onOpenChange: (open: boolean) => void
}) {
  const state = useDemoState()
  const [confirmCancel, setConfirmCancel] = useState(false)
  const order = state?.orders.find((o) => o.id === orderId) ?? null
  const customer = order ? state?.customers.find((c) => c.id === order.customerId) : undefined
  const currency = state?.settings.preferences.currency ?? "USD"

  function changeStatus(status: OrderStatus) {
    if (!order) return
    if (status === "cancelled") {
      setConfirmCancel(true)
      return
    }
    const r = updateOrderStatus(order.id, status)
    if (r.ok) toast.success(`Order ${order.number} marked as ${status}`)
    else toast.error(r.error)
  }

  const stepIndex = order ? steps.indexOf(order.status) : -1

  return (
    <>
      <Sheet open={!!orderId} onOpenChange={onOpenChange}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
          {order && (
            <>
              <SheetHeader className="border-b border-border">
                <div className="flex items-center gap-3">
                  <SheetTitle className="font-heading text-lg">{order.number}</SheetTitle>
                  <OrderStatusBadge status={order.status} />
                </div>
                <SheetDescription>
                  Placed {formatDate(order.createdAt, true)} · <span className="capitalize">{order.channel}</span>
                </SheetDescription>
              </SheetHeader>

              <div className="flex flex-col gap-6 px-4 pb-6">
                <div className="flex flex-col gap-2">
                  <label htmlFor="order-status" className="text-sm font-medium">
                    Order status
                  </label>
                  <Select value={order.status} onValueChange={(v) => changeStatus(v as OrderStatus)} disabled={order.status === "cancelled"}>
                    <SelectTrigger id="order-status" className="w-full capitalize">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {orderStatuses.map((s) => (
                        <SelectItem key={s} value={s} className="capitalize">
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {order.status === "cancelled" ? (
                    <p className="text-xs text-muted-foreground">This order was cancelled and its stock returned to inventory.</p>
                  ) : (
                    <ol className="mt-2 grid grid-cols-4 gap-1.5" aria-label="Fulfilment progress">
                      {steps.map((s, i) => (
                        <li key={s} className="flex flex-col gap-1.5">
                          <span className={i <= stepIndex ? "h-1 rounded-full bg-primary" : "h-1 rounded-full bg-muted"} />
                          <span className={i <= stepIndex ? "text-[11px] font-medium capitalize" : "text-[11px] capitalize text-muted-foreground"}>
                            {s}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>

                {customer && (
                  <section aria-labelledby="order-customer" className="rounded-lg border border-border p-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 id="order-customer" className="font-semibold">
                        {customer.name}
                      </h3>
                      <SegmentBadge segment={customer.segment} />
                    </div>
                    {customer.company && <p className="text-sm text-muted-foreground">{customer.company}</p>}
                    <ul className="mt-3 flex flex-col gap-1.5 text-sm text-muted-foreground">
                      <li className="flex items-center gap-2"><Mail className="size-3.5" aria-hidden="true" />{customer.email}</li>
                      <li className="flex items-center gap-2"><Phone className="size-3.5" aria-hidden="true" />{customer.phone}</li>
                      <li className="flex items-center gap-2"><MapPin className="size-3.5" aria-hidden="true" />{customer.city}, {customer.country}</li>
                    </ul>
                  </section>
                )}

                <section aria-labelledby="order-items">
                  <h3 id="order-items" className="text-sm font-semibold">
                    Items ({order.items.reduce((s, i) => s + i.quantity, 0)})
                  </h3>
                  <ul className="mt-2 divide-y divide-border rounded-lg border border-border">
                    {order.items.map((it) => (
                      <li key={it.productId} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{it.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {it.quantity} × {formatCurrency(it.price, currency)} · <span className="font-mono">{it.sku}</span>
                          </p>
                        </div>
                        <span className="text-sm font-medium tabular-nums">{formatCurrency(it.price * it.quantity, currency)}</span>
                      </li>
                    ))}
                  </ul>
                  <Separator className="my-4" />
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">Order total</span>
                    <span className="font-heading text-xl font-bold tabular-nums">{formatCurrency(order.total, currency)}</span>
                  </div>
                </section>

                {order.notes && (
                  <section aria-labelledby="order-notes">
                    <h3 id="order-notes" className="text-sm font-semibold">Notes</h3>
                    <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{order.notes}</p>
                  </section>
                )}
                <p className="text-xs text-muted-foreground">Last updated {formatDate(order.updatedAt, true)}</p>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title={`Cancel ${order?.number ?? "order"}?`}
        description="The order will be cancelled and its items returned to inventory. This can't be undone."
        confirmLabel="Cancel order"
        destructive
        onConfirm={() => {
          if (!order) return
          const r = updateOrderStatus(order.id, "cancelled")
          if (r.ok) toast.success(`Order ${order.number} cancelled`, { description: "Stock has been returned to inventory." })
          else toast.error(r.error)
        }}
      />
    </>
  )
}
