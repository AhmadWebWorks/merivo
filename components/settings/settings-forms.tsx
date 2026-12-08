"use client"

import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { useTheme } from "next-themes"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { FormField } from "@/components/form-field"
import { Panel } from "@/components/dashboard/shared"
import { updateSettings } from "@/lib/actions"
import { CURRENCY_CODES, type Settings } from "@/lib/types"

function FormFooter({ dirty, onReset }: { dirty: boolean; onReset: () => void }) {
  return (
    <div className="flex items-center justify-end gap-2 border-t border-border px-5 py-3">
      {dirty && <span className="mr-auto text-xs text-muted-foreground">Unsaved changes</span>}
      <Button type="button" variant="ghost" disabled={!dirty} onClick={onReset}>
        Discard
      </Button>
      <Button type="submit" disabled={!dirty}>
        Save changes
      </Button>
    </div>
  )
}

const businessSchema = z.object({
  name: z.string().trim().min(2, "Business name is required.").max(80),
  email: z.email("Enter a valid email address."),
  phone: z.string().trim().regex(/^[+()\d\s-]{7,20}$/, "Enter a valid phone number."),
  website: z.union([z.literal(""), z.url("Enter a full URL, e.g. https://example.com")]),
  address: z.string().trim().min(5, "Enter a business address.").max(200),
  taxId: z.string().trim().max(40),
})

export function BusinessForm({ value }: { value: Settings["business"] }) {
  const form = useForm<Settings["business"]>({ resolver: zodResolver(businessSchema), values: value })
  const { errors, isDirty } = form.formState

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((v) => {
        updateSettings("business", v)
        toast.success("Business profile saved")
      })}
    >
      <Panel title="Business profile" description="Shown on orders, invoices and across the workspace.">
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <FormField id="b-name" label="Business name" error={errors.name?.message}>
            <Input id="b-name" aria-invalid={!!errors.name} {...form.register("name")} />
          </FormField>
          <FormField id="b-email" label="Contact email" error={errors.email?.message}>
            <Input id="b-email" type="email" aria-invalid={!!errors.email} {...form.register("email")} />
          </FormField>
          <FormField id="b-phone" label="Phone" error={errors.phone?.message}>
            <Input id="b-phone" type="tel" aria-invalid={!!errors.phone} {...form.register("phone")} />
          </FormField>
          <FormField id="b-web" label="Website" hint="Optional" error={errors.website?.message}>
            <Input id="b-web" type="url" aria-invalid={!!errors.website} {...form.register("website")} />
          </FormField>
          <FormField id="b-address" label="Address" error={errors.address?.message} className="sm:col-span-2">
            <Textarea id="b-address" rows={2} aria-invalid={!!errors.address} {...form.register("address")} />
          </FormField>
          <FormField id="b-tax" label="Tax ID" hint="Optional" error={errors.taxId?.message}>
            <Input id="b-tax" {...form.register("taxId")} />
          </FormField>
        </div>
        <FormFooter dirty={isDirty} onReset={() => form.reset(value)} />
      </Panel>
    </form>
  )
}

const prefSchema = z.object({
  currency: z.enum(CURRENCY_CODES),
  lowStockThreshold: z.number({ error: "Enter a number." }).int("Use a whole number.").min(0, "Can't be negative.").max(10000),
  emailNotifications: z.boolean(),
  lowStockAlerts: z.boolean(),
  weeklyDigest: z.boolean(),
})

const toggles: { name: "emailNotifications" | "lowStockAlerts" | "weeklyDigest"; label: string; description: string }[] = [
  { name: "emailNotifications", label: "Order notifications", description: "Email me when a new order is placed." },
  { name: "lowStockAlerts", label: "Low-stock alerts", description: "Notify me when a product drops below its reorder level." },
  { name: "weeklyDigest", label: "Weekly digest", description: "A Monday summary of revenue, orders and stock." },
]

export function PreferencesForm({ value }: { value: Settings["preferences"] }) {
  const currencyNames = new Intl.DisplayNames(["en"], { type: "currency" })
  const form = useForm<Settings["preferences"]>({ resolver: zodResolver(prefSchema), values: value })
  const { errors, isDirty } = form.formState
  const { theme, setTheme } = useTheme()

  return (
    <div className="flex flex-col gap-6">
      <Panel title="Appearance" description="Applied immediately on this device.">
        <div className="p-5">
          <FormField id="pref-theme" label="Theme" className="max-w-xs">
            <Select value={theme ?? "light"} onValueChange={setTheme}>
              <SelectTrigger id="pref-theme" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="light">Light</SelectItem>
                <SelectItem value="dark">Dark</SelectItem>
                <SelectItem value="system">Match system</SelectItem>
              </SelectContent>
            </Select>
          </FormField>
        </div>
      </Panel>

      <form
        noValidate
        onSubmit={form.handleSubmit((v) => {
          updateSettings("preferences", v)
          toast.success("Preferences saved")
        })}
      >
        <Panel title="Operations" description="Defaults used across products, inventory and reporting.">
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <FormField id="pref-currency" label="Workspace currency" hint="Used to format prices, orders and reports">
              <Controller
                control={form.control}
                name="currency"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="pref-currency" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      {CURRENCY_CODES.map((code) => (
                        <SelectItem key={code} value={code}>
                          {code} — {currencyNames.of(code) ?? code}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>
            <FormField id="pref-threshold" label="Default reorder level" hint="For new products" error={errors.lowStockThreshold?.message}>
              <Input id="pref-threshold" type="number" min="0" step="1" aria-invalid={!!errors.lowStockThreshold} {...form.register("lowStockThreshold", { valueAsNumber: true })} />
            </FormField>
          </div>
          <ul className="divide-y divide-border border-t border-border">
            {toggles.map((t) => (
              <li key={t.name} className="flex items-center justify-between gap-6 px-5 py-4">
                <div>
                  <label htmlFor={`pref-${t.name}`} className="text-sm font-medium">{t.label}</label>
                  <p className="text-sm text-muted-foreground">{t.description}</p>
                </div>
                <Controller
                  control={form.control}
                  name={t.name}
                  render={({ field }) => <Switch id={`pref-${t.name}`} checked={field.value} onCheckedChange={field.onChange} />}
                />
              </li>
            ))}
          </ul>
          <p className="border-t border-border px-5 py-3 text-xs text-muted-foreground">
            Notifications are simulated in this demo — no emails are sent. Currency changes the display format only; amounts are not converted.
          </p>
          <FormFooter dirty={isDirty} onReset={() => form.reset(value)} />
        </Panel>
      </form>
    </div>
  )
}

const accountSchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(80),
  email: z.email("Enter a valid email address."),
  role: z.string(),
  timezone: z.string().min(1),
})

const timezones = ["America/New_York", "America/Chicago", "America/Los_Angeles", "Europe/London", "Europe/Berlin", "Asia/Singapore", "Australia/Sydney"]

export function AccountForm({ value }: { value: Settings["account"] }) {
  const form = useForm<Settings["account"]>({ resolver: zodResolver(accountSchema), values: value })
  const { errors, isDirty } = form.formState

  return (
    <form
      noValidate
      onSubmit={form.handleSubmit((v) => {
        updateSettings("account", v)
        toast.success("Account details saved")
      })}
    >
      <Panel title="Your account" description="Personal details for the workspace owner.">
        <div className="grid gap-4 p-5 sm:grid-cols-2">
          <FormField id="a-name" label="Full name" error={errors.name?.message}>
            <Input id="a-name" autoComplete="name" aria-invalid={!!errors.name} {...form.register("name")} />
          </FormField>
          <FormField id="a-email" label="Email" error={errors.email?.message}>
            <Input id="a-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...form.register("email")} />
          </FormField>
          <FormField id="a-role" label="Role" hint="Managed by workspace owner">
            <Input id="a-role" readOnly disabled {...form.register("role")} />
          </FormField>
          <FormField id="a-tz" label="Timezone">
            <Controller
              control={form.control}
              name="timezone"
              render={({ field }) => (
                <Select value={field.value} onValueChange={field.onChange}>
                  <SelectTrigger id="a-tz" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {timezones.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz.replace("_", " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </FormField>
        </div>
        <FormFooter dirty={isDirty} onReset={() => form.reset(value)} />
      </Panel>
    </form>
  )
}
