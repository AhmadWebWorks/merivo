import { createClient } from "@/lib/supabase/server"

const validDate = (value: string | null) => !!value && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(value))
const csvCell = (value: unknown) => {
  const raw = String(value ?? "")
  const safe = /^[=+\-@]/.test(raw) ? "'" + raw : raw
  return '"' + safe.replaceAll('"', '""') + '"'
}
const htmlCell = (value: unknown) => String(value ?? "").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;")

export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return new Response("Authentication required", { status: 401 })
  const { data: membership } = await supabase.from("workspace_memberships").select("workspace_id").eq("user_id",user.id).order("created_at",{ascending:false}).limit(1).maybeSingle()
  if (!membership) return new Response("Workspace not found", { status: 403 })
  const { data: subscription } = await supabase.from("workspace_subscriptions").select("plan_key,status").eq("workspace_id",membership.workspace_id).maybeSingle()
  if (subscription?.plan_key !== "premium" || !["active","trialing"].includes(subscription.status)) return new Response("Premium required", { status: 403 })

  const url = new URL(request.url)
  const from = url.searchParams.get("from")
  const to = url.searchParams.get("to")
  const format = url.searchParams.get("format") === "xls" ? "xls" : "csv"
  if (!validDate(from) || !validDate(to) || from! > to!) return new Response("Choose a valid date range", { status: 400 })
  const start = new Date(from + "T00:00:00.000Z").toISOString()
  const end = new Date(to + "T23:59:59.999Z").toISOString()
  const [{ data: orders, error }, { data: workspace }] = await Promise.all([
    supabase.from("orders").select("number,status,channel,total,created_at,order_items(name,sku,quantity,price)").eq("workspace_id",membership.workspace_id).gte("created_at",start).lte("created_at",end).neq("status","cancelled").order("created_at",{ascending:false}),
    supabase.from("workspaces").select("currency").eq("id",membership.workspace_id).maybeSingle()
  ])
  if (error) return new Response("Could not export sales data", { status: 500 })
  const currency = workspace?.currency ?? "USD"
  const rows: unknown[][] = [["Order number","Date","Status","Channel","Item","SKU","Quantity","Unit price","Line total (" + currency + ")","Order total (" + currency + ")"]]
  for (const order of orders ?? []) {
    const items = order.order_items ?? []
    if (!items.length) rows.push([order.number,order.created_at,order.status,order.channel,"","","","","",order.total])
    for (const item of items) rows.push([order.number,order.created_at,order.status,order.channel,item.name,item.sku,item.quantity,item.price,Number(item.price)*item.quantity,order.total])
  }
  const filename = "merivo-sales-" + from + "-to-" + to
  if (format === "xls") {
    const table = rows.map((row,index)=>"<tr>" + row.map(cell=>index===0?"<th>"+htmlCell(cell)+"</th>":"<td>"+htmlCell(cell)+"</td>").join("") + "</tr>").join("")
    const body = "<!doctype html><html><head><meta charset=\"utf-8\"></head><body><table border=\"1\">" + table + "</table></body></html>"
    return new Response(body,{headers:{"Content-Type":"application/vnd.ms-excel; charset=utf-8","Content-Disposition":'attachment; filename="' + filename + '.xls"',"Cache-Control":"private, no-store"}})
  }
  const csv = "\uFEFF" + rows.map(row=>row.map(csvCell).join(",")).join("\r\n")
  return new Response(csv,{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="' + filename + '.csv"',"Cache-Control":"private, no-store"}})
}
