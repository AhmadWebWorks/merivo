import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, ChartNoAxesCombined, Package, ShoppingCart, TrendingUp } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const metadata = { title: "Analytics · Merivo", robots: { index: false } }

export default async function WorkspaceAnalyticsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")
  const { data: membership } = await supabase.from("workspace_memberships").select("workspace_id").eq("user_id", user.id).order("created_at").limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")
  const [{ data: workspace }, { data: orders, error: ordersError }, { data: products }] = await Promise.all([
    supabase.from("workspaces").select("currency").eq("id", membership.workspace_id).maybeSingle(),
    supabase.from("orders").select("id,total,status,created_at,order_items(name,sku,quantity,price)").eq("workspace_id", membership.workspace_id).order("created_at", { ascending: false }),
    supabase.from("products").select("id,name,stock,cost").eq("workspace_id", membership.workspace_id),
  ])
  const currency = workspace?.currency ?? "USD"
  const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(value)
  const validOrders = (orders ?? []).filter(order => order.status !== "cancelled")
  const revenue = validOrders.reduce((sum, order) => sum + Number(order.total), 0)
  const average = validOrders.length ? revenue / validOrders.length : 0
  const thirtyDays = Date.now() - 30 * 24 * 60 * 60 * 1000
  const recentOrders = validOrders.filter(order => new Date(order.created_at).getTime() >= thirtyDays)
  const recentRevenue = recentOrders.reduce((sum, order) => sum + Number(order.total), 0)
  const top = new Map<string, { units: number; revenue: number }>()
  for (const order of validOrders) for (const item of order.order_items ?? []) {
    const current = top.get(item.name) ?? { units: 0, revenue: 0 }
    current.units += item.quantity
    current.revenue += Number(item.price) * item.quantity
    top.set(item.name, current)
  }
  const topProducts = [...top.entries()].map(([name, stats]) => ({ name, ...stats })).sort((a,b) => b.revenue-a.revenue).slice(0,5)
  const maxProductRevenue = Math.max(1, ...topProducts.map(p => p.revenue))
  const totalUnits = (products ?? []).reduce((sum,p) => sum+p.stock,0)
  const inventoryCost = (products ?? []).reduce((sum,p) => sum+p.stock*Number(p.cost),0)
  const monthly = Array.from({length:6},(_,i)=>{
    const d = new Date()
    d.setDate(1)
    d.setMonth(d.getMonth()-(5-i))
    const start = new Date(d.getFullYear(),d.getMonth(),1).getTime()
    const end = new Date(d.getFullYear(),d.getMonth()+1,1).getTime()
    const value = validOrders.filter(o=>{const t=new Date(o.created_at).getTime();return t>=start&&t<end}).reduce((s,o)=>s+Number(o.total),0)
    return {label:d.toLocaleDateString(undefined,{month:"short"}),value}
  })
  const maxMonth = Math.max(1,...monthly.map(x=>x.value))
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Insights</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Analytics</h1><p className="mt-2 text-sm text-muted-foreground">Performance calculated from your real workspace orders and products.</p></div><Button asChild variant="outline"><Link href="/workspace"><ArrowLeft className="mr-2 size-4"/>Overview</Link></Button></div>
      {ordersError ? <p className="mt-8 rounded-lg border border-destructive/30 p-4 text-sm text-destructive">Analytics could not be loaded.</p> : <>
        <section className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[{label:"Lifetime revenue",value:money(revenue),hint:"Excludes cancelled orders",icon:TrendingUp},{label:"Orders",value:String(validOrders.length),hint:"All non-cancelled orders",icon:ShoppingCart},{label:"Average order value",value:money(average),hint:"Lifetime average",icon:ChartNoAxesCombined},{label:"Last 30 days",value:money(recentRevenue),hint:`${recentOrders.length} orders in this period`,icon:Package}].map(item=><div key={item.label} className="rounded-xl border border-border bg-card p-5"><div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{item.label}</p><item.icon className="size-5 text-muted-foreground"/></div><p className="mt-3 text-2xl font-semibold tabular-nums">{item.value}</p><p className="mt-1 text-xs text-muted-foreground">{item.hint}</p></div>)}
        </section>
        <section className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
          <div className="rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Revenue · Last 6 months</h2><p className="mt-1 text-xs text-muted-foreground">Based on order creation date; cancelled orders excluded.</p><div className="mt-7 flex h-48 items-end gap-3">{monthly.map(m=><div key={m.label} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2"><div className="flex h-full w-full items-end"><div title={money(m.value)} className="w-full rounded-t-md bg-primary/80" style={{height:`${Math.max(2,m.value/maxMonth*100)}%`}}/></div><span className="text-xs text-muted-foreground">{m.label}</span></div>)}</div><div className="mt-4 border-t border-border pt-4"><p className="text-xs text-muted-foreground">Total inventory cost value</p><p className="mt-1 text-lg font-semibold">{money(inventoryCost)} <span className="text-xs font-normal text-muted-foreground">across {totalUnits} units</span></p></div></div>
          <div className="rounded-2xl border border-border bg-card p-5"><h2 className="font-semibold">Top products</h2><p className="mt-1 text-xs text-muted-foreground">Ranked by revenue from non-cancelled orders.</p>{topProducts.length ? <div className="mt-5 space-y-5">{topProducts.map(p=><div key={p.name}><div className="flex items-center justify-between gap-3 text-sm"><span className="truncate font-medium">{p.name}</span><span className="shrink-0 tabular-nums">{money(p.revenue)}</span></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-primary" style={{width:`${p.revenue/maxProductRevenue*100}%`}}/></div><p className="mt-1 text-xs text-muted-foreground">{p.units} units sold</p></div>)}</div> : <div className="py-12 text-center text-sm text-muted-foreground">Product performance will appear after your first order.</div>}</div>
        </section>
      </>}
    </main>
  )
}
