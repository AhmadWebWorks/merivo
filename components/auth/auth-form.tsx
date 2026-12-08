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

  async function onSubmit() {
    await new Promise((r) => setTimeout(r, 600))
    toast.success(isSignUp ? "Demo workspace ready" : "Signed in to the demo", {
      description: "Authentication is not connected yet — you're exploring with sample data.",
    })
    router.push("/dashboard")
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
          Demo mode: any valid details will open the sample workspace. No account is created.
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
