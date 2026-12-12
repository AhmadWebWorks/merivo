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
  const { data: membership } = await supabase.from("workspace_memberships").select("workspace_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")
  const [{ data: subscription }, { data: workspace }] = await Promise.all([
    supabase.from("workspace_subscriptions").select("plan_key,status").eq("workspace_id", membership.workspace_id).maybeSingle(),
    supabase.from("workspaces").select("currency,timezone").eq("id", membership.workspace_id).maybeSingle(),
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
    .select("id,number,status,channel,total,created_at,customer_id,customers(name,email),order_items(name,sku,quantity,price,products(category_name))")
    .eq("workspace_id", membership.workspace_id).gte("created_at", start.toISOString()).lte("created_at", end.toISOString())
    .neq("status","cancelled").order("created_at",{ascending:false}) : { data: [], error: null }
  const currency = workspace?.currency ?? "USD"
  const timeZone = workspace?.timezone || "Asia/Karachi"
  const formatWorkspaceDate = (value: string, options: Intl.DateTimeFormatOptions = { dateStyle: "medium", timeStyle: "short" }) => new Intl.DateTimeFormat("en-US", { ...options, timeZone }).format(new Date(value))
  const money = (value:number) => new Intl.NumberFormat(undefined,{style:"currency",currency,maximumFractionDigits:2}).format(value)
  const revenue = (orders??[]).reduce((sum,o)=>sum+Number(o.total),0)
  const units = (orders??[]).reduce((sum,o)=>sum+(o.order_items??[]).reduce((n,item)=>n+item.quantity,0),0)
  const average = orders?.length ? revenue/orders.length : 0
  const query = `from=${from}&to=${to}`

  // Build chart series from the exact custom reporting period.
  const dayCount = Math.max(1, Math.ceil((end.getTime() - start.getTime() + 1) / 86400000))
  const monthly = dayCount > 62
  const buckets = new Map<string, number>()
  const channelTotals = new Map<string, number>()
  const categoryTotals = new Map<string, number>()
  const customerTotals = new Map<string, { name: string; email: string; orders: number; spend: number }>()
  let walkInOrders = 0
  let walkInRevenue = 0
  for (const order of orders ?? []) {
    const amount = Number(order.total)
    const stamp = new Date(order.created_at)
    const dateParts = new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(stamp)
    const localDate = Object.fromEntries(dateParts.map(part => [part.type, part.value])) as Record<string, string>
    const bucket = monthly ? `${localDate.year}-${localDate.month}` : `${localDate.year}-${localDate.month}-${localDate.day}`
    buckets.set(bucket, (buckets.get(bucket) ?? 0) + amount)
    channelTotals.set(order.channel || "Other", (channelTotals.get(order.channel || "Other") ?? 0) + amount)
    if (!order.customer_id) {
      walkInOrders += 1
      walkInRevenue += amount
    }
    const customer = Array.isArray(order.customers) ? order.customers[0] : order.customers
    const customerKey = order.customer_id || "walk-in"
    const current = customerTotals.get(customerKey) ?? {
      name: order.customer_id ? (customer?.name || "Customer") : "Walk-in customers",
      email: order.customer_id ? (customer?.email || "") : "",
      orders: 0,
      spend: 0,
    }
    current.orders += 1
    current.spend += amount
    customerTotals.set(customerKey, current)
    for (const item of order.order_items ?? []) {
      const product = Array.isArray(item.products) ? item.products[0] : item.products
      const category = product?.category_name || "Uncategorised"
      const lineTotal = Number(item.price) * item.quantity
      categoryTotals.set(category, (categoryTotals.get(category) ?? 0) + lineTotal)
    }
  }
  const trend = [...buckets.entries()].sort(([a], [b]) => a.localeCompare(b))
  const trendMax = Math.max(1, ...trend.map(([, value]) => value))
  const channels = [...channelTotals.entries()].sort((a,b) => b[1]-a[1])
  const categories = [...categoryTotals.entries()].sort((a,b) => b[1]-a[1]).slice(0,6)
  const customers = [...customerTotals.values()].sort((a,b) => b.spend-a.spend).slice(0,6)
  const chartLabel = (key: string) => monthly
    ? new Date(key + "-01T12:00:00").toLocaleDateString("en-US",{month:"short",year:"2-digit",timeZone})
    : new Date(key + "T12:00:00").toLocaleDateString("en-US",{month:"short",day:"numeric",timeZone})

  return <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Premium · Insights</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Advanced Analytics</h1><p className="mt-2 text-sm text-muted-foreground">Custom date ranges and downloadable sales data.</p></div><Button asChild variant="outline"><Link href="/workspace/analytics"><ArrowLeft className="mr-2 size-4"/>Basic analytics</Link></Button></div>
    <section className="mt-7 rounded-2xl border border-border bg-card p-5"><form method="get" className="flex flex-wrap items-end gap-3"><label className="text-sm font-medium">From<input required type="date" name="from" defaultValue={from} max={to} className="mt-1.5 block h-10 rounded-lg border border-input bg-background px-3 text-sm"/></label><label className="text-sm font-medium">To<input required type="date" name="to" defaultValue={to} className="mt-1.5 block h-10 rounded-lg border border-input bg-background px-3 text-sm"/></label><Button type="submit">Apply range</Button><div className="ml-auto flex flex-wrap gap-2"><Button asChild variant="outline"><a href={`/workspace/analytics/export?format=csv&${query}`}><Download className="mr-2 size-4"/>CSV</a></Button><Button asChild variant="outline"><a href={`/workspace/analytics/export?format=xls&${query}`}><FileSpreadsheet className="mr-2 size-4"/>Excel</a></Button></div></form>{!validRange&&<p className="mt-3 text-sm text-destructive">The start date must be on or before the end date.</p>}</section>
    <section className="mt-6 grid gap-3 sm:grid-cols-3">{[{label:"Revenue",value:money(revenue)},{label:"Orders",value:String(orders?.length??0)},{label:"Units sold",value:String(units)},{label:"Average order value",value:money(average)}].map(item=><article key={item.label} className="rounded-xl border border-border bg-card p-5"><p className="text-sm text-muted-foreground">{item.label}</p><p className="mt-2 text-2xl font-semibold tabular-nums">{item.value}</p></article>)}</section>
    <section className="mt-6 grid gap-6 lg:grid-cols-[1.5fr_1fr]">
      <article className="rounded-2xl border border-border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold">Revenue over time</h2><p className="mt-1 text-xs text-muted-foreground">{monthly ? "Monthly" : "Daily"} revenue · selected date range</p></div><span className="text-sm font-semibold tabular-nums">{money(revenue)}</span></div>
        {trend.length ? <div className="mt-5 overflow-x-auto"><svg role="img" aria-label="Revenue trend chart" viewBox="0 0 720 230" className="h-56 min-w-[520px] w-full">
          {[0,1,2,3].map(i=><line key={i} x1="42" x2="700" y1={18+i*58} y2={18+i*58} stroke="currentColor" opacity=".12" strokeDasharray="4 5"/>)}
          <polyline fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" points={trend.map(([key,value],i)=>{const x=48+(i/Math.max(1,trend.length-1))*642;const y=210-(value/trendMax)*178;return `${x},${y}`}).join(" ")}/>
          {trend.map(([key,value],i)=>{const x=48+(i/Math.max(1,trend.length-1))*642;const y=210-(value/trendMax)*178;return <g key={key}><circle cx={x} cy={y} r="4" fill="currentColor"><title>{chartLabel(key)}: {money(value)}</title></circle></g>})}
          <text x="48" y="228" fontSize="10" fill="currentColor" opacity=".65">{chartLabel(trend[0][0])}</text><text x="700" y="228" textAnchor="end" fontSize="10" fill="currentColor" opacity=".65">{chartLabel(trend[trend.length-1][0])}</text>
        </svg></div> : <p className="py-12 text-center text-sm text-muted-foreground">Revenue trend will appear when orders are recorded in this period.</p>}
      </article>
      <article className="rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Revenue by channel</h2><p className="mt-1 text-xs text-muted-foreground">Sales grouped by recorded channel.</p>{channels.length ? <div className="mt-5 space-y-4">{channels.map(([name,value])=><div key={name}><div className="flex justify-between gap-3 text-sm"><span className="capitalize">{name}</span><strong className="tabular-nums">{money(value)}</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{width:`${value/Math.max(1,...channels.map(x=>x[1]))*100}%`}}/></div></div>)}</div> : <p className="py-10 text-sm text-muted-foreground">Channel data will appear after sales.</p>}</article>
    </section>
    <section className="mt-6 grid gap-6 lg:grid-cols-2">
      <article className="rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Revenue by category</h2><p className="mt-1 text-xs text-muted-foreground">Calculated from recorded order items.</p>{categories.length ? <div className="mt-5 space-y-3">{categories.map(([name,value])=><div key={name}><div className="flex justify-between gap-3 text-sm"><span>{name}</span><strong className="tabular-nums">{money(value)}</strong></div><div className="mt-1.5 h-2 rounded-full bg-muted"><div className="h-2 rounded-full bg-primary/80" style={{width:`${value/Math.max(1,...categories.map(x=>x[1]))*100}%`}}/></div></div>)}</div> : <p className="py-8 text-sm text-muted-foreground">Category data will appear after sales.</p>}</article>
      <article className="rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Customer insights</h2><p className="mt-1 text-xs text-muted-foreground">Includes unregistered walk-in sales.</p><div className="mt-4 rounded-lg bg-muted/50 p-3"><p className="text-xs text-muted-foreground">Walk-in revenue</p><p className="mt-1 text-xl font-semibold tabular-nums">{money(walkInRevenue)}</p><p className="text-xs text-muted-foreground">{walkInOrders} orders without a registered customer</p></div><div className="mt-4 space-y-3">{customers.map((customer,i)=><div key={customer.name+i} className="flex justify-between gap-3 text-sm"><div><p className="font-medium">{customer.name}</p><p className="text-xs text-muted-foreground">{customer.orders} orders{customer.email ? ` · ${customer.email}` : ""}</p></div><strong className="tabular-nums">{money(customer.spend)}</strong></div>)}</div></article>
    </section>
    <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card"><div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Sales detail</h2><p className="mt-1 text-xs text-muted-foreground">{from} through {to} · cancelled orders excluded</p></div>{error?<p className="p-6 text-sm text-destructive">Analytics data could not be loaded.</p>:<div className="divide-y divide-border">{(orders??[]).map(order=><Link key={order.id} href={`/workspace/orders/${order.id}/receipt`} className="flex flex-wrap items-start justify-between gap-3 px-5 py-4 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><div><p className="font-medium text-primary">{order.number} <span className="text-xs font-normal">· View itemized receipt →</span></p><p className="text-xs text-muted-foreground">{formatWorkspaceDate(order.created_at)} · {order.channel} · {order.status}</p><p className="mt-2 text-xs text-muted-foreground">{(order.order_items??[]).map(item=>`${item.name} × ${item.quantity}`).join(" · ")}</p></div><p className="font-semibold tabular-nums">{money(Number(order.total))}</p></Link>)}{!orders?.length&&<p className="p-8 text-center text-sm text-muted-foreground">No sales found for this date range.</p>}</div>}</section>
  </main>
}
