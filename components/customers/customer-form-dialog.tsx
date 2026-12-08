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
import { createCustomer, updateCustomer } from "@/lib/actions"
import type { Customer } from "@/lib/types"

const schema = z.object({
  name: z.string().trim().min(2, "Enter the customer's full name.").max(80),
  email: z.email("Enter a valid email address."),
  phone: z
    .string()
    .trim()
    .regex(/^[+()\d\s-]{7,20}$/, "Enter a valid phone number."),
  company: z.string().trim().max(80),
  city: z.string().trim().min(2, "Enter a city."),
  country: z.string().trim().min(2, "Enter a country."),
  segment: z.enum(["retail", "wholesale", "vip"]),
  notes: z.string().trim().max(400, "Keep notes under 400 characters."),
})

type Values = z.infer<typeof schema>

const empty: Values = { name: "", email: "", phone: "", company: "", city: "", country: "", segment: "retail", notes: "" }

export function CustomerFormDialog({
  open,
  onOpenChange,
  customer,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  customer: Customer | null
}) {
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: empty })
  const { errors } = form.formState

  useEffect(() => {
    if (open) form.reset(customer ? { ...customer } : empty)
  }, [open, customer, form])

  function onSubmit(values: Values) {
    const result = customer ? updateCustomer(customer.id, values) : createCustomer(values)
    if (!result.ok) {
      form.setError("email", { message: result.error })
      return
    }
    toast.success(customer ? "Customer updated" : "Customer added", { description: values.name })
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{customer ? "Edit customer" : "Add customer"}</DialogTitle>
          <DialogDescription>Contact details are used on orders and customer reports.</DialogDescription>
        </DialogHeader>
        <form id="customer-form" noValidate onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
          <FormField id="c-name" label="Full name" error={errors.name?.message}>
            <Input id="c-name" autoComplete="off" aria-invalid={!!errors.name} {...form.register("name")} />
          </FormField>
          <FormField id="c-company" label="Company" hint="Optional" error={errors.company?.message}>
            <Input id="c-company" autoComplete="off" {...form.register("company")} />
          </FormField>
          <FormField id="c-email" label="Email" error={errors.email?.message}>
            <Input id="c-email" type="email" autoComplete="off" aria-invalid={!!errors.email} {...form.register("email")} />
          </FormField>
          <FormField id="c-phone" label="Phone" error={errors.phone?.message}>
            <Input id="c-phone" type="tel" autoComplete="off" aria-invalid={!!errors.phone} {...form.register("phone")} />
          </FormField>
          <FormField id="c-city" label="City" error={errors.city?.message}>
            <Input id="c-city" aria-invalid={!!errors.city} {...form.register("city")} />
          </FormField>
          <FormField id="c-country" label="Country" error={errors.country?.message}>
            <Input id="c-country" aria-invalid={!!errors.country} {...form.register("country")} />
          </FormField>
          <FormField id="c-segment" label="Segment" className="sm:col-span-2">
            <Controller
              control={form.control}
              name="segment"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="c-segment" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="retail">Retail</SelectItem>
                    <SelectItem value="wholesale">Wholesale</SelectItem>
                    <SelectItem value="vip">VIP</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
          <FormField id="c-notes" label="Notes" hint="Optional" error={errors.notes?.message} className="sm:col-span-2">
            <Textarea id="c-notes" rows={3} {...form.register("notes")} />
          </FormField>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="customer-form">
            {customer ? "Save changes" : "Add customer"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
