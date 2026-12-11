"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { Building2, KeyRound, Loader2, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { createClient } from "@/lib/supabase/client"

export function AcceptInvitationForm() {
  const router = useRouter()
  const [password, setPassword] = useState("")
  const [confirm, setConfirm] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError("")
    if (password.length < 8) {
      setError("Use at least 8 characters for your password.")
      return
    }
    if (password !== confirm) {
      setError("The passwords do not match.")
      return
    }
    setLoading(true)
    const supabase = createClient()
    const { error: updateError } = await supabase.auth.updateUser({ password })
    if (updateError) {
      setError(updateError.message)
      setLoading(false)
      return
    }
    router.replace("/workspace")
    router.refresh()
  }

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-md items-center px-4 py-12">
      <section className="w-full rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Building2 className="size-5" />
        </div>
        <p className="mt-5 text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace invitation</p>
        <h1 className="mt-2 font-heading text-2xl font-bold">Join Ahmad Electronics</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Your email has been confirmed for this invitation. Create your Merivo password to finish setting up your team account in the Ahmad Electronics workspace.
        </p>
        <div className="mt-5 rounded-xl border border-border bg-secondary/60 p-3">
          <p className="text-sm font-semibold">Ahmad Electronics</p>
          <p className="mt-0.5 text-xs text-muted-foreground">You’re joining an existing workspace. You won’t need to create a separate business workspace.</p>
        </div>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">Create password<Input required type="password" autoComplete="new-password" minLength={8} value={password} onChange={event=>setPassword(event.target.value)} className="mt-1.5 h-11"/></label>
          <label className="block text-sm font-medium">Confirm password<Input required type="password" autoComplete="new-password" minLength={8} value={confirm} onChange={event=>setConfirm(event.target.value)} className="mt-1.5 h-11"/></label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={loading} className="w-full h-11">{loading ? <Loader2 className="mr-2 size-4 animate-spin"/> : <ShieldCheck className="mr-2 size-4"/>}Create account & join workspace</Button>
        </form>
      </section>
    </main>
  )
}
