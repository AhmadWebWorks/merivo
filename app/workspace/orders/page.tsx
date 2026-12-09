import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, ShoppingCart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const metadata = { title: "Orders · Merivo", robots: { index: false } }

export default async function OrdersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")
  const { data: membership } = await supabase.from("workspace_memberships").select("workspace_id").eq("user_id", user.id).order("created_at").limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")
  const { data: orders, error } = await supabase.from("orders").select("id, number, status, channel, total, created_at").eq("workspace_id", membership.workspace_id).order("created_at", { ascending: false })
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Operations</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Orders</h1><p className="mt-2 text-sm text-muted-foreground">Live order records from your business workspace.</p></div><Button asChild variant="outline"><Link href="/workspace"><ArrowLeft className="mr-2 size-4" />Overview</Link></Button></div>
      <section className="mt-8 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-5 py-4"><div><h2 className="font-semibold">Order register</h2><p className="text-xs text-muted-foreground">{orders?.length ?? 0} saved orders</p></div><ShoppingCart className="size-5 text-muted-foreground" /></div>
        {error ? <p className="p-6 text-sm text-destructive">Orders could not be loaded.</p> : orders?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-left text-sm"><thead className="bg-muted/50 text-xs text-muted-foreground"><tr><th className="px-5 py-3 font-medium">Order</th><th className="px-4 py-3 font-medium">Channel</th><th className="px-4 py-3 font-medium">Status</th><th className="px-5 py-3 text-right font-medium">Total</th><th className="px-5 py-3 text-right font-medium">Created</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id} className="border-t border-border"><td className="px-5 py-4 font-medium">{order.number}</td><td className="px-4 py-4 capitalize text-muted-foreground">{order.channel}</td><td className="px-4 py-4 capitalize">{order.status}</td><td className="px-5 py-4 text-right tabular-nums">{Number(order.total).toFixed(2)}</td><td className="px-5 py-4 text-right text-muted-foreground">{new Date(order.created_at).toLocaleDateString()}</td></tr>)}</tbody></table></div> : <div className="px-6 py-16 text-center"><ShoppingCart className="mx-auto size-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">No orders yet</h3><p className="mt-1 text-sm text-muted-foreground">Your real orders will appear here. Order creation and stock reservation are being connected as a single safe transaction.</p></div>}
      </section>
    </main>
  )
}
