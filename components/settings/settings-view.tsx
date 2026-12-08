"use client"

import { useState } from "react"
import { Download, RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader, PageSkeleton, Panel } from "@/components/dashboard/shared"
import { ResetDemoDialog } from "@/components/dashboard/reset-demo-dialog"
import { formatDate, formatNumber } from "@/lib/format"
import { useDemoState } from "@/lib/store"
import { AccountForm, BusinessForm, PreferencesForm } from "./settings-forms"

export function SettingsView() {
  const state = useDemoState()
  const [resetOpen, setResetOpen] = useState(false)
  if (!state) return <PageSkeleton rows={4} />

  function exportData() {
    if (!state) return
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `merivo-demo-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success("Export started", { description: "Your demo data is downloading as JSON." })
  }

  const counts = [
    { label: "Products", value: state.products.length },
    { label: "Orders", value: state.orders.length },
    { label: "Customers", value: state.customers.length },
    { label: "Stock movements", value: state.stockMovements.length },
  ]

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Settings" description="Manage your business profile, preferences and account." />
      <Tabs defaultValue="business" className="gap-6">
        <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
          <TabsTrigger value="business">Business</TabsTrigger>
          <TabsTrigger value="preferences">Preferences</TabsTrigger>
          <TabsTrigger value="account">Account</TabsTrigger>
          <TabsTrigger value="data">Demo data</TabsTrigger>
        </TabsList>
        <TabsContent value="business" className="max-w-3xl">
          <BusinessForm value={state.settings.business} />
        </TabsContent>
        <TabsContent value="preferences" className="max-w-3xl">
          <PreferencesForm value={state.settings.preferences} />
        </TabsContent>
        <TabsContent value="account" className="max-w-3xl">
          <AccountForm value={state.settings.account} />
        </TabsContent>
        <TabsContent value="data" className="flex max-w-3xl flex-col gap-6">
          <Panel title="Stored in this browser" description={`Sample data created ${formatDate(state.seededAt)} and saved to localStorage.`}>
            <dl className="grid grid-cols-2 divide-border sm:grid-cols-4 sm:divide-x">
              {counts.map((c) => (
                <div key={c.label} className="p-5">
                  <dt className="text-xs text-muted-foreground">{c.label}</dt>
                  <dd className="mt-1 font-heading text-2xl font-bold tabular-nums">{formatNumber(c.value)}</dd>
                </div>
              ))}
            </dl>
            <div className="flex items-center justify-between gap-4 border-t border-border px-5 py-4">
              <div>
                <p className="text-sm font-medium">Export data</p>
                <p className="text-sm text-muted-foreground">Download everything in the workspace as a JSON file.</p>
              </div>
              <Button variant="outline" onClick={exportData}>
                <Download data-icon="inline-start" />
                Export
              </Button>
            </div>
          </Panel>
          <Panel className="border-destructive/30">
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-heading font-semibold">Reset demo data</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Restore the original sample products, orders, customers and settings. This removes all changes made in this browser.
                </p>
              </div>
              <Button variant="destructive" onClick={() => setResetOpen(true)}>
                <RotateCcw data-icon="inline-start" />
                Reset data
              </Button>
            </div>
          </Panel>
        </TabsContent>
      </Tabs>
      <ResetDemoDialog open={resetOpen} onOpenChange={setResetOpen} />
    </div>
  )
}
