import Link from "next/link"
import { redirect } from "next/navigation"
import { UserPlus, Users, ShieldCheck, Trash2, MailCheck, Building2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { inviteWorkspaceMember, acceptWorkspaceInvitation, cancelWorkspaceInvitation, removeWorkspaceMember } from "./actions"

export const dynamic = "force-dynamic"
export const metadata = { title: "Team members · Merivo", robots: { index: false } }

type SearchParams = Promise<{ error?: string; success?: string }>
type TeamMember = { id: string; user_id: string; role: string; created_at: string; full_name: string; email: string }
type Invitation = { id: string; email: string; expires_at: string; workspaces?: { name?: string } | null }
type OutgoingInvitation = { id: string; email: string; expires_at: string }

export default async function WorkspaceTeamPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: claimsResult } = await supabase.auth.getClaims()
  const claims = claimsResult?.claims
  const user = claims?.sub ? { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "" } : null
  if (!user) redirect("/sign-in")
  const { data, error } = await supabase.functions.invoke("merivo-workspace-team", { body: { action: "list" } })
  const members = (data?.members ?? []) as TeamMember[]
  const invitations = (data?.invitations ?? []) as Invitation[]
  const outgoingInvitations = (data?.outgoing_invitations ?? []) as OutgoingInvitation[]
  const pendingCount = Number(data?.pending_count ?? 0)
  const isOwner = data?.is_owner === true
  const limit = data?.member_limit as number | null
  const isPremium = data?.plan === "premium"
  const occupiedSeats = members.length + pendingCount
  const successMessage = params.success === "invited" ? "Invitation email sent. Your teammate can accept it from their email." : params.success === "removed" ? "Team member removed." : params.success === "cancelled" ? "Pending invitation cancelled and its seat released." : null

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · People</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Team members</h1><p className="mt-2 text-sm text-muted-foreground">Invite people to collaborate inside this business workspace.</p></div>
        <Button asChild variant="outline"><Link href="/workspace">Back to overview</Link></Button>
      </div>

      {params.error && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{params.error}</p>}
      {successMessage && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">{successMessage}</p>}
      {error && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">Team information could not be loaded. Refresh the page or try again later.</p>}

      {invitations.length > 0 && (
        <section className="mt-8 rounded-2xl border border-primary/30 bg-primary/5 p-5 sm:p-6">
          <div className="flex items-center gap-3"><MailCheck className="size-5 text-primary"/><div><h2 className="font-semibold">Workspace invitations</h2><p className="text-xs text-muted-foreground">Accept an invitation to join a business workspace.</p></div></div>
          <div className="mt-4 space-y-3">
            {invitations.map(invitation => <div key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-4">
              <div className="flex min-w-0 items-center gap-3"><Building2 className="size-5 shrink-0 text-muted-foreground"/><div><p className="font-medium">{invitation.workspaces?.name || "Business workspace"}</p><p className="text-xs text-muted-foreground">Invitation for {invitation.email} · Expires {new Date(invitation.expires_at).toLocaleDateString()}</p></div></div>
              <form action={acceptWorkspaceInvitation}><input type="hidden" name="invitation_id" value={invitation.id}/><Button type="submit" size="sm">Accept invitation</Button></form>
            </div>)}
          </div>
        </section>
      )}

      {isOwner && <>
        <section className="mt-8 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><Users className="size-5"/></div><div><h2 className="font-semibold">Workspace capacity</h2><p className="text-xs text-muted-foreground">{isPremium ? "Premium workspace · up to five people including the owner." : "Free workspace · owner only. Upgrade to Premium to invite a team."}</p></div></div>
            <p className="text-lg font-semibold tabular-nums">{occupiedSeats} <span className="text-sm font-normal text-muted-foreground">/ {limit ?? 5}</span></p>
          </div>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary transition-all" style={{ width: limit ? `${Math.min(100, occupiedSeats / limit * 100)}%` : "100%" }}/></div>
          {pendingCount > 0 && <p className="mt-2 text-xs text-muted-foreground">{pendingCount} pending invitation{pendingCount === 1 ? "" : "s"} reserve {pendingCount === 1 ? "a place" : "places"} in this workspace.</p>}
        </section>

        {isPremium ? <section className="mt-6 rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="flex items-center gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><UserPlus className="size-5"/></div><div><h2 className="font-semibold">Invite a teammate</h2><p className="text-xs text-muted-foreground">They do not need to create a business workspace of their own.</p></div></div>
          <form action={inviteWorkspaceMember} className="mt-5 flex flex-col gap-3 sm:flex-row">
            <label className="min-w-0 flex-1"><span className="mb-1.5 block text-sm font-medium">Employee email</span><input name="email" type="email" required maxLength={254} placeholder="teammate@example.com" className="h-10 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"/></label>
            <div className="flex items-end"><Button type="submit" disabled={limit !== null && occupiedSeats >= limit} className="w-full sm:w-auto"><MailCheck className="mr-2 size-4"/>Send invitation</Button></div>
          </form>
          <p className="mt-3 text-xs leading-5 text-muted-foreground">New teammates can create a Merivo login from the invitation email; their account will be connected directly to this workspace. Existing accounts receive a secure sign-in link and can accept the invitation after signing in. Free workspaces allow only the owner. Premium workspaces allow up to 5 people total, including the owner.</p>
          {limit !== null && occupiedSeats >= limit && <p className="mt-2 text-xs font-medium text-destructive">Your {isPremium ? "Premium" : "Free"} workspace has reached its {limit}-person capacity, including pending invitations.</p>}
        </section> : <section className="mt-6 rounded-2xl border border-border bg-card p-5 sm:p-6"><div className="flex items-start gap-3"><div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary"><ShieldCheck className="size-5"/></div><div><h2 className="font-semibold">Team invitations are a Premium feature</h2><p className="mt-1 text-sm leading-6 text-muted-foreground">Free workspaces are owner-only. Upgrade to Premium to invite up to four additional people (five total, including the owner).</p><Button asChild size="sm" className="mt-4"><Link href="/workspace/billing">View Premium plan</Link></Button></div></div></section>}
      </>}

      {isOwner && outgoingInvitations.length > 0 && <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Pending invitations</h2><p className="mt-1 text-xs text-muted-foreground">These invitations reserve your available team seats.</p></div>
        <div className="divide-y divide-border">{outgoingInvitations.map(invitation => <div key={invitation.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"><div><p className="text-sm font-medium">{invitation.email}</p><p className="text-xs text-muted-foreground">Expires {new Date(invitation.expires_at).toLocaleDateString()}</p></div><div className="flex items-center gap-2"><span className="rounded-full border border-border px-2.5 py-1 text-xs text-muted-foreground">Awaiting response</span><form action={cancelWorkspaceInvitation}><input type="hidden" name="invitation_id" value={invitation.id}/><Button type="submit" variant="outline" size="sm" className="text-destructive hover:text-destructive">Cancel</Button></form></div></div>)}</div>
      </section>}

      {isOwner && <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="border-b border-border px-5 py-4"><h2 className="font-semibold">People with access</h2><p className="mt-1 text-xs text-muted-foreground">Only workspace owners can add or remove members.</p></div>
        {members.length ? <div className="divide-y divide-border">{members.map(member => <div key={member.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
          <div className="flex min-w-0 items-center gap-3"><div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">{(member.full_name || member.email || "?").slice(0,1).toUpperCase()}</div><div className="min-w-0"><p className="truncate text-sm font-medium">{member.full_name}</p><p className="truncate text-xs text-muted-foreground">{member.email}</p></div></div>
          <div className="flex items-center gap-3"><span className="inline-flex items-center gap-1.5 rounded-full border border-border px-2.5 py-1 text-xs font-medium capitalize">{member.role === "owner" ? <ShieldCheck className="size-3.5"/> : null}{member.role}</span>{member.role !== "owner" && <form action={removeWorkspaceMember}><input type="hidden" name="user_id" value={member.user_id}/><Button type="submit" variant="outline" size="sm" className="text-destructive hover:text-destructive"><Trash2 className="mr-1.5 size-3.5"/>Remove</Button></form>}</div>
        </div>)}</div> : <div className="p-8 text-center text-sm text-muted-foreground">No team members could be found.</div>}
      </section>}
      <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-muted-foreground"><ShieldCheck className="mt-0.5 size-4 shrink-0"/>Invitation acceptance and member limits are checked server-side. The Free-plan limit is also enforced by the database.</p>
    </main>
  )
}
