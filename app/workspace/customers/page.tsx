import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, ContactRound, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { createCustomer, updateCustomer, deleteCustomer } from "../actions"

export const dynamic = "force-dynamic"
export const metadata = { title: "Customers · Merivo", robots: { index: false } }
type SearchParams = Promise<{ created?: string; updated?: string; deleted?: string; error?: string }>

export default async function CustomersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: claimsResult } = await supabase.auth.getClaims()
  const claims = claimsResult?.claims
  const user = claims?.sub ? { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "" } : null
  if (!user) redirect("/sign-in")
  const { data: membership } = await supabase.from("workspace_memberships").select("workspace_id,role").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")
  const canDelete = membership.role === "owner" || membership.role === "admin"
  const [{ data: customers, error }, { data: customerOrders }, { data: workspace }] = await Promise.all([
    supabase.from("customers").select("id,name,email,phone,company,city,country,segment,notes,created_at")
      .eq("workspace_id", membership.workspace_id).order("created_at", { ascending: false }),
    supabase.from("orders").select("customer_id,total,status").eq("workspace_id", membership.workspace_id),
    supabase.from("workspaces").select("currency").eq("id", membership.workspace_id).maybeSingle(),
  ])
  const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency: workspace?.currency ?? "USD", maximumFractionDigits: 2 }).format(value)
  const customerStats = new Map<string, { count: number; spent: number }>()
  for (const order of customerOrders ?? []) {
    if (!order.customer_id || order.status === "cancelled") continue
    const stats = customerStats.get(order.customer_id) ?? { count: 0, spent: 0 }
    stats.count += 1
    stats.spent += Number(order.total)
    customerStats.set(order.customer_id, stats)
  }
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Relationships</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Customers</h1><p className="mt-2 text-sm text-muted-foreground">A private customer directory for your business.</p></div><Button asChild variant="outline"><Link href="/workspace"><ArrowLeft className="mr-2 size-4"/>Overview</Link></Button></div>
      {params.created && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">Customer saved.</p>}
      {params.updated && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">Customer updated.</p>}
      {params.deleted && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">Customer deleted.</p>}
      {params.error && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{params.error === "validation" ? "Check the customer name, email and segment." : params.error === "permission" ? "Only workspace admins can delete customers." : params.error === "delete" ? "This customer is linked to an order and cannot be deleted." : "Customer could not be saved. Check email uniqueness and try again."}</p>}
      {error && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 p-3 text-sm text-destructive">Customers could not be loaded.</p>}
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="overflow-hidden rounded-2xl border border-border bg-card"><div className="flex items-center justify-between border-b border-border px-5 py-4"><div><h2 className="font-semibold">Customer directory</h2><p className="text-xs text-muted-foreground">{customers?.length ?? 0} saved customers</p></div><ContactRound className="size-5 text-muted-foreground"/></div>
          {customers?.length ? <div className="divide-y divide-border">{customers.map(customer=><article key={customer.id} className="px-5 py-4">
            <div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="truncate font-medium">{customer.name}</p><p className="mt-1 truncate text-xs text-muted-foreground">{[customer.company,customer.email,customer.phone].filter(Boolean).join(" · ") || "No contact details"}</p><p className="mt-1 text-xs text-muted-foreground">{[customer.city,customer.country].filter(Boolean).join(", ") || "Location not added"}</p><p className="mt-1 text-xs text-muted-foreground">{customerStats.get(customer.id)?.count ?? 0} orders · Lifetime spend {money(Number(customerStats.get(customer.id)?.spent ?? 0))}</p></div><span className="rounded-full border border-border px-2.5 py-1 text-xs capitalize text-muted-foreground">{customer.segment}</span></div>
            <details className="mt-3"><summary className="w-fit cursor-pointer text-xs font-medium text-primary">Edit customer</summary>
              <form action={updateCustomer} className="mt-4 grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="id" value={customer.id}/>
                <label className="text-sm font-medium">Name<input required name="name" maxLength={180} defaultValue={customer.name} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
                <label className="text-sm font-medium">Email<input name="email" type="email" defaultValue={customer.email ?? ""} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
                <label className="text-sm font-medium">Phone<input name="phone" maxLength={40} defaultValue={customer.phone ?? ""} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
                <label className="text-sm font-medium">Company<input name="company" maxLength={120} defaultValue={customer.company ?? ""} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
                <label className="text-sm font-medium">City<input name="city" maxLength={100} defaultValue={customer.city ?? ""} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
                <label className="text-sm font-medium">Country<input name="country" maxLength={100} defaultValue={customer.country ?? ""} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
                <label className="text-sm font-medium">Segment<select name="segment" defaultValue={customer.segment} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="retail">Retail</option><option value="wholesale">Wholesale</option><option value="vip">VIP</option></select></label>
                <label className="text-sm font-medium sm:col-span-2">Notes<textarea name="notes" rows={2} defaultValue={customer.notes ?? ""} className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"/></label>
                <div className="sm:col-span-2"><Button type="submit" size="sm">Save changes</Button></div>
              </form>
              {canDelete && <form action={deleteCustomer} className="mt-2"><input type="hidden" name="id" value={customer.id}/><Button type="submit" size="sm" variant="destructive">Delete customer</Button></form>}
            </details>
          </article>)}</div> : <div className="px-6 py-14 text-center"><ContactRound className="mx-auto size-8 text-muted-foreground"/><h3 className="mt-3 font-semibold">No customers yet</h3><p className="mt-1 text-sm text-muted-foreground">Your customer directory will appear here as you add people.</p></div>}
        </section>
        <section className="h-fit rounded-2xl border border-border bg-card p-5"><div className="flex items-center gap-2"><Plus className="size-4 text-primary"/><h2 className="font-semibold">Add a customer</h2></div>
          <form action={createCustomer} className="mt-5 space-y-4">
            <label className="block text-sm font-medium">Customer name<input required maxLength={180} name="name" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" placeholder="Full name"/></label>
            <label className="block text-sm font-medium">Email <span className="font-normal text-muted-foreground">(optional)</span><input name="email" type="email" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" placeholder="name@example.com"/></label>
            <label className="block text-sm font-medium">Phone<input name="phone" maxLength={40} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
            <label className="block text-sm font-medium">Company<input name="company" maxLength={120} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
            <div className="grid grid-cols-2 gap-3"><label className="block text-sm font-medium">City<input name="city" maxLength={100} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label><label className="block text-sm font-medium">Country<input name="country" maxLength={100} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label></div>
            <label className="block text-sm font-medium">Segment<select name="segment" defaultValue="retail" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="retail">Retail</option><option value="wholesale">Wholesale</option><option value="vip">VIP</option></select></label>
            <label className="block text-sm font-medium">Notes<textarea name="notes" rows={2} className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"/></label>
            <Button type="submit" className="w-full">Save customer</Button>
          </form>
        </section>
      </div>
    </main>
  )
}
