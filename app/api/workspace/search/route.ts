import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const url = new URL(request.url)
  const query = (url.searchParams.get("q") ?? "").trim().slice(0, 80)
  if (query.length < 2) return NextResponse.json({ results: [] })

  const supabase = await createClient()
  const { data: claimsResult } = await supabase.auth.getClaims()
  const userId = claimsResult?.claims?.sub
  if (!userId) return NextResponse.json({ error: "Authentication required" }, { status: 401 })

  const { data: membership, error: membershipError } = await supabase
    .from("workspace_memberships")
    .select("workspace_id")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()
  if (membershipError || !membership) return NextResponse.json({ error: "Workspace unavailable" }, { status: 403 })

  const pattern = `%${query.replace(/[^\\p{L}\\p{N}\\s_-]/gu, " ").replace(/\s+/g, " ").trim()}%`
  const [products, orders, customers] = await Promise.all([
    supabase.from("products").select("id,name,sku,stock,status").eq("workspace_id", membership.workspace_id)
      .or(`name.ilike.${pattern},sku.ilike.${pattern}`).limit(6),
    supabase.from("orders").select("id,number,status,total,created_at").eq("workspace_id", membership.workspace_id)
      .ilike("number", pattern).order("created_at", { ascending: false }).limit(6),
    supabase.from("customers").select("id,name,email,phone").eq("workspace_id", membership.workspace_id)
      .or(`name.ilike.${pattern},email.ilike.${pattern}`).limit(6),
  ])

  const results = [
    ...(products.data ?? []).map(item => ({ id: item.id, type: "Product", title: item.name, detail: [item.sku, `${item.stock} in stock`, item.status].filter(Boolean).join(" · "), href: "/workspace/products" })),
    ...(orders.data ?? []).map(item => ({ id: item.id, type: "Order", title: item.number, detail: `${item.status} · ${Number(item.total).toFixed(2)}`, href: "/workspace/orders" })),
    ...(customers.data ?? []).map(item => ({ id: item.id, type: "Customer", title: item.name, detail: item.email || item.phone || "Customer record", href: "/workspace/customers" })),
  ]
  return NextResponse.json({ results })
}
