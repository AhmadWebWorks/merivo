import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { WorkspaceCustomersView } from "@/components/customers/workspace-customers-view"

export const dynamic = "force-dynamic"
export const metadata = { title: "Customers · Merivo", robots: { index: false } }

export default async function CustomersPage() {
  const supabase = await createClient()
  const { data: claimsResult } = await supabase.auth.getClaims()
  const userId = claimsResult?.claims?.sub
  if (!userId) redirect("/sign-in")
  const { data: membership } = await supabase.from("workspace_memberships")
    .select("workspace_id").eq("user_id", userId).order("created_at", { ascending: false }).limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")

  const [{ data: customers, error }, { data: orders }, { data: workspace }] = await Promise.all([
    supabase.from("customers").select("id,name,email,phone,company,city,country,segment,notes,created_at")
      .eq("workspace_id", membership.workspace_id).order("created_at", { ascending: false }),
    supabase.from("orders").select("id,number,customer_id,status,total,created_at,order_items(id)")
      .eq("workspace_id", membership.workspace_id).order("created_at", { ascending: false }).limit(500),
    supabase.from("workspaces").select("currency").eq("id", membership.workspace_id).maybeSingle(),
  ])
  if (error) return <main className="mx-auto max-w-6xl"><p role="alert" className="rounded-xl border border-destructive/30 bg-card p-5 text-sm text-destructive">Customer records could not be loaded.</p></main>
  return <main className="mx-auto max-w-7xl"><WorkspaceCustomersView customers={customers ?? []} orders={(orders ?? []) as never} currency={workspace?.currency ?? "USD"} /></main>
}
