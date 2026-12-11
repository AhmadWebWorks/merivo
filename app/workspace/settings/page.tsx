import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, Settings2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CURRENCY_CODES } from "@/lib/types"
import { createClient } from "@/lib/supabase/server"
import { updateWorkspaceSettings } from "../actions"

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
    supabase.from("workspaces").select("name,currency,timezone").eq("id", membership.workspace_id).maybeSingle(),
  ])
  const canManage = membership.role === "owner" || membership.role === "admin"
  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Preferences</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Settings</h1><p className="mt-2 text-sm text-muted-foreground">Manage your business identity and regional defaults.</p></div><Button asChild variant="outline"><Link href="/workspace"><ArrowLeft className="mr-2 size-4"/>Overview</Link></Button></div>
      {params.saved && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">Workspace settings saved.</p>}
      {params.error && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{params.error === "permission" ? "Only workspace owners and admins can change business settings." : params.error === "validation" ? "Check the name, currency code and timezone fields." : "Settings could not be saved. Please try again."}</p>}
      <section className="mt-8 rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Settings2 className="size-5"/></div><div><h2 className="font-semibold">Business profile</h2><p className="text-xs text-muted-foreground">Changes apply to this workspace only.</p></div></div>
        <form action={updateWorkspaceSettings} className="mt-6 space-y-5">
          <label className="block text-sm font-medium">Your name<input name="full_name" required minLength={2} maxLength={120} defaultValue={profile?.full_name ?? ""} className="mt-1.5 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
          <div className="border-t border-border pt-5"><p className="mb-4 text-sm font-semibold">Business settings</p>
            <label className="block text-sm font-medium">Business name<input name="business_name" required minLength={2} maxLength={120} defaultValue={workspace?.name ?? ""} disabled={!canManage} className="mt-1.5 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60"/></label>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium">Default currency<select name="currency" defaultValue={workspace?.currency ?? "USD"} disabled={!canManage} className="mt-1.5 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60">{CURRENCY_CODES.map(code => <option key={code} value={code}>{code}</option>)}</select></label>
              <label className="block text-sm font-medium">Timezone<input name="timezone" required maxLength={80} defaultValue={workspace?.timezone ?? "UTC"} disabled={!canManage} placeholder="Asia/Karachi" className="mt-1.5 h-11 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-60"/></label>
            </div>
          </div>
          {canManage ? <Button type="submit">Save settings</Button> : <p className="text-sm text-muted-foreground">Your role is {membership.role}. Ask a workspace owner or admin to change business settings.</p>}
        </form>
      </section>
      <p className="mt-5 text-xs text-muted-foreground">Currency selection controls display and formatting. It does not perform live foreign-exchange conversion.</p>
    </main>
  )
}
