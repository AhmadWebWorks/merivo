import Link from "next/link"
import { MailCheck } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"

export const metadata = { title: "Check your email · Merivo" }

export default async function CheckEmailPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams
  return (
    <main className="flex min-h-svh items-center justify-center bg-muted/40 px-4 py-10">
      <section className="w-full max-w-md rounded-2xl border border-border bg-card p-7 text-center shadow-sm sm:p-9">
        <div className="mb-8 flex justify-center"><Logo /></div>
        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary"><MailCheck className="size-7" /></div>
        <h1 className="mt-6 text-2xl font-bold">Check your inbox</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          We sent a confirmation link{email ? <> to <strong className="break-all text-foreground">{email}</strong></> : ""}. Open it to verify your email and activate your Merivo workspace.
        </p>
        <Button asChild className="mt-7 w-full"><Link href="/sign-in">Return to sign in</Link></Button>
      </section>
    </main>
  )
}
