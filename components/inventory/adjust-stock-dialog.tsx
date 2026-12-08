"use client"

import { useEffect } from "react"
import { Controller, useForm, useWatch } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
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
import { FormField } from "@/components/form-field"
import { adjustStock } from "@/lib/actions"
import type { Product } from "@/lib/types"
import { cn } from "@/lib/utils"

const reasons = [
  "Supplier delivery",
  "Stock count correction",
  "Damaged or written off",
  "Returned by customer",
  "Transfer between locations",
]

const modes = [
  { value: "add", label: "Add" },
  { value: "remove", label: "Remove" },
  { value: "set", label: "Set exact" },
] as const

const schema = z.object({
  mode: z.enum(["add", "remove", "set"]),
  quantity: z.number({ error: "Enter a quantity." }).int("Use a whole number.").min(0, "Can't be negative.").max(100000, "That's more than 100,000 units."),
  reason: z.string().min(1, "Choose a reason."),
})

type Values = z.infer<typeof schema>

export function AdjustStockDialog({
  product,
  onOpenChange,
}: {
  product: Product | null
  onOpenChange: (open: boolean) => void
}) {
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { mode: "add", quantity: 1, reason: reasons[0] },
  })
  const { errors } = form.formState
  const mode = useWatch({ control: form.control, name: "mode" })
  const quantity = useWatch({ control: form.control, name: "quantity" })

  useEffect(() => {
    if (product) form.reset({ mode: "add", quantity: 1, reason: reasons[0] })
  }, [product, form])

  if (!product) return null

  const q = Number.isFinite(quantity) ? quantity : 0
  const projected = mode === "add" ? product.stock + q : mode === "remove" ? product.stock - q : q

  function onSubmit(values: Values) {
    if (!product) return
    if (values.mode !== "set" && values.quantity === 0) {
      form.setError("quantity", { message: "Enter at least 1 unit." })
      return
    }
    const result = adjustStock(product.id, values.mode, values.quantity, values.reason)
    if (!result.ok) {
      form.setError("quantity", { message: result.error })
      return
    }
    toast.success("Stock updated", { description: `${product.name} now has ${result.data} units.` })
    onOpenChange(false)
  }

  return (
    <Dialog open={!!product} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Adjust stock</DialogTitle>
          <DialogDescription>
            {product.name} · currently <span className="font-medium text-foreground">{product.stock} units</span>
          </DialogDescription>
        </DialogHeader>
        <form id="adjust-form" noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <Controller
            control={form.control}
            name="mode"
            render={({ field }) => (
              <div role="radiogroup" aria-label="Adjustment type" className="grid grid-cols-3 gap-1 rounded-lg bg-muted p-1">
                {modes.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    role="radio"
                    aria-checked={field.value === m.value}
                    onClick={() => field.onChange(m.value)}
                    className={cn(
                      "h-8 rounded-md text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                      field.value === m.value ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            )}
          />
          <FormField id="adj-qty" label={mode === "set" ? "New stock level" : "Quantity"} error={errors.quantity?.message}>
            <Input id="adj-qty" type="number" min="0" step="1" inputMode="numeric" aria-invalid={!!errors.quantity} {...form.register("quantity", { valueAsNumber: true })} />
          </FormField>
          <FormField id="adj-reason" label="Reason" error={errors.reason?.message}>
            <Controller
              control={form.control}
              name="reason"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="adj-reason" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {reasons.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
          <div className="flex items-center justify-between rounded-lg border border-border bg-muted px-4 py-3 text-sm">
            <span className="text-muted-foreground">Stock after adjustment</span>
            <span className={cn("font-heading text-lg font-bold tabular-nums", projected < 0 && "text-destructive")}>
              {projected}
            </span>
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="adjust-form">
            Update stock
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
