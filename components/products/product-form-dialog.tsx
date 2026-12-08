"use client"

import { useEffect } from "react"
import { Controller, useForm } from "react-hook-form"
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
import { Textarea } from "@/components/ui/textarea"
import { FormField } from "@/components/form-field"
import { createProduct, updateProduct } from "@/lib/actions"
import type { Product } from "@/lib/types"

const money = (label: string) =>
  z.number({ error: `Enter a ${label}.` }).min(0, `${label[0].toUpperCase()}${label.slice(1)} can't be negative.`).max(1_000_000)

const schema = z
  .object({
    name: z.string().trim().min(2, "Name must be at least 2 characters.").max(80),
    sku: z
      .string()
      .trim()
      .min(3, "SKU must be at least 3 characters.")
      .max(24)
      .regex(/^[A-Za-z0-9-]+$/, "Use letters, numbers and dashes only."),
    category: z.string().min(1, "Choose a category."),
    price: money("price").refine((v) => v > 0, "Price must be greater than zero."),
    cost: money("cost"),
    stock: z.number({ error: "Enter a stock quantity." }).int("Use a whole number.").min(0, "Stock can't be negative."),
    reorderLevel: z.number({ error: "Enter a reorder level." }).int("Use a whole number.").min(0, "Can't be negative."),
    status: z.enum(["active", "draft", "archived"]),
    description: z.string().trim().max(400, "Keep the description under 400 characters."),
  })
  .refine((v) => v.cost <= v.price, { path: ["cost"], message: "Cost shouldn't exceed the selling price." })

type Values = z.infer<typeof schema>

const empty: Values = {
  name: "",
  sku: "",
  category: "",
  price: 0,
  cost: 0,
  stock: 0,
  reorderLevel: 10,
  status: "active",
  description: "",
}

export function ProductFormDialog({
  open,
  onOpenChange,
  product,
  categories,
  defaultReorderLevel,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  product: Product | null
  categories: string[]
  defaultReorderLevel: number
}) {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: empty })
  const { errors, isSubmitting } = form.formState

  useEffect(() => {
    if (open)
      form.reset(
        product ? { ...product } : { ...empty, category: categories[0] ?? "", reorderLevel: defaultReorderLevel }
      )
  }, [open, product, categories, defaultReorderLevel, form])

  function onSubmit(values: Values) {
    const result = product ? updateProduct(product.id, values) : createProduct(values)
    if (!result.ok) {
      if (result.error.includes("SKU")) form.setError("sku", { message: result.error })
      toast.error(result.error)
      return
    }
    toast.success(product ? "Product updated" : "Product added", { description: values.name })
    onOpenChange(false)
  }

  const num = { valueAsNumber: true } as const

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{product ? "Edit product" : "Add product"}</DialogTitle>
          <DialogDescription>
            {product ? "Update catalog details. Stock changes are logged as adjustments." : "Add a new item to your catalog."}
          </DialogDescription>
        </DialogHeader>
        <form id="product-form" noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
          <FormField id="p-name" label="Product name" error={errors.name?.message} className="sm:col-span-2">
            <Input id="p-name" aria-invalid={!!errors.name} {...form.register("name")} />
          </FormField>
          <FormField id="p-sku" label="SKU" error={errors.sku?.message}>
            <Input id="p-sku" className="uppercase" aria-invalid={!!errors.sku} {...form.register("sku")} />
          </FormField>
          <FormField id="p-category" label="Category" error={errors.category?.message}>
            <Controller
              control={form.control}
              name="category"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="p-category" className="w-full" aria-invalid={!!errors.category}>
                    <SelectValue placeholder="Select category" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
          <FormField id="p-price" label="Selling price" error={errors.price?.message}>
            <Input id="p-price" type="number" step="0.01" min="0" inputMode="decimal" aria-invalid={!!errors.price} {...form.register("price", num)} />
          </FormField>
          <FormField id="p-cost" label="Unit cost" error={errors.cost?.message}>
            <Input id="p-cost" type="number" step="0.01" min="0" inputMode="decimal" aria-invalid={!!errors.cost} {...form.register("cost", num)} />
          </FormField>
          <FormField id="p-stock" label="Stock on hand" error={errors.stock?.message}>
            <Input id="p-stock" type="number" min="0" step="1" inputMode="numeric" aria-invalid={!!errors.stock} {...form.register("stock", num)} />
          </FormField>
          <FormField id="p-reorder" label="Reorder level" error={errors.reorderLevel?.message}>
            <Input id="p-reorder" type="number" min="0" step="1" inputMode="numeric" aria-invalid={!!errors.reorderLevel} {...form.register("reorderLevel", num)} />
          </FormField>
          <FormField id="p-status" label="Status" className="sm:col-span-2">
            <Controller
              control={form.control}
              name="status"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="p-status" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Active — available to sell</SelectItem>
                    <SelectItem value="draft">Draft — hidden from orders</SelectItem>
                    <SelectItem value="archived">Archived — no longer sold</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
          <FormField id="p-desc" label="Description" hint="Optional" error={errors.description?.message} className="sm:col-span-2">
            <Textarea id="p-desc" rows={3} {...form.register("description")} />
          </FormField>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="product-form" disabled={isSubmitting}>
            {product ? "Save changes" : "Add product"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
