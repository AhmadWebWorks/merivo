"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Building2, Loader2, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"

type Invitation = { id: string; email: string; expires_at: string; workspaces?: { name?: string } | null }

export function AcceptInvitationForm({ invitations, requiresPassword }: { invitations: Invitation[]; requiresPassword: boolean }) {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function submit(event: FormEvent<HTMLFormElement>, invitationId: string) {
    event.preventDefault()
    setError("")
    if (requiresPassword && password.length < 8) {
      setError("Use at least 8 characters for your password.")
      return
    }
    if (requiresPassword && password !== confirm) {
      setError("The passwords do not match.")
      return
    }

    setLoading(true)
    const supabase = createClient()

    if (requiresPassword) {
      const { error: updateError } = await supabase.auth.updateUser({ password })
      if (updateError) {
        setError(updateError.message)
        setLoading(false)
        return
      }
    }

    const { data, error: acceptError } = await supabase.functions.invoke("merivo-workspace-team", {
      body: { action: "accept", invitation_id: invitationId },
    })
    if (acceptError || data?.error) {
      setError(data?.error ?? "Your account is authenticated, but the invitation could not be accepted. Please try again.")
      setLoading(false)
      return
    }

    router.replace("/workspace?joined=1")
    router.refresh()
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl items-center px-4 py-12">
      <section className="w-full rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Building2 className="size-5"/></div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace invitation</p>
        <h1 className="mt-2 font-heading text-2xl font-bold">{requiresPassword ? "Set your password to join" : "Accept your workspace invitation"}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{requiresPassword ? "Create and confirm a password for your new Merivo account, then join the business workspace that invited you." : "Your secure email link has signed you in. Accept the invitation below to join the business workspace that invited you."}</p>

        <div className="mt-6 space-y-3">
          {invitations.map(invitation => (
            <form key={invitation.id} onSubmit={event => submit(event, invitation.id)} className="rounded-xl border border-border p-4">
              <p className="font-semibold">{invitation.workspaces?.name || "Business workspace"}</p>
              <p className="mt-1 text-xs text-muted-foreground">Invitation for {invitation.email} · Expires {new Date(invitation.expires_at).toLocaleDateString()}</p>
              {requiresPassword && <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="block text-sm font-medium">Create password<Input required type="password" autoComplete="new-password" minLength={8} value={password} onChange={event=>setPassword(event.target.value)} className="mt-1.5 h-11"/></label>
                <label className="block text-sm font-medium">Confirm password<Input required type="password" autoComplete="new-password" minLength={8} value={confirm} onChange={event=>setConfirm(event.target.value)} className="mt-1.5 h-11"/></label>
              </div>}
              {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
              <Button type="submit" disabled={loading} className="mt-4 w-full h-11">{loading ? <Loader2 className="mr-2 size-4 animate-spin"/> : <ShieldCheck className="mr-2 size-4"/>}{requiresPassword ? "Set password & join workspace" : "Accept invitation & join workspace"}</Button>
            </form>
          ))}
        </div>
        <p className="mt-5 text-xs text-muted-foreground">You will join the workspace named above. You do not need to create a separate business workspace.</p>
        <p className="mt-4 text-center text-sm"><Link href="/sign-in" className="font-medium text-primary hover:underline">Back to sign in</Link></p>
      </section>
    </main>
  )
}
