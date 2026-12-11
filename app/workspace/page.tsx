import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowUpRight, Boxes, ContactRound, CreditCard, LogOut, Package, ShoppingCart, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { signOut } from "./sign-out"

export const dynamic = "force-dynamic"
export const metadata = { title: "Your workspace · Merivo", robots: { index: false } }

type SearchParams = Promise<{ joined?: string }>

export default async function WorkspacePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: claimsResult } = await supabase.auth.getClaims()
  const claims = claimsResult?.claims
  if (!claims?.sub) redirect("/sign-in")

  // One RLS-protected RPC replaces the serial profile/workspace lookups and four
  // separate count queries that previously delayed the overview.
  const { data: overview, error } = await supabase.rpc("merivo_workspace_overview")
  const profile = overview?.profile as { full_name?: string } | null
  const workspace = overview?.workspace as {
    id: string; name: string; currency: string; timezone: string; role: string;
    counts: { products: number; customers: number; orders: number; out_of_stock: number };
  } | null
  const stats = [
    { label: "Products", value: workspace?.counts.products ?? 0, href: "/workspace/products", icon: Package },
    { label: "Customers", value: workspace?.counts.customers ?? 0, href: "/workspace/customers", icon: ContactRound },
    { label: "Orders", value: workspace?.counts.orders ?? 0, href: "/workspace/orders", icon: ShoppingCart },
    { label: "Out of stock", value: workspace?.counts.out_of_stock ?? 0, href: "/workspace/inventory", icon: Boxes },
  ]

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Your business workspace</p>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Welcome, {profile?.full_name || claims.email}</h1>
          <p className="mt-2 text-sm text-muted-foreground">A private operating space for your business.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm"><Link href="/workspace/billing"><CreditCard className="mr-2 size-4"/>Plan & billing</Link></Button>
          <form action={signOut}><Button variant="outline" size="sm" type="submit"><LogOut className="mr-2 size-4" />Sign out</Button></form>
        </div>
      </div>

      {params.joined === "1" && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">You joined the business workspace successfully.</p>}

      {workspace && !error ? (
        <>
          <section className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5">
            <div className="flex items-center gap-3"><div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><ShieldCheck className="size-5" /></div><div><p className="text-xs text-muted-foreground">Active business</p><h2 className="font-semibold">{workspace.name}</h2></div></div>
            <div className="flex gap-5 text-sm"><div><p className="text-xs text-muted-foreground">Currency</p><p className="mt-1 font-medium">{workspace.currency}</p></div><div><p className="text-xs text-muted-foreground">Timezone</p><p className="mt-1 font-medium">{workspace.timezone}</p></div><div><p className="text-xs text-muted-foreground">Role</p><p className="mt-1 font-medium capitalize">{workspace.role}</p></div></div>
          </section>

          <section className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {stats.map(({ label, value, href, icon: Icon }) => <Link key={label} href={href} prefetch className="group rounded-xl border border-border bg-card p-5 transition hover:border-primary/40 hover:bg-muted/30"><div className="flex items-center justify-between"><span className="text-sm text-muted-foreground">{label}</span><Icon className="size-5 text-muted-foreground" /></div><p className="mt-3 text-3xl font-semibold tabular-nums">{value}</p><span className="mt-2 inline-flex items-center text-xs font-medium text-primary">Open module <ArrowUpRight className="ml-1 size-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></span></Link>)}
          </section>

          <section className="mt-8 rounded-2xl border border-border bg-card p-6">
            <h2 className="font-semibold">Your workspace is connected</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">Products, customers, orders and inventory now use your secured workspace database. Orders reserve stock atomically, and inventory adjustments are recorded in a movement ledger. Your sample demo remains separate and never appears as your business data.</p>
            <div className="mt-5 flex flex-wrap gap-3"><Button asChild><Link href="/workspace/products">Manage products</Link></Button><Button asChild variant="outline"><Link href="/workspace/customers">Manage customers</Link></Button><Button asChild variant="ghost"><Link href="/dashboard">Explore sample demo <ArrowUpRight className="ml-2 size-4" /></Link></Button></div>
          </section>
        </>
      ) : (
        <p role="alert" className="mt-8 rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">Your account is active, but its workspace could not be loaded. Please contact support before adding business data.</p>
      )}
      <p className="mt-6 text-center text-xs text-muted-foreground">Signed in as {claims.email}</p>
    </main>
  )
}
