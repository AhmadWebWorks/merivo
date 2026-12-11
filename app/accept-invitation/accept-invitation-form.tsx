"use client"

import { useState, type FormEvent } from "react"
import { useRouter } from "next/navigation"
import { KeyRound, Loader2, ShieldCheck } from "lucide-react"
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
        <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><KeyRound className="size-5"/></div>
        <h1 className="mt-5 font-heading text-2xl font-bold">Finish setting up your account</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Choose a password to secure your Merivo login. Your account will be connected to the business workspace that invited you.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <label className="block text-sm font-medium">Create password<Input required type="password" autoComplete="new-password" minLength={8} value={password} onChange={event=>setPassword(event.target.value)} className="mt-1.5 h-11"/></label>
          <label className="block text-sm font-medium">Confirm password<Input required type="password" autoComplete="new-password" minLength={8} value={confirm} onChange={event=>setConfirm(event.target.value)} className="mt-1.5 h-11"/></label>
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
          <Button type="submit" disabled={loading} className="w-full h-11">{loading ? <Loader2 className="mr-2 size-4 animate-spin"/> : <ShieldCheck className="mr-2 size-4"/>}Secure account & continue</Button>
        </form>
      </section>
    </main>
  )
}
