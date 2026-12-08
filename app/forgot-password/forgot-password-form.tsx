"use client"

import { useState } from "react"
import Link from "next/link"
import { toast } from "sonner"
import { Loader2, Mail } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FormField } from "@/components/form-field"
import { createClient } from "@/lib/supabase/client"

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/callback?next=/update-password`,
    })
    setLoading(false)
    if (error) {
      toast.error("We couldn't send the recovery email", { description: error.message })
      return
    }
    setSent(true)
  }

  return (
    <div className="w-full max-w-sm">
      <div className="mb-6 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Mail className="size-5" /></div>
      <h1 className="text-2xl font-bold">Reset your password</h1>
      <p className="mt-2 text-sm leading-6 text-muted-foreground">Enter the email linked to your Merivo account. We'll send a secure recovery link.</p>
      {sent ? (
        <p className="mt-6 rounded-lg border border-border bg-muted p-4 text-sm">If an account exists for that address, a recovery link has been sent. Check your inbox.</p>
      ) : (
        <form onSubmit={submit} className="mt-6 flex flex-col gap-4">
          <FormField id="recovery-email" label="Email address">
            <Input id="recovery-email" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} />
          </FormField>
          <Button type="submit" disabled={loading || !email.trim()}>{loading && <Loader2 className="mr-2 size-4 animate-spin" />}Send recovery link</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm text-muted-foreground"><Link className="font-medium text-primary hover:underline" href="/sign-in">Back to sign in</Link></p>
    </div>
  )
}
