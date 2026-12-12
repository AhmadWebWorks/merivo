import { redirect } from "next/navigation"
import { Building2, Database, SlidersHorizontal, UserRound, Fingerprint, Download } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { CURRENCY_CODES } from "@/lib/types"
import { createClient } from "@/lib/supabase/server"
import { updateAccountProfile, updateWorkspaceSettings } from "../actions"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { WorkspaceThemeToggle } from "@/components/workspace/workspace-theme-toggle"

export const dynamic = "force-dynamic"
export const metadata = { title: "Workspace settings · Merivo", robots: { index: false } }
type SearchParams = Promise<{ saved?: string; profileSaved?: string; error?: string }>

export default async function WorkspaceSettingsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")
  const { data: membership } = await supabase.from("workspace_memberships").select("workspace_id,role").eq("user_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")
  const [{data:profile},{data:workspace},{count:products},{count:orders},{count:customers},{count:movements}] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id",user.id).maybeSingle(),
    supabase.from("workspaces").select("id,name,currency,timezone,settings").eq("id",membership.workspace_id).maybeSingle(),
    supabase.from("products").select("id",{count:"exact",head:true}).eq("workspace_id",membership.workspace_id),
    supabase.from("orders").select("id",{count:"exact",head:true}).eq("workspace_id",membership.workspace_id),
    supabase.from("customers").select("id",{count:"exact",head:true}).eq("workspace_id",membership.workspace_id),
    supabase.from("stock_movements").select("id",{count:"exact",head:true}).eq("workspace_id",membership.workspace_id),
  ])
  const canManage = ["owner","admin"].includes(membership.role)
  const settings = (workspace?.settings ?? {}) as any
  const business = settings.business ?? {}
  const preferences = settings.preferences ?? {}
  const name = profile?.full_name ?? ""
  const businessName = workspace?.name ?? ""
  const currency = workspace?.currency ?? "USD"
  const timezone = workspace?.timezone ?? "Asia/Karachi"
  const hidden = <><input type="hidden" name="full_name" value={name}/><input type="hidden" name="business_name" value={businessName}/><input type="hidden" name="currency" value={currency}/><input type="hidden" name="timezone" value={timezone}/><input type="hidden" name="business_email" value={business.email ?? ""}/><input type="hidden" name="business_phone" value={business.phone ?? ""}/><input type="hidden" name="business_website" value={business.website ?? ""}/><input type="hidden" name="business_address" value={business.address ?? ""}/><input type="hidden" name="business_tax_id" value={business.taxId ?? ""}/>{preferences.weeklyDigest && <input type="hidden" name="weekly_digest" value="on"/>}</>
  return <main className="mx-auto max-w-5xl space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-5"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Configuration</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Settings</h1><p className="mt-2 text-sm text-muted-foreground">One place to manage your business identity, daily preferences and account.</p></div><span className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium capitalize">{membership.role}</span></header>
    {params.profileSaved && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">Your account profile has been updated.</p>}
    {params.saved && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">Your workspace settings have been saved.</p>}
    {params.error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{params.error === "permission" ? "Only workspace owners and admins can change these settings." : params.error === "validation" ? "Please check the highlighted information and try again." : params.error === "profile" ? "Your profile could not be updated." : "Settings could not be saved. Please try again."}</p>}
    <Tabs defaultValue="business" className="gap-6">
      <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 sm:w-auto">
        <TabsTrigger value="business" className="gap-2"><Building2 className="size-4"/>Business</TabsTrigger>
        <TabsTrigger value="preferences" className="gap-2"><SlidersHorizontal className="size-4"/>Preferences</TabsTrigger>
        <TabsTrigger value="account" className="gap-2"><UserRound className="size-4"/>Account</TabsTrigger>
        <TabsTrigger value="data" className="gap-2"><Database className="size-4"/>Workspace data</TabsTrigger>
      </TabsList>
      <TabsContent value="business" className="max-w-3xl">
        <form action={updateWorkspaceSettings} className="overflow-hidden rounded-2xl border border-border bg-card">
          <input type="hidden" name="full_name" value={name}/>
          {preferences.emailNotifications && <input type="hidden" name="email_notifications" value="on"/>}
          {preferences.lowStockAlerts && <input type="hidden" name="low_stock_alerts" value="on"/>}
          <input type="hidden" name="default_reorder_level" value={String(preferences.defaultReorderLevel ?? 5)}/>
          {preferences.weeklyDigest && <input type="hidden" name="weekly_digest" value="on"/>}
          <div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Business profile</h2><p className="mt-1 text-xs text-muted-foreground">Business details can appear on invoices, receipts and customer communications.</p></div>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <label className="text-sm font-medium">Business name<input required name="business_name" defaultValue={businessName} disabled={!canManage} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60"/></label>
            <label className="text-sm font-medium">Contact email<input name="business_email" type="email" defaultValue={business.email ?? ""} disabled={!canManage} placeholder="hello@yourbusiness.com" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60"/></label>
            <label className="text-sm font-medium">Phone<input name="business_phone" type="tel" defaultValue={business.phone ?? ""} disabled={!canManage} placeholder="+92 ..." className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60"/></label>
            <label className="text-sm font-medium">Website<input name="business_website" type="url" defaultValue={business.website ?? ""} disabled={!canManage} placeholder="https://" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60"/></label>
            <label className="text-sm font-medium sm:col-span-2">Business address<textarea name="business_address" rows={2} disabled={!canManage} defaultValue={business.address ?? ""} className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm disabled:opacity-60"/></label>
            <label className="text-sm font-medium">Tax ID <span className="font-normal text-muted-foreground">· optional</span><input name="business_tax_id" defaultValue={business.taxId ?? ""} disabled={!canManage} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60"/></label>
            <label className="text-sm font-medium">Default currency<select name="currency" defaultValue={currency} disabled={!canManage} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60">{CURRENCY_CODES.map(code=><option key={code} value={code}>{code} — {new Intl.DisplayNames(["en"],{type:"currency"}).of(code) ?? code}</option>)}</select></label>
            <label className="text-sm font-medium sm:col-span-2">Workspace timezone<select name="timezone" defaultValue={timezone} disabled={!canManage} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60">{["Asia/Karachi","Asia/Dubai","Asia/Kolkata","Asia/Singapore","Europe/London","Europe/Berlin","America/New_York","America/Chicago","America/Los_Angeles","Australia/Sydney","UTC"].map(zone=><option key={zone} value={zone}>{zone}</option>)}</select><span className="mt-1 block text-xs font-normal text-muted-foreground">All dates and times use this IANA timezone.</span></label>
          </div>
          <div className="flex items-center justify-between border-t border-border bg-muted/30 px-5 py-4">{!canManage && <p className="text-xs text-muted-foreground">Only an owner or admin can edit business details.</p>}<Button type="submit" disabled={!canManage}>Save business profile</Button></div>
        </form>
      </TabsContent>
      <TabsContent value="preferences" className="max-w-3xl">
        <form action={updateWorkspaceSettings} className="overflow-hidden rounded-2xl border border-border bg-card">
          {hidden}
          <div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Workspace preferences</h2><p className="mt-1 text-xs text-muted-foreground">Set operational defaults and notification preferences for this workspace.</p></div>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <label className="text-sm font-medium">Default reorder level<input type="number" name="default_reorder_level" min="0" max="100000" step="1" defaultValue={preferences.defaultReorderLevel ?? 5} disabled={!canManage} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60"/><span className="mt-1 block text-xs font-normal text-muted-foreground">Suggested threshold for newly created products.</span></label>
            <div className="flex items-center justify-between rounded-xl border border-border p-3"><div><p className="text-sm font-medium">Order notifications</p><p className="text-xs text-muted-foreground">Email when a new order arrives.</p></div><input type="checkbox" name="email_notifications" defaultChecked={preferences.emailNotifications ?? true} disabled={!canManage} className="size-4 accent-primary"/></div>
            <div className="flex items-center justify-between rounded-xl border border-border p-3"><div><p className="text-sm font-medium">Low-stock alerts</p><p className="text-xs text-muted-foreground">Notify when stock reaches reorder level.</p></div><input type="checkbox" name="low_stock_alerts" defaultChecked={preferences.lowStockAlerts ?? true} disabled={!canManage} className="size-4 accent-primary"/></div>
            <div className="flex items-center justify-between rounded-xl border border-border p-3"><div><p className="text-sm font-medium">Weekly digest <span className="text-xs text-muted-foreground">· coming soon</span></p><p className="text-xs text-muted-foreground">Automated weekly summaries are not enabled yet.</p></div><input type="checkbox" checked={false} disabled className="size-4 accent-primary" aria-label="Weekly digest coming soon"/></div>
            <div className="flex items-center justify-between rounded-xl border border-border p-3 sm:col-span-2"><div><p className="text-sm font-medium">Appearance</p><p className="text-xs text-muted-foreground">Theme is applied immediately on this device.</p></div><WorkspaceThemeToggle/></div>
          </div>
          <div className="flex justify-end border-t border-border bg-muted/30 px-5 py-4"><Button type="submit" disabled={!canManage}>Save preferences</Button></div>
        </form>
      </TabsContent>
      <TabsContent value="account" className="max-w-3xl">
        <section className="overflow-hidden rounded-2xl border border-border bg-card"><div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Your account</h2><p className="mt-1 text-xs text-muted-foreground">Personal identity and access to this workspace.</p></div><form action={updateAccountProfile} className="border-b border-border p-5"><label className="block max-w-md text-sm font-medium">Full name<input required name="full_name" minLength={2} maxLength={120} defaultValue={name} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label><Button type="submit" size="sm" className="mt-3">Save profile</Button></form><dl className="grid gap-3 p-5 sm:grid-cols-2"><div className="rounded-xl bg-muted/50 p-4"><dt className="text-xs text-muted-foreground">Full name</dt><dd className="mt-1 text-sm font-semibold">{name || "Not set"}</dd></div><div className="rounded-xl bg-muted/50 p-4"><dt className="text-xs text-muted-foreground">Sign-in email</dt><dd className="mt-1 break-all text-sm font-semibold">{user.email}</dd></div><div className="rounded-xl bg-muted/50 p-4"><dt className="text-xs text-muted-foreground">Workspace role</dt><dd className="mt-1 text-sm font-semibold capitalize">{membership.role}</dd></div><div className="rounded-xl bg-muted/50 p-4"><dt className="text-xs text-muted-foreground">Workspace</dt><dd className="mt-1 text-sm font-semibold">{businessName}</dd></div></dl><div className="border-t border-border px-5 py-4"><p className="text-xs text-muted-foreground">To change your sign-in email or password, use the secure account recovery flow. These credentials are never edited as ordinary workspace preferences.</p><Button asChild variant="outline" className="mt-3"><Link href="/forgot-password">Manage password</Link></Button></div></section>
      </TabsContent>
      <TabsContent value="data" className="max-w-3xl">
        <section className="overflow-hidden rounded-2xl border border-border bg-card"><div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Workspace data</h2><p className="mt-1 text-xs text-muted-foreground">Live records belonging to this business workspace.</p></div><div className="grid grid-cols-2 divide-x divide-y divide-border sm:grid-cols-4 sm:divide-y-0">{[{label:"Products",value:products??0},{label:"Orders",value:orders??0},{label:"Customers",value:customers??0},{label:"Stock movements",value:movements??0}].map(item=><div key={item.label} className="p-5"><p className="text-xs text-muted-foreground">{item.label}</p><p className="mt-1 font-heading text-2xl font-bold tabular-nums">{item.value.toLocaleString()}</p></div>)}</div><div className="border-t border-border p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><div className="flex items-center gap-2"><Fingerprint className="size-4 text-muted-foreground"/><p className="text-sm font-medium">Workspace ID</p></div><code className="mt-2 block break-all text-xs text-muted-foreground">{workspace?.id}</code></div><Button asChild variant="outline"><a href="/workspace/settings/export"><Download className="mr-2 size-4"/>Export workspace data</a></Button></div><p className="mt-3 text-xs text-muted-foreground">A JSON backup of your workspace records. Your data stays separate from the public sample-data demo. Destructive demo reset actions are not available for real business data.</p></div></section>
      </TabsContent>
    </Tabs>
    <p className="text-xs text-muted-foreground">Currency changes formatting only. It does not perform foreign-exchange conversion.</p>
  </main>
}