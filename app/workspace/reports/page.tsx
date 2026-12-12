import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, FileText, ReceiptText, TrendingUp, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { issueInvoice, updateInvoiceStatus } from "../actions"

export const dynamic = "force-dynamic"
export const metadata = { title: "Sales reports · Merivo", robots: { index: false } }

type SearchParams = Promise<{ error?: string; invoice?: string }>

export default async function SalesReportsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")
  const { data: membership } = await supabase.from("workspace_memberships")
    .select("workspace_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")
  const [{ data: subscription }, { data: workspace }] = await Promise.all([
    supabase.from("workspace_subscriptions").select("plan_key,status").eq("workspace_id", membership.workspace_id).maybeSingle(),
    supabase.from("workspaces").select("name,currency").eq("id", membership.workspace_id).maybeSingle(),
  ])
  const isPremium = subscription?.plan_key === "premium" && ["active", "trialing"].includes(subscription.status)
  if (!isPremium) {
    return <main className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <Button asChild variant="outline"><Link href="/workspace"><ArrowLeft className="mr-2 size-4"/>Overview</Link></Button>
      <section className="mt-8 rounded-2xl border border-border bg-card p-8 text-center">
        <ReceiptText className="mx-auto size-10 text-primary"/>
        <h1 className="mt-4 font-heading text-3xl font-bold">Invoicing & Sales Reports</h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-muted-foreground">Premium unlocks detailed order history, invoice tracking, and customer purchase insights.</p>
        <Button asChild className="mt-6"><Link href="/workspace/billing">Explore Premium</Link></Button>
      </section>
    </main>
  }

  const { data: orders, error } = await supabase.from("orders")
    .select("id,number,status,channel,total,created_at,customer_id,invoice_status,invoice_number,invoice_issued_at,invoice_due_at,invoice_paid_at,customers(name,email),order_items(name,sku,quantity,price)")
    .eq("workspace_id", membership.workspace_id).order("created_at", { ascending: false })
  const currency = workspace?.currency ?? "USD"
  const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(value)
  const validOrders = (orders ?? []).filter(order => order.status !== "cancelled")
  const revenue = validOrders.reduce((sum, order) => sum + Number(order.total), 0)
  const invoiced = validOrders.filter(order => order.invoice_status !== "not_issued").reduce((sum, order) => sum + Number(order.total), 0)
  const unpaid = validOrders.filter(order => order.invoice_status !== "paid" && order.invoice_status !== "not_issued").reduce((sum, order) => sum + Number(order.total), 0)
  const customerStats = new Map<string, { name: string; email: string; orders: number; spend: number; lastOrder: string }>()
  for (const order of validOrders) {
    const customer = Array.isArray(order.customers) ? order.customers[0] : order.customers
    const customerKey = order.customer_id ?? "walk-in"
    const current = customerStats.get(customerKey) ?? {
      name: order.customer_id ? (customer?.name ?? "Customer") : "Walk-in customers",
      email: order.customer_id ? (customer?.email ?? "") : "",
      orders: 0,
      spend: 0,
      lastOrder: order.created_at,
    }
    current.orders += 1
    current.spend += Number(order.total)
    if (new Date(order.created_at) > new Date(current.lastOrder)) current.lastOrder = order.created_at
    customerStats.set(customerKey, current)
  }
  const topCustomers = [...customerStats.values()].sort((a,b) => b.spend - a.spend).slice(0,8)
  const date = (value: string | null) => value ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(value)) : "—"

  return <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Premium</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Invoicing & Sales Reports</h1><p className="mt-2 text-sm text-muted-foreground">Order history, invoice status, and customer purchase insights for {workspace?.name ?? "your workspace"}.</p></div>
      <Button asChild variant="outline"><Link href="/workspace"><ArrowLeft className="mr-2 size-4"/>Overview</Link></Button>
    </div>
    {params.invoice && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">{params.invoice === "issued" ? "Invoice issued successfully. Its number, issue date, and due date are now shown in invoice tracking below." : "Invoice payment status updated successfully."}</p>}
    {params.error && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{params.error === "premium" ? "This feature requires Premium." : params.error === "invoice-conflict" ? "This invoice changed in another request. Refresh the page to see its latest status." : params.error === "invoice-exists" ? "An invoice has already been issued for this order." : "Invoice could not be updated. Please refresh and try again. If the issue continues, contact workspace support."}</p>}
    <section className="mt-7 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[{label:"Recorded revenue",value:money(revenue),icon:TrendingUp},{label:"Orders",value:String(validOrders.length),icon:FileText},{label:"Invoiced sales",value:money(invoiced),icon:ReceiptText},{label:"Unpaid invoices",value:money(unpaid),icon:Users}].map(item=><article key={item.label} className="rounded-xl border border-border bg-card p-5"><div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{item.label}</p><item.icon className="size-5 text-muted-foreground"/></div><p className="mt-3 text-2xl font-semibold tabular-nums">{item.value}</p></article>)}
    </section>
    <section className="mt-7 rounded-2xl border border-border bg-card">
      <div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Invoice tracking</h2><p className="mt-1 text-xs text-muted-foreground">Issue an invoice from an order, track its due date, and mark it paid when payment is received.</p></div>
      {error ? <p className="p-6 text-sm text-destructive">Sales data could not be loaded.</p> : <div className="divide-y divide-border">{validOrders.map(order=>{
        const status = order.invoice_status === "paid" ? "paid" : order.invoice_status === "issued" && order.invoice_due_at && new Date(order.invoice_due_at) < new Date() ? "overdue" : order.invoice_status
        return <div key={order.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
          <div className="min-w-0"><p className="font-medium">{order.invoice_number ?? order.number}</p><p className="mt-1 text-xs text-muted-foreground">Order {order.number} · Issued {date(order.invoice_issued_at)} · Due {date(order.invoice_due_at)} · {money(Number(order.total))}</p><Link href={`/workspace/orders/${order.id}/receipt`} className="mt-1 inline-block text-xs font-medium text-primary hover:underline">View itemized order details →</Link></div>
          <div className="flex flex-wrap items-center gap-2"><span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${status === "paid" ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : status === "overdue" ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground"}`}>{status.replaceAll("_"," ")}</span>
          {order.invoice_status === "not_issued" ? <form action={issueInvoice}><input type="hidden" name="order_id" value={order.id}/><Button size="sm" type="submit" disabled={order.status === "cancelled"}>Issue invoice</Button></form> : order.invoice_status !== "paid" ? <form action={updateInvoiceStatus}><input type="hidden" name="order_id" value={order.id}/><input type="hidden" name="invoice_status" value="paid"/><Button size="sm" variant="outline" type="submit">Mark paid</Button></form> : null}
          </div>
        </div>
      })}{!validOrders.length && <p className="p-8 text-center text-sm text-muted-foreground">Orders will appear here when recorded.</p>}</div>}
    </section>
    <section className="mt-7 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
      <div className="overflow-hidden rounded-2xl border border-border bg-card"><div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Detailed order history</h2><p className="mt-1 text-xs text-muted-foreground">Order lines, quantities, unit prices and totals.</p></div><div className="divide-y divide-border">{validOrders.map(order=>{const customer=Array.isArray(order.customers)?order.customers[0]:order.customers;return <article key={order.id} className="px-5 py-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="font-medium">{order.number}</p><p className="text-xs text-muted-foreground">{date(order.created_at)} · {customer?.name ?? "Walk-in"} · {order.status}</p></div><p className="font-semibold tabular-nums">{money(Number(order.total))}</p></div><ul className="mt-3 space-y-1 text-xs text-muted-foreground">{(order.order_items??[]).map((item,index)=><li key={index}>{item.name} · {item.quantity} × {money(Number(item.price))} · SKU {item.sku || "—"}</li>)}</ul></article>})}{!validOrders.length&&<p className="p-8 text-center text-sm text-muted-foreground">No orders yet.</p>}</div></div>
      <div className="overflow-hidden rounded-2xl border border-border bg-card"><div className="border-b border-border px-5 py-4"><h2 className="font-semibold">Customer purchase insights</h2><p className="mt-1 text-xs text-muted-foreground">Ranked by total non-cancelled order value, including anonymous walk-in sales.</p></div><div className="divide-y divide-border">{topCustomers.map((customer,index)=><div key={customer.email+index} className="px-5 py-4"><div className="flex items-center justify-between gap-3"><p className="font-medium">{customer.name}</p><p className="font-semibold tabular-nums">{money(customer.spend)}</p></div><p className="mt-1 text-xs text-muted-foreground">{customer.orders} orders · Last purchase {date(customer.lastOrder)}</p>{customer.email&&<p className="text-xs text-muted-foreground">{customer.email}</p>}</div>)}{!topCustomers.length&&<p className="p-8 text-center text-sm text-muted-foreground">Customer purchase insights will appear when orders are linked to customers.</p>}</div></div>
    </section>
  </main>
}
