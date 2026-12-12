import type { Metadata } from "next"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Building2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { AcceptInvitationForm } from "./accept-invitation-form"

export const metadata: Metadata = { title: "Accept invitation · Merivo", robots: { index: false } }
type Invitation = { id: string; email: string; expires_at: string; workspaces?: { name?: string } | null }

export default async function AcceptInvitationPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in?next=/accept-invitation")

  const { data, error } = await supabase.functions.invoke("merivo-workspace-team", { body: { action: "list" } })
  const allInvitations = (data?.invitations ?? []) as Invitation[]
  const invitationId = user.user_metadata?.merivo_workspace_invitation
  const invitations = typeof invitationId === "string"
    ? allInvitations.filter(invitation => invitation.id === invitationId)
    : allInvitations
  const requiresPassword = user.user_metadata?.merivo_invitation_password_setup === true && typeof invitationId === "string" && invitations.some(invitation => invitation.id === invitationId)

  if (error || !invitations.length) {
    return <main className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12"><section className="w-full rounded-2xl border border-border bg-card p-7 text-center"><Building2 className="mx-auto size-9 text-primary"/><h1 className="mt-4 font-heading text-2xl font-bold">No active invitation found</h1><p className="mt-2 text-sm leading-6 text-muted-foreground">{error ? "We couldn't load your workspace invitation. Your account remains signed in; refresh or contact the workspace owner." : "This invitation may already have been accepted or may have expired. Ask the workspace owner to send a new one."}</p><Button asChild className="mt-5"><Link href="/workspace">Continue to Merivo</Link></Button></section></main>
  }

  return <AcceptInvitationForm invitations={invitations} requiresPassword={requiresPassword}/>
}
