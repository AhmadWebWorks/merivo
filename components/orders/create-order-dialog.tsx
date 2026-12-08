"use client"

import { useState } from "react"
import { Plus, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { FormField } from "@/components/form-field"
import { createOrder } from "@/lib/actions"
import { formatCurrency } from "@/lib/format"
import type { DemoState, OrderChannel } from "@/lib/types"

interface Line {
  key: number
  productId: string
  quantity: string
}

type Errors = Partial<Record<"customer" | "lines" | "form", string>> & { lineErrors?: Record<number, string> }

let lineKey = 0
const newLine = (): Line => ({ key: ++lineKey, productId: "", quantity: "1" })

export function CreateOrderDialog({
  open,
  onOpenChange,
  state,
  onCreated,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  state: DemoState
  onCreated?: (orderId: string) => void
}) {
  const [customerId, setCustomerId] = useState("")
  const [channel, setChannel] = useState<OrderChannel>("online")
  const [notes, setNotes] = useState("")
  const [lines, setLines] = useState<Line[]>(() => [newLine()])
  const [errors, setErrors] = useState<Errors>({})

  const currency = state.settings.preferences.currency
  const sellable = state.products.filter((p) => p.status === "active")
  const productById = new Map(state.products.map((p) => [p.id, p]))

  const total = lines.reduce((sum, l) => {
    const p = productById.get(l.productId)
    const q = Number(l.quantity)
    return p && q > 0 ? sum + p.price * q : sum
  }, 0)

  function reset() {
    setCustomerId("")
    setChannel("online")
    setNotes("")
    setLines([newLine()])
    setErrors({})
  }

  function handleOpenChange(next: boolean) {
    if (!next) reset()
    onOpenChange(next)
  }

  function updateLine(key: number, patch: Partial<Line>) {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)))
    setErrors((e) => ({ ...e, lines: undefined, form: undefined, lineErrors: { ...e.lineErrors, [key]: "" } }))
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    const next: Errors = { lineErrors: {} }
    if (!customerId) next.customer = "Choose a customer."
    const filled = lines.filter((l) => l.productId)
    if (filled.length === 0) next.lines = "Add at least one product."
    for (const l of filled) {
      const q = Number(l.quantity)
      const p = productById.get(l.productId)!
      if (!Number.isInteger(q) || q < 1) next.lineErrors![l.key] = "Enter a whole quantity of at least 1."
      else if (q > p.stock) next.lineErrors![l.key] = `Only ${p.stock} in stock.`
    }
    const hasLineErrors = Object.values(next.lineErrors!).some(Boolean)
    if (next.customer || next.lines || hasLineErrors) {
      setErrors(next)
      return
    }

    const result = createOrder({
      customerId,
      channel,
      notes,
      items: filled.map((l) => ({ productId: l.productId, quantity: Number(l.quantity) })),
    })
    if (!result.ok) {
      setErrors({ form: result.error })
      return
    }
    toast.success(`Order ${result.data.number} created`, {
      description: `${formatCurrency(result.data.total, currency)} · stock updated automatically`,
    })
    handleOpenChange(false)
    onCreated?.(result.data.id)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Create order</DialogTitle>
          <DialogDescription>New orders start as pending and reserve stock immediately.</DialogDescription>
        </DialogHeader>
        <form id="order-form" noValidate onSubmit={onSubmit} className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="o-customer" label="Customer" error={errors.customer}>
              <Select
                value={customerId}
                onValueChange={(v) => {
                  setCustomerId(v)
                  setErrors((e) => ({ ...e, customer: undefined }))
                  const c = state.customers.find((x) => x.id === v)
                  if (c?.segment === "wholesale") setChannel("wholesale")
                }}
              >
                <SelectTrigger id="o-customer" className="w-full" aria-invalid={!!errors.customer}>
                  <SelectValue placeholder="Select a customer" />
                </SelectTrigger>
                <SelectContent>
                  {state.customers.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      {c.name}
                      {c.company ? ` · ${c.company}` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </FormField>
            <FormField id="o-channel" label="Sales channel">
              <Select value={channel} onValueChange={(v) => setChannel(v as OrderChannel)}>
                <SelectTrigger id="o-channel" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="online">Online</SelectItem>
                  <SelectItem value="wholesale">Wholesale</SelectItem>
                  <SelectItem value="in-store">In-store</SelectItem>
                </SelectContent>
              </Select>
            </FormField>
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-sm font-medium">Line items</legend>
            {lines.map((l, i) => {
              const p = productById.get(l.productId)
              const err = errors.lineErrors?.[l.key]
              return (
                <div key={l.key} className="flex flex-col gap-1.5">
                  <div className="flex items-start gap-2">
                    <Select value={l.productId} onValueChange={(v) => updateLine(l.key, { productId: v })}>
                      <SelectTrigger className="min-w-0 flex-1" aria-label={`Product for line ${i + 1}`}>
                        <SelectValue placeholder="Choose a product" />
                      </SelectTrigger>
                      <SelectContent>
                        {sellable.map((sp) => (
                          <SelectItem
                            key={sp.id}
                            value={sp.id}
                            disabled={sp.stock === 0 || lines.some((x) => x.key !== l.key && x.productId === sp.id)}
                          >
                            {sp.name} — {sp.stock === 0 ? "out of stock" : `${sp.stock} in stock`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      type="number"
                      min="1"
                      step="1"
                      inputMode="numeric"
                      aria-label={`Quantity for line ${i + 1}`}
                      aria-invalid={!!err}
                      value={l.quantity}
                      onChange={(e) => updateLine(l.key, { quantity: e.target.value })}
                      className="w-20"
                    />
                    <span className="hidden w-24 pt-1.5 text-right text-sm font-medium tabular-nums sm:block">
                      {p && Number(l.quantity) > 0 ? formatCurrency(p.price * Number(l.quantity), currency) : "—"}
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      aria-label={`Remove line ${i + 1}`}
                      disabled={lines.length === 1}
                      onClick={() => setLines((ls) => ls.filter((x) => x.key !== l.key))}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                  {err && <p role="alert" className="text-xs font-medium text-destructive">{err}</p>}
                </div>
              )
            })}
            {errors.lines && <p role="alert" className="text-xs font-medium text-destructive">{errors.lines}</p>}
            <Button type="button" variant="outline" className="self-start" onClick={() => setLines((ls) => [...ls, newLine()])}>
              <Plus data-icon="inline-start" />
              Add line
            </Button>
          </fieldset>

          <FormField id="o-notes" label="Notes" hint="Optional">
            <Textarea id="o-notes" rows={2} value={notes} maxLength={300} onChange={(e) => setNotes(e.target.value)} />
          </FormField>

          <div className="flex items-center justify-between rounded-lg bg-muted px-4 py-3">
            <span className="text-sm text-muted-foreground">Order total</span>
            <span className="font-heading text-xl font-bold tabular-nums">{formatCurrency(total, currency)}</span>
          </div>
          {errors.form && <p role="alert" className="text-sm font-medium text-destructive">{errors.form}</p>}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="order-form">
            Create order
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
