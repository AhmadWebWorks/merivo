import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, CreditCard, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { PremiumSubscribeButton } from "@/components/billing/premium-subscribe-button"

export const dynamic = "force-dynamic"
export const metadata = { title: "Plan & billing · Merivo", robots: { index: false } }

type SearchParams = Promise<{ error?: string }>

export default async function BillingPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: claimsResult } = await supabase.auth.getClaims()
  const claims = claimsResult?.claims
  const user = claims?.sub ? { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "" } : null
  if (!user) redirect("/sign-in")

  const { data: membership } = await supabase
    .from("workspace_memberships")
    .select("workspace_id,role")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")

  const [{ data: subscription }, { count: productsCount }, { count: membersCount }] = await Promise.all([
    supabase.from("workspace_subscriptions")
      .select("plan_key,status,billing_interval,current_period_end,cancel_at_period_end")
      .eq("workspace_id", membership.workspace_id)
      .maybeSingle(),
    supabase.from("products").select("id", { count: "exact", head: true }).eq("workspace_id", membership.workspace_id),
    supabase.from("workspace_memberships").select("id", { count: "exact", head: true }).eq("workspace_id", membership.workspace_id),
  ])

  const status = subscription?.status ?? "free"
  const isPremium = subscription?.plan_key === "premium" && ["active", "trialing"].includes(status)
  const plan = isPremium ? "premium" : "free"
  const isOwner = membership.role === "owner"
  const periodEnd = subscription?.current_period_end
    ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(subscription.current_period_end))
    : null

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Account</p>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Plan & billing</h1>
          <p className="mt-2 text-sm text-muted-foreground">Manage your Merivo workspace subscription.</p>
        </div>
        <Button asChild variant="outline"><Link href="/workspace"><ArrowLeft className="mr-2 size-4"/>Overview</Link></Button>
      </div>

      {params.error === "checkout" && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">Checkout could not be started. Please try again later or contact workspace support.</p>}

      <section className="mt-8 rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><ShieldCheck className="size-5"/></div>
            <div><p className="text-sm text-muted-foreground">Current plan</p><h2 className="font-heading text-2xl font-bold capitalize">{plan}</h2></div>
          </div>
          <span className="rounded-full border border-border px-3 py-1 text-xs font-medium capitalize">{status.replaceAll("_", " ")}</span>
        </div>
        {periodEnd && <p className="mt-4 text-sm text-muted-foreground">{subscription?.cancel_at_period_end ? "Scheduled to end" : "Current period ends"} {periodEnd}.</p>}
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl bg-muted/50 p-4"><p className="text-xs text-muted-foreground">Products</p><p className="mt-1 text-2xl font-semibold tabular-nums">{productsCount ?? 0}<span className="ml-1 text-sm font-normal text-muted-foreground">/ {isPremium ? "100" : "20"}</span></p></div>
          <div className="rounded-xl bg-muted/50 p-4"><p className="text-xs text-muted-foreground">Workspace users</p><p className="mt-1 text-2xl font-semibold tabular-nums">{membersCount ?? 0}<span className="ml-1 text-sm font-normal text-muted-foreground">/ {isPremium ? "5" : "1"}</span></p></div>
        </div>
      </section>

      <section className="mt-6 grid gap-4 lg:grid-cols-2">
        <article className={`flex flex-col rounded-2xl border bg-card p-6 ${!isPremium ? "border-primary/50 ring-1 ring-primary/15" : "border-border"}`}>
          <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">Starter</p><h2 className="mt-2 font-heading text-2xl font-bold">Free</h2></div>{!isPremium && <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">Current plan</span>}</div>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Core business operations for getting started. No payment details required.</p>
          <ul className="mt-5 flex-1 space-y-3 text-sm"><li>✓ Up to 20 products</li><li>✓ 1 workspace member (owner only)</li><li>✓ Orders, inventory and customer management</li><li>✓ Basic business overview and insights</li></ul>
          <Button type="button" variant="outline" disabled className="mt-6 w-full">{!isPremium ? "Your current plan" : "Free after Premium ends"}</Button>
          <p className="mt-2 text-center text-xs text-muted-foreground">{!isPremium ? "You're already using Free. No action or payment is needed." : "Premium access is activated after payment verification."}</p>
        </article>
        <article className={`flex flex-col rounded-2xl border bg-card p-6 ${isPremium ? "border-primary/50 ring-1 ring-primary/15" : "border-border"}`}>
          <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">For growing teams</p><h2 className="mt-2 font-heading text-2xl font-bold">Premium</h2></div>{isPremium && <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">Current plan</span>}</div>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Monthly subscription for growing businesses. Includes expanded limits and advanced reporting tools.</p>\n          <p className="mt-4"><span className="font-heading text-4xl font-bold tracking-tight">$13.99</span><span className="ml-2 text-sm text-muted-foreground">USD / month</span></p>
          <ul className="mt-5 flex-1 space-y-3 text-sm"><li>✓ Up to 100 products</li><li>✓ Up to 5 workspace members, including owner</li><li>✓ Advanced Analytics: custom date ranges and CSV/Excel export</li><li>✓ Invoicing, detailed sales reports and customer purchase insights</li><li>✓ Printable receipts for delivered orders with business name and full item details</li><li>✓ All Free operational features</li></ul>
          {!isPremium && isOwner && <PremiumSubscribeButton />}
          {!isOwner && <p className="mt-6 text-sm text-muted-foreground">Only the workspace owner can change the subscription.</p>}
          {isPremium && <p className="mt-6 text-sm font-medium text-primary">Premium is active for this workspace.</p>}
          <p className="mt-2 text-center text-xs text-muted-foreground">$13.99 USD per month. Checkout opens securely through Paddle.</p>
        </article>
      </section>
    </main>
  )
}
