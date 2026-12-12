import Link from "next/link"
import { redirect } from "next/navigation"
import { Building2, Database, Fingerprint, SlidersHorizontal, UserRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CURRENCY_CODES } from "@/lib/types"
import { createClient } from "@/lib/supabase/server"
import { updateWorkspaceSettings } from "../actions"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { WorkspaceThemeToggle } from "@/components/workspace/workspace-theme-toggle"

export const dynamic = "force-dynamic"
export const metadata = { title: "Workspace settings · Merivo", robots: { index: false } }

type SearchParams = Promise<{ saved?: string; error?: string }>

export default async function WorkspaceSettingsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: claimsResult } = await supabase.auth.getClaims()
  const claims = claimsResult?.claims
  const user = claims?.sub ? { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "" } : null
  if (!user) redirect("/sign-in")
  const { data: membership } = await supabase.from("workspace_memberships").select("workspace_id, role").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")
  const [{ data: profile }, { data: workspace }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("workspaces").select("id,name,currency,timezone").eq("id", membership.workspace_id).maybeSingle(),
  ])
  const canManage = membership.role === "owner" || membership.role === "admin"
  const [{ count: productCount }, { count: orderCount }, { count: customerCount }] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }).eq("workspace_id", membership.workspace_id),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("workspace_id", membership.workspace_id),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("workspace_id", membership.workspace_id),
  ])
  return (
    <main className="mx-auto max-w-5xl space-y-6">
      <section className="flex flex-wrap items-end justify-between gap-4 border-b border-border/70 pb-5">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Configuration</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Settings</h1><p className="mt-2 text-sm text-muted-foreground">Manage your business profile, preferences and account.</p></div>
        <span className="rounded-lg border border-border bg-card px-3 py-2 text-xs font-medium capitalize text-muted-foreground">{membership.role}</span>
      </section>
      {params.saved && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">Workspace settings saved.</p>}
      {params.error && <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{params.error === "permission" ? "Only workspace owners and admins can change business settings." : params.error === "validation" ? "Check the name, currency code and timezone fields." : "Settings could not be saved. Please try again."}</p>}
      <Tabs defaultValue="business" className="gap-6">
        <TabsList className="h-auto w-full justify-start gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 sm:w-auto">
          <TabsTrigger value="business" className="gap-2"><Building2 className="size-4"/>Business</TabsTrigger>
          <TabsTrigger value="preferences" className="gap-2"><SlidersHorizontal className="size-4"/>Preferences</TabsTrigger>
          <TabsTrigger value="account" className="gap-2"><UserRound className="size-4"/>Account</TabsTrigger>
          <TabsTrigger value="data" className="gap-2"><Database className="size-4"/>Workspace data</TabsTrigger>
        </TabsList>
        <TabsContent value="business" className="max-w-3xl">
          <section className="rounded-2xl border border-border bg-card p-6">
            <div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Building2 className="size-5"/></div><div><h2 className="font-semibold">Business profile</h2><p className="text-xs text-muted-foreground">Your workspace identity and regional defaults.</p></div></div>
            <form action={updateWorkspaceSettings} className="mt-6 space-y-5">
              <label className="block text-sm font-medium">Your name<input name="full_name" required minLength={2} maxLength={120} defaultValue={profile?.full_name ?? ""} className="mt-1.5 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
              <div className="border-t border-border pt-5"><p className="mb-4 text-sm font-semibold">Business settings</p>
                <label className="block text-sm font-medium">Business name<input name="business_name" required minLength={2} maxLength={120} defaultValue={workspace?.name ?? ""} disabled={!canManage} className="mt-1.5 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60"/></label>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium">Default currency<select name="currency" defaultValue={workspace?.currency ?? "USD"} disabled={!canManage} className="mt-1.5 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60">{CURRENCY_CODES.map(code => <option key={code} value={code}>{code}</option>)}</select></label>
                  <label className="block text-sm font-medium">Timezone<input name="timezone" required maxLength={80} defaultValue={workspace?.timezone ?? "Asia/Karachi"} disabled={!canManage} placeholder="Asia/Karachi" className="mt-1.5 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60"/></label>
                </div>
              </div>
              {canManage ? <Button type="submit">Save changes</Button> : <p className="text-sm text-muted-foreground">Your role is {membership.role}. Ask an owner or admin to change business settings.</p>}
            </form>
          </section>
        </TabsContent>
        <TabsContent value="preferences" className="max-w-3xl">
          <section className="rounded-2xl border border-border bg-card p-6"><div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><SlidersHorizontal className="size-5"/></div><div><h2 className="font-semibold">Appearance</h2><p className="text-xs text-muted-foreground">Choose how Merivo looks on this device.</p></div></div><div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border p-4"><div><p className="text-sm font-medium">Color theme</p><p className="mt-1 text-xs text-muted-foreground">Switch between light and dark mode.</p></div><WorkspaceThemeToggle/></div><p className="mt-4 text-xs text-muted-foreground">Currency and timezone are managed in the Business tab and apply across workspace reports and receipts.</p></section>
        </TabsContent>
        <TabsContent value="account" className="max-w-3xl">
          <section className="rounded-2xl border border-border bg-card p-6"><div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><UserRound className="size-5"/></div><div><h2 className="font-semibold">Your account</h2><p className="text-xs text-muted-foreground">Signed-in identity and workspace access.</p></div></div><dl className="mt-6 grid gap-4 sm:grid-cols-2"><div className="rounded-xl bg-muted/50 p-4"><dt className="text-xs text-muted-foreground">Full name</dt><dd className="mt-1 text-sm font-semibold">{profile?.full_name || "Not set"}</dd></div><div className="rounded-xl bg-muted/50 p-4"><dt className="text-xs text-muted-foreground">Email address</dt><dd className="mt-1 break-all text-sm font-semibold">{user.email}</dd></div><div className="rounded-xl bg-muted/50 p-4"><dt className="text-xs text-muted-foreground">Workspace role</dt><dd className="mt-1 text-sm font-semibold capitalize">{membership.role}</dd></div><div className="rounded-xl bg-muted/50 p-4"><dt className="text-xs text-muted-foreground">Workspace</dt><dd className="mt-1 text-sm font-semibold">{workspace?.name}</dd></div></dl></section>
        </TabsContent>
        <TabsContent value="data" className="max-w-3xl">
          <section className="rounded-2xl border border-border bg-card p-6"><div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Database className="size-5"/></div><div><h2 className="font-semibold">Workspace data</h2><p className="text-xs text-muted-foreground">Live records stored securely for this business.</p></div></div><div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3"><div className="rounded-xl border border-border p-4"><p className="text-xs text-muted-foreground">Products</p><p className="mt-2 text-2xl font-bold tabular-nums">{productCount ?? 0}</p></div><div className="rounded-xl border border-border p-4"><p className="text-xs text-muted-foreground">Orders</p><p className="mt-2 text-2xl font-bold tabular-nums">{orderCount ?? 0}</p></div><div className="rounded-xl border border-border p-4"><p className="text-xs text-muted-foreground">Customers</p><p className="mt-2 text-2xl font-bold tabular-nums">{customerCount ?? 0}</p></div></div><div className="mt-5 rounded-xl border border-border bg-muted/40 p-4"><div className="flex items-center gap-2"><Fingerprint className="size-4 text-muted-foreground"/><p className="text-xs font-semibold">Workspace ID</p></div><code className="mt-2 block break-all text-xs text-muted-foreground">{workspace?.id}</code></div><p className="mt-4 text-xs text-muted-foreground">Your business records are separate from the public sample-data demo. Demo reset controls are intentionally not available inside an authenticated workspace.</p></section>
        </TabsContent>
      </Tabs>
      <p className="text-xs text-muted-foreground">Currency selection controls display and formatting. It does not perform live foreign-exchange conversion.</p>
    </main>
  )
}
