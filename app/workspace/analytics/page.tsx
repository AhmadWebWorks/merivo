import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, ChartNoAxesCombined, FileBarChart, Package, ShoppingCart, TrendingUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const metadata = { title: "Analytics · Merivo", robots: { index: false } }

type Range = "7d" | "30d" | "6m" | "12m"
type SearchParams = Promise<{ range?: string }>
const ranges: { value: Range; label: string }[] = [
  { value: "7d", label: "7 days" },
  { value: "30d", label: "30 days" },
  { value: "6m", label: "6 months" },
  { value: "12m", label: "12 months" },
]

export default async function WorkspaceAnalyticsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const range: Range = ranges.some((item) => item.value === params.range) ? params.range as Range : "6m"
  const supabase = await createClient()
  const { data: claimsResult } = await supabase.auth.getClaims()
  const claims = claimsResult?.claims
  const user = claims?.sub ? { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "" } : null
  if (!user) redirect("/sign-in")
  const { data: membership } = await supabase.from("workspace_memberships").select("workspace_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")

  const [{ data: workspace }, { data: orders, error: ordersError }, { data: products }] = await Promise.all([
    supabase.from("workspaces").select("currency").eq("id", membership.workspace_id).maybeSingle(),
    supabase.from("orders").select("id,total,status,channel,created_at,order_items(name,sku,quantity,price,products(category_name,cost))").eq("workspace_id", membership.workspace_id).order("created_at", { ascending: false }),
    supabase.from("products").select("id,name,stock,cost").eq("workspace_id", membership.workspace_id),
  ])

  const currency = workspace?.currency ?? "USD"
  const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(value)
  const validOrders = (orders ?? []).filter(order => order.status !== "cancelled")
  const now = new Date()
  const isDaily = range === "7d" || range === "30d"
  const units = range === "7d" ? 7 : range === "30d" ? 30 : range === "6m" ? 6 : 12
  const periodStart = isDaily
    ? new Date(now.getFullYear(), now.getMonth(), now.getDate() - units + 1)
    : new Date(now.getFullYear(), now.getMonth() - units + 1, 1)
  const periodOrders = validOrders.filter(order => {
    const time = new Date(order.created_at).getTime()
    return time >= periodStart.getTime() && time <= now.getTime()
  })
  const revenue = periodOrders.reduce((sum, order) => sum + Number(order.total), 0)
  const average = periodOrders.length ? revenue / periodOrders.length : 0
  const totalUnits = (products ?? []).reduce((sum,p) => sum+p.stock,0)
  const inventoryCost = (products ?? []).reduce((sum,p) => sum+p.stock*Number(p.cost),0)

  const top = new Map<string, { units: number; revenue: number; grossProfit: number }>()
  const categories = new Map<string, number>()
  const channels = new Map<string, number>()
  for (const order of periodOrders) {
    channels.set(order.channel, (channels.get(order.channel) ?? 0) + Number(order.total))
    for (const item of order.order_items ?? []) {
      const current = top.get(item.name) ?? { units: 0, revenue: 0, grossProfit: 0 }
      const lineRevenue = Number(item.price) * item.quantity
      const unitCost = Number(item.products?.[0]?.cost ?? item.price)
      current.units += item.quantity
      current.revenue += lineRevenue
      current.grossProfit += (Number(item.price) - unitCost) * item.quantity
      top.set(item.name, current)
      const category = item.products?.[0]?.category_name || "Uncategorised"
      categories.set(category, (categories.get(category) ?? 0) + lineRevenue)
    }
  }
  const topProducts = [...top.entries()].map(([name, stats]) => ({ name, ...stats })).sort((a,b) => b.revenue-a.revenue).slice(0,5)
  const categoryRows = [...categories.entries()].map(([name,value]) => ({name,value})).sort((a,b)=>b.value-a.value).slice(0,5)
  const channelRows = [...channels.entries()].map(([name,value]) => ({name,value})).sort((a,b)=>b.value-a.value)
  const maxProductRevenue = Math.max(1, ...topProducts.map(p => p.revenue))
  const series = Array.from({length: units},(_,i)=>{
    const d = new Date(periodStart)
    if (isDaily) d.setDate(d.getDate()+i)
    else d.setMonth(d.getMonth()+i)
    const start = isDaily
      ? new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()
      : new Date(d.getFullYear(),d.getMonth(),1).getTime()
    const end = isDaily
      ? new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getTime()
      : new Date(d.getFullYear(),d.getMonth()+1,1).getTime()
    const value = periodOrders.filter(o=>{const t=new Date(o.created_at).getTime();return t>=start&&t<end}).reduce((s,o)=>s+Number(o.total),0)
    return {label:isDaily?d.toLocaleDateString(undefined,{month:"short",day:"numeric"}):d.toLocaleDateString(undefined,{month:"short",year:units===12?"2-digit":undefined}),value}
  })
  const maxPeriod = Math.max(1,...series.map(x=>x.value))
  const rangeLabel = ranges.find(item => item.value === range)?.label ?? "6 months"

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Insights</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Analytics</h1><p className="mt-2 text-sm text-muted-foreground">Performance calculated from your real workspace orders and products.</p></div>
        <div className="flex gap-2"><Button asChild variant="outline"><Link href="/workspace/analytics/advanced"><FileBarChart className="mr-2 size-4"/>Advanced analytics</Link></Button><Button asChild variant="outline"><Link href="/workspace"><ArrowLeft className="mr-2 size-4"/>Overview</Link></Button></div>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3">
        <div><p className="text-sm font-semibold">Reporting period</p><p className="text-xs text-muted-foreground">Updates revenue, orders, products and trend charts below.</p></div>
        <nav aria-label="Analytics date range" className="flex flex-wrap gap-1 rounded-lg bg-muted p-1">
          {ranges.map(item=><Link key={item.value} href={`/workspace/analytics?range=${item.value}`} aria-current={range===item.value?"page":undefined} className={`rounded-md px-3 py-2 text-sm font-medium transition-colors ${range===item.value?"bg-background text-foreground shadow-sm":"text-muted-foreground hover:text-foreground"}`}>{item.label}</Link>)}
        </nav>
      </div>
      {ordersError ? <p className="mt-8 rounded-lg border border-destructive/30 p-4 text-sm text-destructive">Analytics could not be loaded.</p> : <>
        <section className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[{label:"Revenue",value:money(revenue),hint:`Selected period · ${rangeLabel}`,icon:TrendingUp},{label:"Orders",value:String(periodOrders.length),hint:"Excludes cancelled orders",icon:ShoppingCart},{label:"Average order value",value:money(average),hint:"Selected period",icon:ChartNoAxesCombined},{label:"Inventory units",value:String(totalUnits),hint:"Current stock across products",icon:Package}].map(item=><div key={item.label} className="rounded-xl border border-border bg-card p-5"><div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{item.label}</p><item.icon className="size-5 text-muted-foreground"/></div><p className="mt-3 text-2xl font-semibold tabular-nums">{item.value}</p><p className="mt-1 text-xs text-muted-foreground">{item.hint}</p></div>)}
        </section>
        <section className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Revenue · {rangeLabel}</h2><p className="mt-1 text-xs text-muted-foreground">Based on order creation date; cancelled orders excluded.</p><div className="mt-7 flex h-48 items-end gap-2 sm:gap-3">{series.map((m,i)=><div key={`${m.label}-${i}`} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><div className="flex h-full w-full items-end"><div title={money(m.value)} className="w-full rounded-t-md bg-primary/80" style={{height:`${Math.max(2,m.value/maxPeriod*100)}%`}}/></div><span className="text-[10px] text-muted-foreground sm:text-xs">{m.label}</span></div>)}</div><div className="mt-4 border-t border-border pt-4"><p className="text-xs text-muted-foreground">Total inventory cost value</p><p className="mt-1 text-lg font-semibold">{money(inventoryCost)} <span className="text-xs font-normal text-muted-foreground">across {totalUnits} units</span></p></div></div>
          <div className="rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Top products</h2><p className="mt-1 text-xs text-muted-foreground">Ranked by revenue in the selected period.</p>{topProducts.length ? <div className="mt-5 space-y-5">{topProducts.map(p=><div key={p.name}><div className="flex items-center justify-between gap-3 text-sm"><span className="truncate font-medium">{p.name}</span><span className="shrink-0 tabular-nums">{money(p.revenue)}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{width:`${p.revenue/maxProductRevenue*100}%`}}/></div><p className="mt-1 text-xs text-muted-foreground">{p.units} units · Estimated gross profit {money(p.grossProfit)}</p></div>)}</div> : <div className="py-12 text-center text-sm text-muted-foreground">Product performance will appear after your first order in this period.</div>}</div>
        </section>
        <section className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Revenue by category</h2><p className="mt-1 text-xs text-muted-foreground">Based on product categories recorded on order lines.</p>{categoryRows.length ? <div className="mt-5 space-y-4">{categoryRows.map(row=><div key={row.name}><div className="flex items-center justify-between gap-3 text-sm"><span>{row.name}</span><span className="tabular-nums">{money(row.value)}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary/80" style={{width:`${row.value/Math.max(1,...categoryRows.map(x=>x.value))*100}%`}}/></div></div>)}</div> : <p className="py-8 text-sm text-muted-foreground">Category revenue will appear after orders are recorded in this period.</p>}</div>
          <div className="rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Revenue by channel</h2><p className="mt-1 text-xs text-muted-foreground">Non-cancelled orders grouped by sales channel.</p>{channelRows.length ? <div className="mt-5 space-y-4">{channelRows.map(row=><div key={row.name}><div className="flex items-center justify-between gap-3 text-sm"><span className="capitalize">{row.name}</span><span className="tabular-nums">{money(row.value)}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary/80" style={{width:`${row.value/Math.max(1,...channelRows.map(x=>x.value))*100}%`}}/></div></div>)}</div> : <p className="py-8 text-sm text-muted-foreground">Channel revenue will appear after orders are recorded in this period.</p>}</div>
        </section>
      </>}
    </main>
  )
}
