import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, ContactRound, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { createCustomer } from "../actions"

export const dynamic = "force-dynamic"
export const metadata = { title: "Customers · Merivo", robots: { index: false } }

type SearchParams = Promise<{ created?: string; error?: string }>

export default async function CustomersPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")

  const { data: membership } = await supabase.from("workspace_memberships")
    .select("workspace_id").eq("user_id", user.id).order("created_at").limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")

  const { data: customers, error } = await supabase.from("customers")
    .select("id, name, email, phone, company, city, country, segment, created_at")
    .eq("workspace_id", membership.workspace_id)
    .order("created_at", { ascending: false })

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Relationships</p>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Customers</h1>
          <p className="mt-2 text-sm text-muted-foreground">A private customer directory for your business.</p>
        </div>
        <Button asChild variant="outline"><Link href="/workspace"><ArrowLeft className="mr-2 size-4" />Overview</Link></Button>
      </div>

      {params.created && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">Customer saved successfully.</p>}
      {params.error && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{params.error === "validation" ? "Please check the customer name, email and segment." : "Customer could not be saved. Please try again."}</p>}
      {error && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 p-3 text-sm text-destructive">Customers could not be loaded.</p>}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div><h2 className="font-semibold">Customer directory</h2><p className="text-xs text-muted-foreground">{customers?.length ?? 0} saved customers</p></div>
            <ContactRound className="size-5 text-muted-foreground" />
          </div>
          {customers?.length ? (
            <div className="divide-y divide-border">
              {customers.map((customer) => <div key={customer.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0"><p className="truncate font-medium">{customer.name}</p><p className="mt-1 truncate text-xs text-muted-foreground">{[customer.company, customer.email, customer.phone].filter(Boolean).join(" · ") || "No contact details"}</p><p className="mt-1 text-xs text-muted-foreground">{[customer.city, customer.country].filter(Boolean).join(", ") || "Location not added"}</p></div>
                <span className="rounded-full border border-border px-2.5 py-1 text-xs capitalize text-muted-foreground">{customer.segment}</span>
              </div>)}
            </div>
          ) : <div className="px-6 py-14 text-center"><ContactRound className="mx-auto size-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">No customers yet</h3><p className="mt-1 text-sm text-muted-foreground">Your customer directory will appear here as you add people.</p></div>}
        </section>

        <section className="h-fit rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2"><Plus className="size-4 text-primary" /><h2 className="font-semibold">Add a customer</h2></div>
          <form action={createCustomer} className="mt-5 space-y-4">
            <label className="block text-sm font-medium">Customer name<input required maxLength={180} name="name" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" placeholder="Full name" /></label>
            <label className="block text-sm font-medium">Email<input name="email" type="email" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" placeholder="name@example.com" /></label>
            <label className="block text-sm font-medium">Phone<input name="phone" maxLength={40} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" /></label>
            <label className="block text-sm font-medium">Company<input name="company" maxLength={120} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">City<input name="city" maxLength={100} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" /></label>
              <label className="block text-sm font-medium">Country<input name="country" maxLength={100} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" /></label>
            </div>
            <label className="block text-sm font-medium">Segment<select name="segment" defaultValue="retail" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="retail">Retail</option><option value="wholesale">Wholesale</option><option value="vip">VIP</option></select></label>
            <Button type="submit" className="w-full">Save customer</Button>
          </form>
        </section>
      </div>
    </main>
  )
}
