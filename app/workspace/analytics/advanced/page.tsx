import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, Download, FileSpreadsheet } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const metadata = { title: "Advanced Analytics · Merivo", robots: { index: false } }

type SearchParams = Promise<{ from?: string; to?: string }>
const validDate = (value?: string) => !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))

export default async function AdvancedAnalyticsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")
  const { data: membership } = await supabase.from("workspace_memberships").select("workspace_id").eq("user_id", user.id).order("created_at", { ascending: true }).limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")
  const [{ data: subscription }, { data: workspace }] = await Promise.all([
    supabase.from("workspace_subscriptions").select("plan_key,status").eq("workspace_id", membership.workspace_id).maybeSingle(),
    supabase.from("workspaces").select("currency").eq("id", membership.workspace_id).maybeSingle(),
  ])
  const isPremium = subscription?.plan_key === "premium" && ["active", "trialing"].includes(subscription.status)
  if (!isPremium) return <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6"><Button asChild variant="outline"><Link href="/workspace/analytics"><ArrowLeft className="mr-2 size-4"/>Basic analytics</Link></Button><section className="mt-8 rounded-2xl border border-border bg-card p-8 text-center"><FileSpreadsheet className="mx-auto size-10 text-primary"/><h1 className="mt-4 font-heading text-3xl font-bold">Advanced Analytics</h1><p className="mt-3 text-sm text-muted-foreground">Custom reporting periods and CSV/Excel exports are available on Premium.</p><Button asChild className="mt-6"><Link href="/workspace/billing">Explore Premium</Link></Button></section></main>

  const today = new Date().toISOString().slice(0,10)
  const monthAgo = new Date(Date.now()-29*86400000).toISOString().slice(0,10)
  const from = validDate(params.from) ? params.from! : monthAgo
  const to = validDate(params.to) ? params.to! : today
  const validRange = from <= to
  const start = new Date(from + "T00:00:00.000Z")
  const end = new Date(to + "T23:59:59.999Z")
  const { data: orders, error } = validRange ? await supabase.from("orders")
    .select("id,number,status,channel,total,created_at,order_items(name,sku,quantity,price)")
    .eq("workspace_id", membership.workspace_id).gte("created_at", start.toISOString()).lte("created_at", end.toISOString())
    .neq("status","cancelled").order("created_at",{ascending:false}) : { data: [], error: null }
  const currency = workspace?.currency ?? "USD"
  const money = (value:number) => new Intl.NumberFormat(undefined,{style:"currency",currency,maximumFractionDigits:2}).format(value)
  const revenue = (orders??[]).reduce((sum,o)=>sum+Number(o.total),0)
  const units = (orders??[]).reduce((sum,o)=>sum+(o.order_items??[]).reduce((n,item)=>n+item.quantity,0),0)
  const average = orders?.length ? revenue/orders.length : 0
  const query = `from=${from}&to=${to}`

  return <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Premium · Insights</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Advanced Analytics</h1><p className="mt-2 text-sm text-muted-foreground">Custom date ranges and downloadable sales data.</p></div><Button asChild variant="outline"><Link href="/workspace/analytics"><ArrowLeft className="mr-2 size-4"/>Basic analytics</Link></Button></div>
    <section className="mt-7 rounded-2xl border border-border bg-card p-5"><form method="get" className="flex flex-wrap items-end gap-3"><label className="text-sm font-medium">From<input required type="date" name="from" value={from} max={to} readOnly={false} className="mt-1.5 block h-10 rounded-lg border border-input bg-background px-3 text-sm"/></label><label className="text-sm font-medium">To<input required type="date" name="to" value={to} min={from} className="mt-1.5 block h-10 rounded-lg border border-input bg-background px-3 text-sm"/></label><Button type="submit">Apply range</Button><div className="ml-auto flex flex-wrap gap-2"><Button asChild variant="outline"><a href={`/workspace/analytics/export?format=csv&${query}`}><Download className="mr-2 size-4"/>CSV</a></Button><Button asChild variant="outline"><a href={`/workspace/analytics/export?format=xls&${query}`}><FileSpreadsheet className="mr-2 size-4"/>Excel</a></Button></div></form>{!validRange&&<p className="mt-3 text-sm text-destructive">The start date must be on or before the end date.</p>}</section>
    <section className="mt-6 grid gap-3 sm:grid-cols-3">{[{label:"Revenue",value:money(revenue)},{label:"Orders",value:String(orders?.length??0)},{label:"Units sold",value:String(units)},{label:"Average order value",value:money(average)}].map(item=><article key={item.label} className="rounded-xl border border-border bg-card p-5"><p className="text-sm text-muted-foreground">{item.label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{item.value}</p></article>)}</section>
    <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card"><div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Sales detail</h2><p className="mt-1 text-xs text-muted-foreground">{from} through {to} · cancelled orders excluded</p></div>{error?<p className="p-6 text-sm text-destructive">Analytics data could not be loaded.</p>:<div className="divide-y divide-border">{(orders??[]).map(order=><article key={order.id} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4"><div><p className="font-medium">{order.number}</p><p className="text-xs text-muted-foreground">{new Date(order.created_at).toLocaleString()} · {order.channel} · {order.status}</p><p className="mt-2 text-xs text-muted-foreground">{(order.order_items??[]).map(item=>`${item.name} × ${item.quantity}`).join(" · ")}</p></div><p className="font-semibold tabular-nums">{money(Number(order.total))}</p></article>)}{!orders?.length&&<p className="p-8 text-center text-sm text-muted-foreground">No sales found for this date range.</p>}</div>}</section>
  </main>
}
