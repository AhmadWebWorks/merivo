import Link from "next/link"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { PrintReceiptButton } from "@/components/print-receipt-button"

export const dynamic = "force-dynamic"
export const metadata = { title: "Order receipt · Merivo", robots: { index: false } }

export default async function OrderReceiptPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { orderId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")
  const { data: membership } = await supabase.from("workspace_memberships")
    .select("workspace_id").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")
  const [{ data: workspace }, { data: order }, { data: subscription }] = await Promise.all([
    supabase.from("workspaces").select("name,currency,timezone").eq("id", membership.workspace_id).maybeSingle(),
    supabase.from("orders").select("id,number,status,channel,total,created_at,notes,customers(name,email,phone,city,country),order_items(name,sku,quantity,price)")
      .eq("id", orderId).eq("workspace_id", membership.workspace_id).maybeSingle(),
    supabase.from("workspace_subscriptions").select("plan_key,status").eq("workspace_id", membership.workspace_id).maybeSingle(),
  ])
  if (!order) redirect("/workspace/orders?error=receipt")
  const isPremium = subscription?.plan_key === "premium" && ["active", "trialing"].includes(subscription.status)
  if (!isPremium) redirect("/workspace/billing")
  const customer = Array.isArray(order.customers) ? order.customers[0] : order.customers
  const currency = workspace?.currency ?? "USD"
  const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(value)
  const timeZone = workspace?.timezone || "Asia/Karachi"
  const date = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeStyle: "short", timeZone }).format(new Date(order.created_at))

  return <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
    <style>{`@media print { @page { margin: 14mm; } body * { visibility: hidden !important; } .receipt-print, .receipt-print * { visibility: visible !important; } .receipt-print { position: absolute !important; inset: 0 auto auto 0 !important; width: 100% !important; max-width: none !important; border: 0 !important; box-shadow: none !important; } .no-print { display: none !important; } }`}</style>
    <div className="no-print mb-5 flex items-center justify-between gap-3"><Link href="/workspace/orders" className="text-sm font-medium text-primary hover:underline">← Back to orders</Link>{order.status === "delivered" && <PrintReceiptButton/>}</div>
    {order.status !== "delivered" ? <section className="rounded-2xl border border-border bg-card p-8 text-center"><h1 className="font-heading text-2xl font-bold">Receipt not available yet</h1><p className="mt-2 text-sm text-muted-foreground">Printable receipts are available only after an order has been marked delivered.</p><Link href="/workspace/orders" className="mt-5 inline-block text-sm font-medium text-primary">Return to orders</Link></section> :
    <article className="receipt-print rounded-2xl border border-border bg-white p-7 text-slate-900 shadow-sm sm:p-10">
      <header className="border-b border-slate-200 pb-6"><p className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500">Order receipt</p><h1 className="mt-2 text-3xl font-bold">{workspace?.name ?? "Business"}</h1><div className="mt-4 flex flex-wrap justify-between gap-3 text-sm text-slate-600"><span>Receipt for order <strong className="text-slate-900">{order.number}</strong></span><span>{date}</span></div></header>
      <section className="grid gap-6 border-b border-slate-200 py-6 sm:grid-cols-2"><div><h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Customer</h2><p className="mt-2 font-semibold">{customer?.name ?? "Walk-in customer"}</p>{customer?.email&&<p className="text-sm text-slate-600">{customer.email}</p>}{customer?.phone&&<p className="text-sm text-slate-600">{customer.phone}</p>}{(customer?.city||customer?.country)&&<p className="text-sm text-slate-600">{[customer.city,customer.country].filter(Boolean).join(", ")}</p>}</div><div><h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Order details</h2><p className="mt-2 text-sm">Status: <strong className="capitalize text-slate-900">{order.status}</strong></p><p className="text-sm text-slate-600">Channel: <span className="capitalize">{order.channel}</span></p><p className="text-sm text-slate-600">Currency: {currency}</p></div></section>
      <section className="py-6"><h2 className="font-semibold">Items purchased</h2><table className="mt-4 w-full text-sm"><thead><tr className="border-b border-slate-200 text-left text-xs uppercase tracking-wider text-slate-500"><th className="py-3 pr-2">Item</th><th className="py-3 px-2 text-right">Qty</th><th className="py-3 px-2 text-right">Unit price</th><th className="py-3 pl-2 text-right">Total</th></tr></thead><tbody>{(order.order_items??[]).map((item,index)=><tr key={index} className="border-b border-slate-100"><td className="py-3 pr-2"><p className="font-medium">{item.name}</p><p className="text-xs text-slate-500">SKU: {item.sku||"—"}</p></td><td className="px-2 text-right tabular-nums">{item.quantity}</td><td className="px-2 text-right tabular-nums">{money(Number(item.price))}</td><td className="pl-2 text-right font-medium tabular-nums">{money(Number(item.price)*item.quantity)}</td></tr>)}</tbody></table><div className="ml-auto mt-5 max-w-xs border-t border-slate-200 pt-4"><div className="flex justify-between text-base font-bold"><span>Order total</span><span>{money(Number(order.total))}</span></div></div></section>
      {order.notes&&<section className="border-t border-slate-200 pt-5"><h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Order notes</h2><p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{order.notes}</p></section>}
      <footer className="mt-8 border-t border-slate-200 pt-5 text-center text-xs text-slate-500">Thank you for your business.</footer>
    </article>}
  </main>
}
