import Link from "next/link"
import { redirect } from "next/navigation"
import { UserPlus, Users, ShieldCheck, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { addWorkspaceMember, removeWorkspaceMember } from "./actions"

export const dynamic = "force-dynamic"
export const metadata = { title: "Team members · Merivo", robots: { index: false } }

type SearchParams = Promise<{ error?: string; success?: string }>
type TeamMember = { id: string; user_id: string; role: string; created_at: string; full_name: string; email: string }

export default async function WorkspaceTeamPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")
  const { data, error } = await supabase.functions.invoke("merivo-workspace-team", { body: { action: "list" } })
  const members = (data?.members ?? []) as TeamMember[]
  const isOwner = members.some((member) => member.user_id === user.id && member.role === "owner")
  const limit = data?.member_limit as number | null
  const isPremium = data?.plan === "premium"
  const errorMessage = params.error
  const successMessage = params.success === "added" ? "Team member added successfully." : params.success === "removed" ? "Team member removed." : null

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · People</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Team members</h1><p className="mt-2 text-sm text-muted-foreground">Manage who can access this business workspace.</p></div>
        <Button asChild variant="outline"><Link href="/workspace">Back to overview</Link></Button>
      </div>

      {errorMessage && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{errorMessage}</p>}
      {successMessage && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">{successMessage}</p>}
      {(error || data?.error) && !errorMessage && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">Team information could not be loaded. Refresh the page or try again later.</p>}

      <section className="mt-8 rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Users className="size-5"/></div><div><h2 className="font-semibold">Workspace capacity</h2><p className="text-xs text-muted-foreground">{isPremium ? "Premium workspace" : "Free plan includes the owner and one additional member."}</p></div></div>
          <p className="text-lg font-semibold tabular-nums">{members.length} <span className="text-sm font-normal text-muted-foreground">/ {limit ?? "Unlimited"}</span></p>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: limit ? `${Math.min(100, members.length / limit * 100)}%` : "100%" }}/></div>
      </section>

      {isOwner && (
        <section className="mt-6 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><UserPlus className="size-5"/></div><div><h2 className="font-semibold">Add a team member</h2><p className="text-xs text-muted-foreground">Add an existing, email-verified Merivo account to this workspace.</p></div></div>
          <form action={addWorkspaceMember} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <label className="min-w-0 flex-1"><span className="mb-1.5 block text-sm font-medium">Member email</span><input name="email" type="email" required maxLength={254} placeholder="teammate@example.com" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"/></label>
            <div className="flex items-end"><Button type="submit" disabled={!isPremium && members.length >= 2} className="w-full sm:w-auto"><UserPlus className="mr-2 size-4"/>Add member</Button></div>
          </form>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">The person must already have a Merivo account and a verified email address. New-user email invitations are not available yet. {(!isPremium && members.length >= 2) ? "Your Free workspace has reached its 2-member limit." : "Free workspaces can have up to 2 members, including the owner."}</p>
        </section>
      )}

      <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4"><h2 className="font-semibold">People with access</h2><p className="mt-1 text-xs text-muted-foreground">Only workspace owners can add or remove members.</p></div>
        {members.length ? <div className="divide-y divide-border">{members.map((member) => (
          <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="flex min-w-0 items-center gap-3"><div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">{(member.full_name || member.email || "?").slice(0,1).toUpperCase()}</div><div className="min-w-0"><p className="truncate text-sm font-medium">{member.full_name}</p><p className="truncate text-xs text-muted-foreground">{member.email}</p></div></div>
            <div className="flex items-center gap-3"><span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-medium capitalize">{member.role === "owner" ? <ShieldCheck className="size-3.5"/> : null}{member.role}</span>{isOwner && member.role !== "owner" && <form action={removeWorkspaceMember}><input type="hidden" name="user_id" value={member.user_id}/><Button type="submit" variant="outline" size="sm" className="text-destructive hover:text-destructive"><Trash2 className="mr-1.5 size-3.5"/>Remove</Button></form>}</div>
          </div>
        ))}</div> : <div className="p-8 text-center text-sm text-muted-foreground">No team members could be found.</div>}
      </section>
      <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0"/>Membership changes are checked server-side and the Free-plan limit is also enforced by the database.</p>
    </main>
  )
}
