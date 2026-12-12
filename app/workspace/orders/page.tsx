import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, ReceiptText, ShoppingCart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { createOrder, updateOrderStatus } from "../actions"

export const dynamic = "force-dynamic"
export const metadata = { title: "Orders · Merivo", robots: { index: false } }

type SearchParams = Promise<{ created?: string; updated?: string; error?: string; status?: string }>

export default async function OrdersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: claimsResult } = await supabase.auth.getClaims()
  const claims = claimsResult?.claims
  const user = claims?.sub ? { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "" } : null
  if (!user) redirect("/sign-in")
  const { data: membership } = await supabase.from("workspace_memberships").select("workspace_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")

  const [{ data: orders, error }, { data: products }, { data: customers }, { data: workspace }, { data: subscription }] = await Promise.all([
    supabase.from("orders").select("id, number, status, channel, total, created_at").eq("workspace_id", membership.workspace_id).order("created_at", { ascending: false }),
    supabase.from("products").select("id, name, sku, price, stock").eq("workspace_id", membership.workspace_id).eq("status", "active").order("name"),
    supabase.from("customers").select("id, name").eq("workspace_id", membership.workspace_id).order("name"),
    supabase.from("workspaces").select("currency").eq("id", membership.workspace_id).maybeSingle(),
    supabase.from("workspace_subscriptions").select("plan_key,status").eq("workspace_id", membership.workspace_id).maybeSingle(), 
  ])
  const isPremium = subscription?.plan_key === "premium" && ["active", "trialing"].includes(subscription.status)
  const statuses = ["all", "pending", "processing", "shipped", "delivered", "cancelled"]
  const selectedStatus = statuses.includes(params.status ?? "all") ? params.status ?? "all" : "all"
  const filteredOrders = (orders ?? []).filter(order => selectedStatus === "all" || order.status === selectedStatus)
  const statusCounts = Object.fromEntries(statuses.map(status => [status, status === "all" ? (orders ?? []).length : (orders ?? []).filter(order => order.status === status).length])) as Record<string, number>
  const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency: workspace?.currency ?? "USD", maximumFractionDigits: 2 }).format(value)

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Operations</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Orders</h1><p className="mt-2 text-sm text-muted-foreground">Create orders with stock reservation and manage their lifecycle.</p></div><Button asChild variant="outline"><Link href="/workspace"><ArrowLeft className="mr-2 size-4" />Overview</Link></Button></div>

      {params.created && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">Order created. Stock was reserved automatically.</p>}
      {params.updated && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">Order status updated.</p>}
      {params.error && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{params.error === "validation" ? "Choose at least one product and a valid quantity." : params.error === "status" ? "That status change was not allowed or could not be saved." : "Order could not be created. Check stock availability and try again."}</p>}

      <section id="create-order" className="mt-8 scroll-mt-24 rounded-2xl border border-border bg-card p-5">
        <h2 className="font-semibold">Create an order</h2>
        <p className="mt-1 text-sm text-muted-foreground">Up to three product lines. Stock is checked and deducted in one database transaction.</p>
        <form action={createOrder} className="mt-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium">Customer <span className="font-normal text-muted-foreground">(optional)</span><select name="customer_id" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="">Walk-in / no customer</option>{customers?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
            <label className="text-sm font-medium">Channel<select name="channel" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="online">Online</option><option value="in-store">In-store</option><option value="wholesale">Wholesale</option></select></label>
          </div>
          {[0,1,2].map((line) => <div key={line} className="grid gap-3 rounded-xl border border-border p-3 sm:grid-cols-[minmax(0,1fr)_130px]"><label className="text-sm font-medium">Product {line + 1}<select name="product_id" defaultValue="" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="">No product line</option>{products?.map(p => <option key={p.id} value={p.id} disabled={p.stock < 1}>{p.name} · {p.stock} available · {money(Number(p.price))}</option>)}</select></label><label className="text-sm font-medium">Quantity<input name="quantity" type="number" min="1" max="100000" defaultValue="1" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" /></label></div>)}
          <label className="block text-sm font-medium">Notes <textarea name="notes" maxLength={2000} rows={2} className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" /></label>
          <Button type="submit" disabled={!products?.length}>Create order & reserve stock</Button>
          {!products?.length && <p className="text-xs text-muted-foreground">Add an active product with available stock before creating an order.</p>}
        </form>
      </section>

      <nav aria-label="Filter orders by status" className="mt-6 flex flex-wrap gap-2">{statuses.map(status => <Link key={status} href={status === "all" ? "/workspace/orders" : `/workspace/orders?status=${status}`} aria-current={selectedStatus === status ? "page" : undefined} className={selectedStatus === status ? "rounded-full bg-primary px-3.5 py-2 text-xs font-semibold capitalize text-primary-foreground" : "rounded-full border border-border bg-card px-3.5 py-2 text-xs font-medium capitalize text-muted-foreground transition hover:bg-muted"}>{status === "cancelled" ? "Canceled" : status} <span className="ml-1 opacity-75">{statusCounts[status]}</span></Link>)}</nav>

      <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-4"><div><h2 className="font-semibold">Order register</h2><p className="text-xs text-muted-foreground">{filteredOrders.length} of {orders?.length ?? 0} orders</p></div><ShoppingCart className="size-5 text-muted-foreground" /></div>
        {error ? <p className="p-6 text-sm text-destructive">Orders could not be loaded.</p> : filteredOrders.length ? <div className="divide-y divide-border">{filteredOrders.map((order) => <div key={order.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"><div className="min-w-0"><p className="font-semibold">{order.number}</p><p className="mt-1 text-xs capitalize text-muted-foreground">{order.channel} · {new Date(order.created_at).toLocaleDateString()} · {money(Number(order.total))}</p><span className="mt-2 inline-flex rounded-full bg-muted px-2.5 py-1 text-xs capitalize">{order.status}</span></div><div className="flex flex-wrap gap-2">{order.status === "pending" && <><form action={updateOrderStatus}><input type="hidden" name="order_id" value={order.id}/><input type="hidden" name="status" value="processing"/><Button size="sm" type="submit">Start processing</Button></form><form action={updateOrderStatus}><input type="hidden" name="order_id" value={order.id}/><input type="hidden" name="status" value="cancelled"/><Button size="sm" variant="outline" type="submit">Cancel & restock</Button></form></>}{order.status === "processing" && <><form action={updateOrderStatus}><input type="hidden" name="order_id" value={order.id}/><input type="hidden" name="status" value="shipped"/><Button size="sm" type="submit">Mark shipped</Button></form><form action={updateOrderStatus}><input type="hidden" name="order_id" value={order.id}/><input type="hidden" name="status" value="cancelled"/><Button size="sm" variant="outline" type="submit">Cancel & restock</Button></form></>}{order.status === "shipped" && <form action={updateOrderStatus}><input type="hidden" name="order_id" value={order.id}/><input type="hidden" name="status" value="delivered"/><Button size="sm" type="submit">Mark delivered</Button></form>}{order.status === "delivered" && isPremium && <Button asChild size="sm" variant="outline"><Link href={`/workspace/orders/${order.id}/receipt`}><ReceiptText className="mr-1.5 size-4"/>Print receipt</Link></Button>}</div></div>)}</div> : <div className="px-6 py-16 text-center"><ShoppingCart className="mx-auto size-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">{selectedStatus === "all" ? "No orders yet" : `No ${selectedStatus} orders`}</h3><p className="mt-1 text-sm text-muted-foreground">{selectedStatus === "all" ? "Create your first order above. Stock and order records stay in sync." : "Choose another status to view more orders."}</p></div>}
      </section>
    </main>
  )
}
