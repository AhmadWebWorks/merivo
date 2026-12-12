"use client"

import { useMemo, useState } from "react"
import { Building2, Mail, MapPin, Pencil, Phone, Plus, Search, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { createCustomer, updateCustomer } from "@/app/workspace/actions"

type Customer = { id: string; name: string; email: string | null; phone: string | null; company: string | null; city: string | null; country: string | null; segment: string; notes: string | null; created_at: string }
type Order = { id: string; number: string; customer_id: string | null; status: string; total: number; created_at: string; order_items: { id: string }[] | null }

export function WorkspaceCustomersView({ customers, orders, currency }: { customers: Customer[]; orders: Order[]; currency: string }) {
  const [query, setQuery] = useState("")
  const [selected, setSelected] = useState<Customer | null>(null)
  const [editing, setEditing] = useState<Customer | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency, maximumFractionDigits: 2 }).format(value)
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return customers.filter(customer => !q || [customer.name, customer.email, customer.phone, customer.company].some(value => value?.toLowerCase().includes(q)))
  }, [customers, query])
  const selectedOrders = selected ? orders.filter(order => order.customer_id === selected.id) : []
  const selectedRevenue = selectedOrders.filter(order => order.status !== "cancelled").reduce((sum, order) => sum + Number(order.total), 0)
  const startCreate = () => { setEditing(null); setFormOpen(true); setSelected(null) }
  const startEdit = () => { if (selected) { setEditing(selected); setFormOpen(true); setSelected(null) } }

  return <div className="space-y-6">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Relationships</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Customers</h1><p className="mt-2 text-sm text-muted-foreground">Customer profiles, purchase history, and lifetime value in one place.</p></div><Button onClick={startCreate}><Plus className="mr-2 size-4"/>Add customer</Button></div>
    <section className="grid gap-3 sm:grid-cols-3"><div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Customer profiles</p><p className="mt-2 text-2xl font-bold">{customers.length}</p></div><div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Customers with orders</p><p className="mt-2 text-2xl font-bold">{new Set(orders.map(order => order.customer_id).filter(Boolean)).size}</p></div><div className="rounded-xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Tracked customer sales</p><p className="mt-2 text-2xl font-bold">{money(orders.filter(order => order.customer_id && order.status !== "cancelled").reduce((sum, order) => sum + Number(order.total), 0))}</p></div></section>
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4"><div><h2 className="font-semibold">Customer directory</h2><p className="text-xs text-muted-foreground">{filtered.length} of {customers.length} customers</p></div><div className="relative w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"/><Input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name, email, company…" className="pl-9"/></div></div>
      {filtered.length ? <div className="divide-y divide-border">{filtered.map(customer => {
        const customerOrders = orders.filter(order => order.customer_id === customer.id)
        const spend = customerOrders.filter(order => order.status !== "cancelled").reduce((sum, order) => sum + Number(order.total), 0)
        return <button key={customer.id} type="button" onClick={() => setSelected(customer)} className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-muted/40">
          <span className="flex min-w-0 items-center gap-3"><span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{customer.name.split(/\s+/).slice(0,2).map(part=>part[0]).join("").toUpperCase()}</span><span className="min-w-0"><span className="block truncate text-sm font-semibold">{customer.name}</span><span className="mt-1 block truncate text-xs text-muted-foreground">{[customer.company,customer.email,customer.phone].filter(Boolean).join(" · ") || "No contact details"}</span></span></span>
          <span className="flex items-center gap-5"><span className="hidden text-right sm:block"><span className="block text-sm font-semibold tabular-nums">{money(spend)}</span><span className="text-xs text-muted-foreground">{customerOrders.length} orders</span></span><span className="rounded-full border border-border px-2.5 py-1 text-[11px] capitalize text-muted-foreground">{customer.segment}</span><span className="text-xs text-primary">View</span></span>
        </button>
      })}</div> : <div className="px-6 py-16 text-center"><Users className="mx-auto size-8 text-muted-foreground"/><h3 className="mt-3 font-semibold">{query ? "No matching customers" : "No customers yet"}</h3><p className="mt-1 text-sm text-muted-foreground">{query ? "Try a different search term." : "Add your first customer profile to connect purchases and customer insights."}</p><Button className="mt-4" onClick={startCreate}><Plus className="mr-2 size-4"/>Add customer</Button></div>}
    </section>

    <Sheet open={!!selected} onOpenChange={open => !open && setSelected(null)}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {selected && <><SheetHeader className="border-b border-border pb-4"><div className="flex items-start justify-between gap-3 pr-7"><div className="min-w-0"><SheetTitle className="text-xl">{selected.name}</SheetTitle><SheetDescription>{selected.company || "Individual customer"} · Customer since {new Date(selected.created_at).toLocaleDateString()}</SheetDescription></div><Button variant="outline" size="sm" onClick={startEdit}><Pencil className="mr-2 size-3.5"/>Edit</Button></div></SheetHeader>
          <div className="space-y-6 px-4 pb-6"><div className="grid grid-cols-3 divide-x divide-border rounded-xl border border-border"><div className="p-3"><p className="text-[11px] text-muted-foreground">Lifetime sales</p><p className="mt-1 text-sm font-bold tabular-nums">{money(selectedRevenue)}</p></div><div className="p-3"><p className="text-[11px] text-muted-foreground">Orders</p><p className="mt-1 text-sm font-bold">{selectedOrders.length}</p></div><div className="p-3"><p className="text-[11px] text-muted-foreground">Avg. order</p><p className="mt-1 text-sm font-bold">{money(selectedOrders.filter(order => order.status !== "cancelled").length ? selectedRevenue / selectedOrders.filter(order => order.status !== "cancelled").length : 0)}</p></div></div>
          <section><h3 className="text-sm font-semibold">Contact details</h3><div className="mt-3 space-y-3 text-sm text-muted-foreground">{selected.email && <p className="flex items-center gap-2"><Mail className="size-4"/>{selected.email}</p>}{selected.phone && <p className="flex items-center gap-2"><Phone className="size-4"/>{selected.phone}</p>}{(selected.city || selected.country) && <p className="flex items-center gap-2"><MapPin className="size-4"/>{[selected.city,selected.country].filter(Boolean).join(", ")}</p>}{selected.company && <p className="flex items-center gap-2"><Building2 className="size-4"/>{selected.company}</p>}</div>{selected.notes && <p className="mt-3 rounded-lg bg-muted p-3 text-sm">{selected.notes}</p>}</section>
          <section><h3 className="text-sm font-semibold">Purchase history</h3>{selectedOrders.length ? <div className="mt-3 divide-y divide-border rounded-xl border border-border">{selectedOrders.slice(0,20).map(order=><div key={order.id} className="flex items-center justify-between gap-3 px-3 py-3"><div><p className="font-mono text-sm font-semibold">{order.number}</p><p className="mt-1 text-xs text-muted-foreground">{new Date(order.created_at).toLocaleDateString()} · {order.order_items?.length ?? 0} items</p></div><div className="text-right"><p className="text-sm font-semibold">{money(Number(order.total))}</p><p className="text-xs capitalize text-muted-foreground">{order.status}</p></div></div>)}</div> : <p className="mt-3 rounded-lg border border-dashed border-border p-5 text-center text-sm text-muted-foreground">No linked orders yet.</p>}</section></div></>}
      </SheetContent>
    </Sheet>

    <Sheet open={formOpen} onOpenChange={setFormOpen}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl"><SheetHeader><SheetTitle>{editing ? "Edit customer" : "Add customer"}</SheetTitle><SheetDescription>Save customer details once and connect them to future orders.</SheetDescription></SheetHeader>
        <form key={editing?.id ?? "new-customer"} action={editing ? updateCustomer : createCustomer} className="grid gap-4 px-4 pb-6 sm:grid-cols-2">
          {editing && <input type="hidden" name="id" value={editing.id}/>}
          <label className="text-sm font-medium">Full name<input required name="name" maxLength={180} defaultValue={editing?.name ?? ""} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
          <label className="text-sm font-medium">Company<input name="company" maxLength={120} defaultValue={editing?.company ?? ""} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
          <label className="text-sm font-medium">Email<input name="email" type="email" defaultValue={editing?.email ?? ""} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
          <label className="text-sm font-medium">Phone<input name="phone" maxLength={40} defaultValue={editing?.phone ?? ""} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
          <label className="text-sm font-medium">City<input name="city" maxLength={100} defaultValue={editing?.city ?? ""} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
          <label className="text-sm font-medium">Country<input name="country" maxLength={100} defaultValue={editing?.country ?? ""} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
          <label className="text-sm font-medium sm:col-span-2">Customer segment<select name="segment" defaultValue={editing?.segment ?? "retail"} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="retail">Retail</option><option value="wholesale">Wholesale</option><option value="vip">VIP</option></select></label>
          <label className="text-sm font-medium sm:col-span-2">Notes<textarea name="notes" rows={3} defaultValue={editing?.notes ?? ""} className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"/></label>
          <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="outline" onClick={()=>setFormOpen(false)}>Cancel</Button><Button type="submit">{editing ? "Save changes" : "Create customer"}</Button></div>
        </form>
      </SheetContent>
    </Sheet>
  </div>
}
