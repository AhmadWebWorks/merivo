import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowRight, Boxes, ContactRound, CreditCard, Package, Plus, ShoppingCart, TrendingUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { WorkspaceRevenueChart } from "@/components/analytics/workspace-revenue-chart"
import { signOut } from "./sign-out"

export const dynamic = "force-dynamic"
export const metadata = { title: "Overview · Merivo", robots: { index: false } }

type SearchParams = Promise<{ joined?: string }>

export default async function WorkspacePage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: claimsResult } = await supabase.auth.getClaims()
  const claims = claimsResult?.claims
  if (!claims?.sub) redirect("/sign-in")

  const { data: overview, error: overviewError } = await supabase.rpc("merivo_workspace_overview")
  const profile = overview?.profile as { full_name?: string } | null
  const workspace = overview?.workspace as {
    id: string; name: string; currency: string; timezone: string; role: string;
    counts: { products: number; customers: number; orders: number; out_of_stock: number };
  } | null
  if (!workspace || overviewError) {
    return <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6"><section className="rounded-2xl border border-destructive/30 bg-card p-8"><h1 className="text-2xl font-bold">Workspace unavailable</h1><p className="mt-2 text-sm text-muted-foreground">Your account is signed in, but Merivo could not load its business workspace. Your data has not been changed.</p><form action={signOut} className="mt-5"><Button type="submit" variant="outline">Sign out safely</Button></form></section></main>
  }

  const [{ data: orders }, { data: products }, { data: subscription }, { data: salesMetrics }] = await Promise.all([
    supabase.from("orders").select("id,number,status,channel,total,created_at,customers(name)")
      .eq("workspace_id", workspace.id).order("created_at", { ascending: false }).limit(6),
    supabase.from("products").select("id,name,sku,stock,reorder_level,status")
      .eq("workspace_id", workspace.id).neq("status", "archived").order("stock", { ascending: true }).limit(100),
    supabase.from("workspace_subscriptions").select("plan_key,status").eq("workspace_id", workspace.id).maybeSingle(),
    supabase.rpc("merivo_workspace_dashboard_metrics"),
  ])
  const currency = workspace.currency || "USD"
  const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 0 }).format(value)
  const revenue = Number(salesMetrics?.revenue ?? 0)
  const average = Number(salesMetrics?.average_order_value ?? 0)
  const pending = Number(salesMetrics?.pending_orders ?? 0)
  const walkInOrders = Number(salesMetrics?.walk_in_orders ?? 0)
  const trendData = (salesMetrics?.sales_trend ?? []) as { date: string; revenue: number }[]
  const channelTotals = Object.entries((salesMetrics?.channels ?? {}) as Record<string, number>).map(([channel, total]) => ({ channel, total: Number(total) })).sort((a, b) => b.total - a.total)
  const channelRevenue = channelTotals.reduce((sum, item) => sum + item.total, 0)
  const lowStock = (products ?? []).filter(product => product.stock > 0 && product.stock <= product.reorder_level)
  const outOfStock = (products ?? []).filter(product => product.stock <= 0)
  const recentOrders = (orders ?? []).slice(0, 6)
  const isPremium = subscription?.plan_key === "premium" && ["active", "trialing"].includes(subscription.status)
  const statCards = [
    { label: "Total products", value: workspace.counts.products, hint: "In your catalogue", href: "/workspace/products", icon: Package },
    { label: "Total customers", value: workspace.counts.customers, hint: "Saved customer profiles", href: "/workspace/customers", icon: ContactRound },
    { label: "All orders", value: workspace.counts.orders, hint: "Across every sales channel", href: "/workspace/orders", icon: ShoppingCart },
    { label: "Needs attention", value: lowStock.length + outOfStock.length, hint: `${lowStock.length} low · ${outOfStock.length} out of stock`, href: "/workspace/inventory", icon: Boxes },
  ]

  return (
    <main className="mx-auto max-w-7xl space-y-7">
      {params.joined === "1" && <p role="status" className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm text-emerald-700 dark:text-emerald-300">You joined the business workspace successfully.</p>}
      <section className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Business overview</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Good to see you, {profile?.full_name || "there"}.</h1><p className="mt-2 text-sm text-muted-foreground">Here is what is happening at <span className="font-medium text-foreground">{workspace.name}</span>.</p></div>
        <div className="flex flex-wrap gap-2"><Button asChild variant="outline" size="sm"><Link href="/workspace/billing"><CreditCard className="mr-2 size-4"/> {isPremium ? "Premium plan" : "Free plan"}</Link></Button><form action={signOut}><Button variant="ghost" size="sm" type="submit">Sign out</Button></form></div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-border bg-card p-5 sm:col-span-2"><div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">Sales revenue</p><span className="rounded-lg bg-primary/10 p-2 text-primary"><TrendingUp className="size-4"/></span></div><p className="mt-3 text-3xl font-bold tracking-tight tabular-nums">{money(revenue)}</p><p className="mt-1 text-xs text-muted-foreground">All non-cancelled orders · {Number(salesMetrics?.orders ?? 0)} sales · {walkInOrders} walk-in orders · all channels</p><div className="mt-5 flex flex-wrap gap-5 border-t border-border pt-4"><div><p className="text-xs text-muted-foreground">Average order value</p><p className="mt-1 font-semibold tabular-nums">{money(average)}</p></div><div><p className="text-xs text-muted-foreground">Awaiting fulfilment</p><p className="mt-1 font-semibold tabular-nums">{pending}</p></div></div></article>
        {statCards.map(({label,value,hint,href,icon:Icon}) => <Link key={label} href={href} className="group rounded-2xl border border-border bg-card p-5 transition hover:border-primary/40 hover:bg-muted/30"><div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{label}</p><Icon className="size-5 text-muted-foreground"/></div><p className="mt-3 text-3xl font-bold tabular-nums">{value}</p><p className="mt-1 text-xs text-muted-foreground">{hint}</p><span className="mt-4 inline-flex items-center text-xs font-semibold text-primary">View details <ArrowRight className="ml-1 size-3.5 transition group-hover:translate-x-1"/></span></Link>)}
      </section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(280px,0.8fr)]"><article className="rounded-2xl border border-border bg-card p-5"><div className="flex items-center justify-between gap-3"><div><h2 className="font-semibold">Revenue trend</h2><p className="mt-1 text-xs text-muted-foreground">Daily sales over the last 30 days · workspace local time</p></div><span className="rounded-lg bg-primary/10 p-2 text-primary"><TrendingUp className="size-4"/></span></div><div className="mt-4"><WorkspaceRevenueChart data={trendData} currency={currency}/></div></article><article className="rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Sales channels</h2><p className="mt-1 text-xs text-muted-foreground">Revenue from every recorded channel</p>{channelTotals.length ? <div className="mt-6 space-y-5">{channelTotals.map(item=><div key={item.channel}><div className="flex items-center justify-between gap-3 text-sm"><span className="capitalize">{item.channel}</span><strong className="tabular-nums">{money(item.total)}</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{width:`${channelRevenue ? item.total / channelRevenue * 100 : 0}%`}}/></div><p className="mt-1 text-right text-[10px] text-muted-foreground">{channelRevenue ? Math.round(item.total / channelRevenue * 100) : 0}% of sales</p></div>)}</div> : <p className="py-12 text-center text-sm text-muted-foreground">Sales channel data will appear here.</p>}</article></section>

      <section className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(300px,0.85fr)]">
        <article className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4"><div><h2 className="font-semibold">Recent orders</h2><p className="mt-1 text-xs text-muted-foreground">Latest activity across all sales channels</p></div><Button asChild variant="ghost" size="sm"><Link href="/workspace/orders">View all <ArrowRight className="ml-1 size-3.5"/></Link></Button></div>
          {recentOrders.length ? <div className="divide-y divide-border">{recentOrders.map(order => { const customer = Array.isArray(order.customers) ? order.customers[0] : order.customers; return <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4"><div className="min-w-0"><p className="truncate text-sm font-semibold">{order.number}</p><p className="mt-1 truncate text-xs text-muted-foreground">{customer?.name || "Walk-in customer"} · {order.channel} · {new Date(order.created_at).toLocaleDateString()}</p></div><div className="text-right"><p className="text-sm font-semibold tabular-nums">{money(Number(order.total))}</p><span className="mt-1 inline-flex rounded-full bg-muted px-2 py-0.5 text-[10px] capitalize text-muted-foreground">{order.status}</span></div></div>})}</div> : <div className="px-6 py-12 text-center"><ShoppingCart className="mx-auto size-8 text-muted-foreground"/><p className="mt-3 font-medium">No orders yet</p><p className="mt-1 text-sm text-muted-foreground">Your sales activity will appear here.</p></div>}
        </article>
        <article className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Inventory health</h2><p className="mt-1 text-xs text-muted-foreground">Live stock against each product's reorder level</p></div>
          <div className="grid grid-cols-3 gap-2 p-4"><div className="rounded-xl bg-emerald-500/10 p-3"><p className="text-[11px] text-emerald-700 dark:text-emerald-300">Healthy</p><p className="mt-1 text-2xl font-bold">{(products ?? []).filter(p => p.stock > p.reorder_level).length}</p></div><div className="rounded-xl bg-amber-500/10 p-3"><p className="text-[11px] text-amber-700 dark:text-amber-300">Low stock</p><p className="mt-1 text-2xl font-bold">{lowStock.length}</p></div><div className="rounded-xl bg-destructive/10 p-3"><p className="text-[11px] text-destructive">Out</p><p className="mt-1 text-2xl font-bold">{outOfStock.length}</p></div></div>
          <div className="divide-y divide-border">{[...outOfStock,...lowStock].slice(0,5).map(product=><div key={product.id} className="flex items-center justify-between gap-3 px-5 py-3"><div className="min-w-0"><p className="truncate text-sm font-medium">{product.name}</p><p className="text-xs text-muted-foreground">{product.sku || "No SKU"} · Reorder at {product.reorder_level}</p></div><span className={product.stock <= 0 ? "rounded-full bg-destructive/10 px-2 py-1 text-xs text-destructive" : "rounded-full bg-amber-500/10 px-2 py-1 text-xs text-amber-700 dark:text-amber-300"}>{product.stock <= 0 ? "Out of stock" : `${product.stock} left`}</span></div>)}</div>
          <div className="border-t border-border p-4"><Button asChild variant="outline" size="sm" className="w-full"><Link href="/workspace/inventory">Manage inventory <ArrowRight className="ml-2 size-3.5"/></Link></Button></div>
        </article>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-card p-5"><div><h2 className="font-semibold">Quick actions</h2><p className="mt-1 text-sm text-muted-foreground">Jump straight into everyday operations.</p></div><div className="flex flex-wrap gap-2"><Button asChild size="sm"><Link href="/workspace/orders"><Plus className="mr-2 size-4"/>Create order</Link></Button><Button asChild variant="outline" size="sm"><Link href="/workspace/products">Add product</Link></Button><Button asChild variant="outline" size="sm"><Link href="/workspace/customers">Add customer</Link></Button></div></section>
      <p className="text-xs text-muted-foreground">Workspace timezone: {workspace.timezone} · Currency: {workspace.currency} · Access: {workspace.role}</p>
    </main>
  )
}
