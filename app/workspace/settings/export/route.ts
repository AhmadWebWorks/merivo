import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response("Authentication required", { status: 401 })
  const { data: membership } = await supabase.from("workspace_memberships").select("workspace_id,role").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
  if (!membership) return new Response("Workspace not found", { status: 403 })
  const workspaceId = membership.workspace_id
  const [{ data: workspace }, { data: products }, { data: customers }, { data: orders }, { data: orderItems }, { data: movements }, { data: activity }] = await Promise.all([
    supabase.from("workspaces").select("id,name,slug,currency,timezone,settings,created_at").eq("id", workspaceId).maybeSingle(),
    supabase.from("products").select("*").eq("workspace_id", workspaceId),
    supabase.from("customers").select("*").eq("workspace_id", workspaceId),
    supabase.from("orders").select("*").eq("workspace_id", workspaceId),
    supabase.from("order_items").select("*").eq("workspace_id", workspaceId),
    supabase.from("stock_movements").select("*").eq("workspace_id", workspaceId),
    supabase.from("activity_logs").select("*").eq("workspace_id", workspaceId),
  ])
  const payload = { exportedAt: new Date().toISOString(), workspace, products: products ?? [], customers: customers ?? [], orders: orders ?? [], orderItems: orderItems ?? [], stockMovements: movements ?? [], activity: activity ?? [] }
  const filename = "merivo-workspace-" + new Date().toISOString().slice(0, 10) + ".json"
  return new Response(JSON.stringify(payload, null, 2), { headers: { "Content-Type": "application/json; charset=utf-8", "Content-Disposition": 'attachment; filename="' + filename + '"', "Cache-Control": "private, no-store" } })
}
