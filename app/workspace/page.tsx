import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowUpRight, Building2, LogOut, ShieldCheck } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { signOut } from "./sign-out"

export const dynamic = "force-dynamic"

export const metadata = { title: "Your workspace · Merivo", robots: { index: false } }

export default async function WorkspacePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")

  const [{ data: profile }, { data: memberships }] = await Promise.all([
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase.from("workspace_memberships").select("workspace_id, role").eq("user_id", user.id),
  ])

  const workspaceIds = (memberships ?? []).map((membership) => membership.workspace_id)
  const { data: workspaces } = workspaceIds.length
    ? await supabase.from("workspaces").select("id, name, currency, timezone").in("id", workspaceIds)
    : { data: [] }

  const workspace = workspaces?.[0]
  const role = memberships?.find((membership) => membership.workspace_id === workspace?.id)?.role

  return (
    <main className="min-h-svh bg-muted/40 px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <header className="flex items-center justify-between gap-4">
          <Logo />
          <form action={signOut}>
            <Button variant="outline" size="sm" type="submit"><LogOut className="mr-2 size-4" />Sign out</Button>
          </form>
        </header>

        <section className="mt-12 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-9">
          <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary"><ShieldCheck className="size-6" /></div>
          <p className="mt-6 text-xs font-semibold uppercase tracking-[0.16em] text-primary">Authenticated workspace</p>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Welcome, {profile?.full_name || user.email}</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Your Merivo account is connected. Your business workspace is stored in its own secured database space.
          </p>

          {workspace ? (
            <div className="mt-8 rounded-xl border border-border bg-muted/40 p-5">
              <div className="flex items-center gap-3">
                <div className="flex size-10 items-center justify-center rounded-lg bg-background"><Building2 className="size-5 text-primary" /></div>
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Your business</p>
                  <h2 className="truncate font-semibold">{workspace.name}</h2>
                </div>
                <span className="ml-auto rounded-full border border-border bg-background px-2.5 py-1 text-xs capitalize text-muted-foreground">{role ?? "member"}</span>
              </div>
              <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
                <div><p className="text-xs text-muted-foreground">Workspace currency</p><p className="mt-1 font-medium">{workspace.currency}</p></div>
                <div><p className="text-xs text-muted-foreground">Timezone</p><p className="mt-1 font-medium">{workspace.timezone}</p></div>
              </div>
            </div>
          ) : (
            <p className="mt-8 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
              Your account is active, but its workspace could not be loaded. Please contact support before adding business data.
            </p>
          )}

          <div className="mt-8 rounded-xl border border-primary/20 bg-primary/5 p-5">
            <h2 className="font-semibold">Your live workspace is being connected</h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Account creation, sign-in and your isolated business workspace are connected. Products, orders, inventory and customers are still in the integration stage; this page will not pretend demo records are your real business data.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap gap-3">
            <Button asChild><Link href="/dashboard">Explore sample demo <ArrowUpRight className="ml-2 size-4" /></Link></Button>
            <Button asChild variant="outline"><Link href="/">Back to Merivo home</Link></Button>
          </div>
        </section>
        <p className="mt-6 text-center text-xs text-muted-foreground">Signed in as {user.email}</p>
      </div>
    </main>
  )
}
