"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"
import { Info, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { FormField } from "@/components/form-field"
import { createClient } from "@/lib/supabase/client"

const signInSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
})

const signUpSchema = signInSchema.extend({
  name: z.string().trim().min(2, "Please enter your full name."),
  business: z.string().trim().min(2, "Please enter your business name."),
})

type SignUpValues = z.infer<typeof signUpSchema>

export function AuthForm({ mode }: { mode: "sign-in" | "sign-up" }) {
  const router = useRouter()
  const isSignUp = mode === "sign-up"
  const form = useForm<SignUpValues>({
    resolver: zodResolver(isSignUp ? signUpSchema : (signInSchema as unknown as typeof signUpSchema)),
    defaultValues: { name: "", business: "", email: "", password: "" },
  })
  const { errors, isSubmitting } = form.formState

  async function onSubmit(values: SignUpValues) {
    const supabase = createClient()

    if (isSignUp) {
      const { data, error } = await supabase.auth.signUp({
        email: values.email,
        password: values.password,
        options: {
          data: {
            full_name: values.name.trim(),
            business_name: values.business.trim(),
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=/workspace`,
        },
      })

      if (error) {
        toast.error("We couldn't create your account", { description: error.message })
        return
      }

      if (data.session) {
        // A session immediately after signup means email confirmation is disabled.
        // Never allow registration to bypass the verification gate.
        await supabase.auth.signOut()
        toast.error("Email verification is required", {
          description: "This workspace requires confirmed email addresses. Please contact support if this message persists.",
        })
        return
      }

      router.push(`/check-email?email=${encodeURIComponent(values.email)}`)
      return
    }

    const { data: signInData, error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password,
    })

    if (error) {
      toast.error("Unable to sign in", { description: error.message })
      return
    }
    if (!signInData.user) {
      toast.error("Sign-in did not return an authenticated user. Please try again.")
      return
    }

    // A valid Auth session without a provisioned workspace is not an active Merivo
    // account. This also fails closed if email confirmation was disabled in Supabase.
    const { data: membership, error: membershipError } = await supabase
      .from("workspace_memberships")
      .select("workspace_id")
      .eq("user_id", signInData.user.id)
      .limit(1)
      .maybeSingle()

    if (membershipError) {
      // A temporary database lookup failure must not destroy a valid Auth session.
      toast.error("You're signed in, but workspace access could not be checked", {
        description: "Your session is safe. Please refresh in a moment.",
      })
      return
    }

    if (!membership) {
      const { data: invitationData, error: invitationError } = await supabase.functions.invoke("merivo-workspace-team", { body: { action: "list" } })
      if (!invitationError && invitationData?.invitations?.length) {
        router.push("/accept-invitation")
        router.refresh()
        return
      }
      // A missing workspace is a provisioning issue, not invalid credentials.
      // Keep the authenticated session intact so support can resolve it safely.
      toast.error("Your account is signed in but has no workspace yet", {
        description: invitationError ? "We couldn't check pending invitations. Please refresh or contact support." : "Ask the workspace owner to send you an invitation.",
      })
      return
    }

    toast.success("Welcome back")
    router.push("/workspace")
    router.refresh()
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">{isSignUp ? "Create your workspace" : "Welcome back"}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {isSignUp
            ? "Set up Merivo for your business in under a minute."
            : "Sign in to continue to your Merivo workspace."}
        </p>
      </div>

      <div className="flex gap-3 rounded-lg border border-border bg-secondary p-3 text-sm text-secondary-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <p>
          Your account and workspace are securely stored in Merivo. Want to explore first?{" "}
          <Link href="/dashboard" className="font-medium underline underline-offset-4">Open the sample demo</Link>.
        </p>
      </div>

      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
        {isSignUp && (
          <>
            <FormField id="auth-name" label="Full name" error={errors.name?.message}>
              <Input id="auth-name" autoComplete="name" className="h-10" aria-invalid={!!errors.name} {...form.register("name")} />
            </FormField>
            <FormField id="auth-business" label="Business name" error={errors.business?.message}>
              <Input id="auth-business" autoComplete="organization" className="h-10" aria-invalid={!!errors.business} {...form.register("business")} />
            </FormField>
          </>
        )}
        <FormField id="auth-email" label="Email" error={errors.email?.message}>
          <Input id="auth-email" type="email" autoComplete="email" className="h-10" aria-invalid={!!errors.email} {...form.register("email")} />
        </FormField>
        <FormField id="auth-password" label="Password" error={errors.password?.message}>
          <Input
            id="auth-password"
            type="password"
            autoComplete={isSignUp ? "new-password" : "current-password"}
            className="h-10"
            aria-invalid={!!errors.password}
            {...form.register("password")}
          />
        </FormField>
        {!isSignUp && (
          <div className="-mt-2 text-right">
            <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">Forgot password?</Link>
          </div>
        )}
        <Button type="submit" size="lg" className="mt-2 h-11" disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="animate-spin" aria-hidden="true" />}
          {isSignUp ? "Create workspace" : "Sign in"}
        </Button>
      </form>

      <p className="text-center text-sm text-muted-foreground">
        {isSignUp ? "Already have a workspace? " : "New to Merivo? "}
        <Link href={isSignUp ? "/sign-in" : "/get-started"} className="font-medium text-primary hover:underline">
          {isSignUp ? "Sign in" : "Get started"}
        </Link>
      </p>
    </div>
  )
}
