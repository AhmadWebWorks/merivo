"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

async function getOwnedWorkspace() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")

  const { data: membership, error } = await supabase
    .from("workspace_memberships")
    .select("workspace_id, role")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (error || !membership) redirect("/workspace?error=workspace")
  return { supabase, workspaceId: membership.workspace_id, role: membership.role }
}

export async function createProduct(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim()
  const sku = String(formData.get("sku") ?? "").trim()
  const categoryName = String(formData.get("category_name") ?? "").trim()
  const description = String(formData.get("description") ?? "").trim()
  const price = Number(formData.get("price") ?? 0)
  const cost = Number(formData.get("cost") ?? 0)
  const reorderLevel = Number(formData.get("reorder_level") ?? 0)

  if (!name || name.length > 180 || !Number.isFinite(price) || price < 0 || !Number.isFinite(cost) || cost < 0 || !Number.isInteger(reorderLevel) || reorderLevel < 0 || reorderLevel > 100000) {
    redirect("/workspace/products?error=validation")
  }

  const { supabase, workspaceId } = await getOwnedWorkspace()
  const [{ count }, { data: subscription }] = await Promise.all([
    supabase.from("products").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId),
    supabase.from("workspace_subscriptions").select("plan_key,status").eq("workspace_id", workspaceId).maybeSingle(),
  ])
  const premium = subscription?.plan_key === "premium" && ["active", "trialing"].includes(subscription.status)
  if ((count ?? 0) >= (premium ? 100 : 20)) redirect("/workspace/products?error=limit")

  // The Postgres trigger remains authoritative and protects against concurrent requests.
  const { error } = await supabase.from("products").insert({
    workspace_id: workspaceId,
    name,
    sku: sku || null,
    category_name: categoryName,
    description,
    price,
    cost,
    reorder_level: reorderLevel,
    status: "active",
  })

  if (error) redirect(error.code === "23514" ? "/workspace/products?error=limit" : "/workspace/products?error=save")
  revalidatePath("/workspace/products")
  revalidatePath("/workspace")
  redirect("/workspace/products?created=1")
}

export async function createCustomer(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim()
  const email = String(formData.get("email") ?? "").trim()
  const phone = String(formData.get("phone") ?? "").trim()
  const company = String(formData.get("company") ?? "").trim()
  const city = String(formData.get("city") ?? "").trim()
  const country = String(formData.get("country") ?? "").trim()
  const segment = String(formData.get("segment") ?? "retail")
  const notes = String(formData.get("notes") ?? "").trim()

  if (!name || name.length > 180 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || !["retail", "wholesale", "vip"].includes(segment)) {
    redirect("/workspace/customers?error=validation")
  }

  const { supabase, workspaceId } = await getOwnedWorkspace()
  const { error } = await supabase.from("customers").insert({
    workspace_id: workspaceId,
    name,
    email: email || null,
    phone,
    company,
    city,
    country,
    segment,
    notes,
  })

  if (error) redirect("/workspace/customers?error=save")
  revalidatePath("/workspace/customers")
  revalidatePath("/workspace")
  redirect("/workspace/customers?created=1")
}

export async function createOrder(formData: FormData) {
  const customerValue = String(formData.get("customer_id") ?? "").trim()
  const channel = String(formData.get("channel") ?? "online")
  const notes = String(formData.get("notes") ?? "").trim()
  const productIds = formData.getAll("product_id").map((value) => String(value).trim())
  const quantities = formData.getAll("quantity").map((value) => Number(value))
  const items = productIds.flatMap((product_id, index) => {
    if (!product_id) return []
    const quantity = quantities[index]
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) return []
    return [{ product_id, quantity }]
  })

  if (!items.length || items.length !== productIds.filter(Boolean).length || items.length > 3) {
    redirect("/workspace/orders?error=validation")
  }

  const { supabase } = await getOwnedWorkspace()
  const { error } = await supabase.rpc("merivo_create_order", {
    p_customer_id: customerValue || null,
    p_channel: channel,
    p_notes: notes,
    p_items: items,
  })

  if (error) redirect("/workspace/orders?error=save")
  revalidatePath("/workspace/orders")
  revalidatePath("/workspace/inventory")
  revalidatePath("/workspace")
  redirect("/workspace/orders?created=1")
}

export async function updateOrderStatus(formData: FormData) {
  const orderId = String(formData.get("order_id") ?? "").trim()
  const status = String(formData.get("status") ?? "").trim()
  if (!orderId || !["processing", "shipped", "delivered", "cancelled"].includes(status)) {
    redirect("/workspace/orders?error=validation")
  }
  const { supabase } = await getOwnedWorkspace()
  const { error } = await supabase.rpc("merivo_update_order_status", {
    p_order_id: orderId,
    p_new_status: status,
  })
  if (error) redirect("/workspace/orders?error=status")
  revalidatePath("/workspace/orders")
  revalidatePath("/workspace/inventory")
  revalidatePath("/workspace")
  redirect("/workspace/orders?updated=1")
}

export async function adjustStock(formData: FormData) {
  const productId = String(formData.get("product_id") ?? "").trim()
  const change = Number(formData.get("change"))
  const reason = String(formData.get("reason") ?? "").trim()
  if (!productId || !Number.isInteger(change) || change === 0 || Math.abs(change) > 100000) {
    redirect("/workspace/inventory?error=validation")
  }
  const { supabase } = await getOwnedWorkspace()
  const { error } = await supabase.rpc("merivo_adjust_stock", {
    p_product_id: productId,
    p_change: change,
    p_reason: reason,
  })
  if (error) redirect("/workspace/inventory?error=adjust")
  revalidatePath("/workspace/inventory")
  revalidatePath("/workspace")
  redirect("/workspace/inventory?adjusted=1")
}

export async function updateReorderLevel(formData: FormData) {
  const productId = String(formData.get("product_id") ?? "").trim()
  const reorderLevel = Number(formData.get("reorder_level"))
  if (!productId || !Number.isInteger(reorderLevel) || reorderLevel < 0 || reorderLevel > 100000) {
    redirect("/workspace/inventory?error=reorder")
  }
  const { supabase, workspaceId } = await getOwnedWorkspace()
  const { error } = await supabase.from("products").update({
    reorder_level: reorderLevel,
    updated_at: new Date().toISOString(),
  }).eq("id", productId).eq("workspace_id", workspaceId)
  if (error) redirect("/workspace/inventory?error=reorder")
  revalidatePath("/workspace/inventory")
  revalidatePath("/workspace")
  redirect("/workspace/inventory?reorderUpdated=1")
}

export async function updateAccountProfile(formData: FormData) {
  const fullName = String(formData.get("full_name") ?? "").trim()
  if (fullName.length < 2 || fullName.length > 120) redirect("/workspace/settings?error=profile")
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")
  const { error } = await supabase.from("profiles").update({ full_name: fullName, updated_at: new Date().toISOString() }).eq("id", user.id)
  if (error) redirect("/workspace/settings?error=profile")
  revalidatePath("/workspace")
  revalidatePath("/workspace/settings")
  redirect("/workspace/settings?profileSaved=1")
}

export async function updateWorkspaceSettings(formData: FormData) {
  const fullName = String(formData.get("full_name") ?? "").trim()
  const businessName = String(formData.get("business_name") ?? "").trim()
  const currency = String(formData.get("currency") ?? "").trim().toUpperCase()
  const timezone = String(formData.get("timezone") ?? "").trim()
  const business = {
    email: String(formData.get("business_email") ?? "").trim(),
    phone: String(formData.get("business_phone") ?? "").trim(),
    website: String(formData.get("business_website") ?? "").trim(),
    address: String(formData.get("business_address") ?? "").trim(),
    taxId: String(formData.get("business_tax_id") ?? "").trim(),
  }
  let timezoneValid = false
  try { new Intl.DateTimeFormat("en-US", { timeZone: timezone }); timezoneValid = true } catch { timezoneValid = false }
  const preferences = {
    emailNotifications: formData.get("email_notifications") === "on",
    lowStockAlerts: formData.get("low_stock_alerts") === "on",
    weeklyDigest: formData.get("weekly_digest") === "on",
    defaultReorderLevel: Number(formData.get("default_reorder_level") ?? 5),
  }
  if (fullName.length < 2 || fullName.length > 120 || businessName.length < 2 || businessName.length > 120 || !/^[A-Z]{3}$/.test(currency) || !timezoneValid || timezone.length > 80 ||
    (business.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(business.email)) ||
    (business.website && !/^https?:\/\//i.test(business.website)) ||
    preferences.defaultReorderLevel < 0 || preferences.defaultReorderLevel > 100000 || !Number.isInteger(preferences.defaultReorderLevel)) {
    redirect("/workspace/settings?error=validation")
  }

  const { supabase, role } = await getOwnedWorkspace()
  if (!["owner", "admin"].includes(role)) redirect("/workspace/settings?error=permission")

  const { error } = await supabase.rpc("merivo_update_workspace_settings", {
    p_full_name: fullName,
    p_business_name: businessName,
    p_currency: currency,
    p_timezone: timezone,
    p_settings: { business, preferences },
  })
  if (error) redirect("/workspace/settings?error=save")

  revalidatePath("/workspace")
  revalidatePath("/workspace/settings")
  redirect("/workspace/settings?saved=1")
}

export async function updateProduct(formData: FormData) {
  const id = String(formData.get("id") ?? "").trim()
  const name = String(formData.get("name") ?? "").trim()
  const sku = String(formData.get("sku") ?? "").trim()
  const categoryName = String(formData.get("category_name") ?? "").trim()
  const description = String(formData.get("description") ?? "").trim()
  const price = Number(formData.get("price"))
  const cost = Number(formData.get("cost"))
  const reorderLevel = Number(formData.get("reorder_level"))
  const status = String(formData.get("status") ?? "active")
  if (!id || !name || name.length > 180 || !Number.isFinite(price) || price < 0 || !Number.isFinite(cost) || cost < 0 || !Number.isInteger(reorderLevel) || reorderLevel < 0 || !["active","draft","archived"].includes(status)) redirect("/workspace/products?error=validation")
  const { supabase, workspaceId } = await getOwnedWorkspace()
  const { error } = await supabase.from("products").update({
    name, sku: sku || null, category_name: categoryName, description, price, cost,
    reorder_level: reorderLevel, status, updated_at: new Date().toISOString(),
  }).eq("id", id).eq("workspace_id", workspaceId)
  if (error) redirect("/workspace/products?error=update")
  revalidatePath("/workspace/products")
  revalidatePath("/workspace/inventory")
  revalidatePath("/workspace/analytics")
  redirect("/workspace/products?updated=1")
}

export async function deleteProduct(formData: FormData) {
  const id = String(formData.get("id") ?? "").trim()
  if (!id) redirect("/workspace/products?error=validation")
  const { supabase, workspaceId, role } = await getOwnedWorkspace()
  if (!["owner","admin"].includes(role)) redirect("/workspace/products?error=permission")
  const { data: product } = await supabase.from("products").select("stock").eq("id", id).eq("workspace_id", workspaceId).maybeSingle()
  if (!product) redirect("/workspace/products?error=delete")
  if (product.stock > 0) redirect("/workspace/products?error=stock")
  const { data: openOrders } = await supabase.from("orders").select("id")
    .eq("workspace_id", workspaceId).in("status", ["pending", "processing"])
  if (openOrders?.length) {
    const { data: linkedLines } = await supabase.from("order_items").select("id")
      .eq("workspace_id", workspaceId).eq("product_id", id).in("order_id", openOrders.map(order => order.id)).limit(1)
    if (linkedLines?.length) redirect("/workspace/products?error=open-order")
  }
  const { error } = await supabase.from("products").delete().eq("id", id).eq("workspace_id", workspaceId)
  if (error) redirect("/workspace/products?error=delete")
  revalidatePath("/workspace/products")
  revalidatePath("/workspace/inventory")
  redirect("/workspace/products?deleted=1")
}

export async function updateCustomer(formData: FormData) {
  const id = String(formData.get("id") ?? "").trim()
  const name = String(formData.get("name") ?? "").trim()
  const email = String(formData.get("email") ?? "").trim()
  const phone = String(formData.get("phone") ?? "").trim()
  const company = String(formData.get("company") ?? "").trim()
  const city = String(formData.get("city") ?? "").trim()
  const country = String(formData.get("country") ?? "").trim()
  const segment = String(formData.get("segment") ?? "retail")
  const notes = String(formData.get("notes") ?? "").trim()
  if (!id || !name || name.length > 180 || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) || !["retail","wholesale","vip"].includes(segment)) redirect("/workspace/customers?error=validation")
  const { supabase, workspaceId } = await getOwnedWorkspace()
  const { error } = await supabase.from("customers").update({
    name, email: email || null, phone, company, city, country, segment, notes, updated_at: new Date().toISOString(),
  }).eq("id", id).eq("workspace_id", workspaceId)
  if (error) redirect("/workspace/customers?error=update")
  revalidatePath("/workspace/customers")
  redirect("/workspace/customers?updated=1")
}

export async function deleteCustomer(formData: FormData) {
  const id = String(formData.get("id") ?? "").trim()
  if (!id) redirect("/workspace/customers?error=validation")
  const { supabase, workspaceId, role } = await getOwnedWorkspace()
  if (!["owner","admin"].includes(role)) redirect("/workspace/customers?error=permission")
  const { error } = await supabase.from("customers").delete().eq("id", id).eq("workspace_id", workspaceId)
  if (error) redirect("/workspace/customers?error=delete")
  revalidatePath("/workspace/customers")
  redirect("/workspace/customers?deleted=1")
}


async function getPremiumWorkspace() {
  const context = await getOwnedWorkspace()
  const { data: subscription } = await context.supabase
    .from("workspace_subscriptions")
    .select("plan_key,status")
    .eq("workspace_id", context.workspaceId)
    .maybeSingle()
  if (subscription?.plan_key !== "premium" || !["active", "trialing"].includes(subscription.status)) {
    redirect("/workspace/reports?error=premium")
  }
  return context
}

export async function issueInvoice(formData: FormData) {
  const orderId = String(formData.get("order_id") ?? "").trim()
  if (!orderId) redirect("/workspace/reports?error=invoice")
  const { supabase, workspaceId } = await getPremiumWorkspace()
  const { data: order } = await supabase.from("orders")
    .select("id,number,status,invoice_status")
    .eq("id", orderId)
    .eq("workspace_id", workspaceId)
    .maybeSingle()
  if (!order || order.status === "cancelled") redirect("/workspace/reports?error=invoice")
  if (order.invoice_status !== "not_issued") redirect("/workspace/reports?error=invoice-exists")
  const issuedAt = new Date()
  const dueAt = new Date(issuedAt)
  dueAt.setDate(dueAt.getDate() + 14)
  const { data: updatedOrder, error } = await supabase.from("orders").update({
    invoice_status: "issued",
    invoice_number: `INV-${order.number}`,
    invoice_issued_at: issuedAt.toISOString(),
    invoice_due_at: dueAt.toISOString(),
  }).eq("id", order.id).eq("workspace_id", workspaceId).eq("invoice_status", "not_issued")
    .select("id,invoice_status,invoice_number,invoice_issued_at,invoice_due_at")
    .maybeSingle()
  if (error) {
    console.error("Invoice issuance failed:", { code: error.code, message: error.message, orderId: order.id, workspaceId })
    redirect("/workspace/reports?error=invoice")
  }
  if (!updatedOrder) redirect("/workspace/reports?error=invoice-conflict")
  revalidatePath("/workspace/reports")
  redirect("/workspace/reports?invoice=issued")
}

export async function updateInvoiceStatus(formData: FormData) {
  const orderId = String(formData.get("order_id") ?? "").trim()
  const status = String(formData.get("invoice_status") ?? "").trim()
  if (!orderId || !["paid", "overdue"].includes(status)) redirect("/workspace/reports?error=invoice")
  const { supabase, workspaceId } = await getPremiumWorkspace()
  const { data: order } = await supabase.from("orders")
    .select("id,invoice_status")
    .eq("id", orderId)
    .eq("workspace_id", workspaceId)
    .maybeSingle()
  if (!order || !["issued", "overdue", "paid"].includes(order.invoice_status)) redirect("/workspace/reports?error=invoice")
  const { data: updatedOrder, error } = await supabase.from("orders").update({
    invoice_status: status,
    invoice_paid_at: status === "paid" ? new Date().toISOString() : null,
  }).eq("id", order.id).eq("workspace_id", workspaceId)
    .select("id,invoice_status,invoice_paid_at")
    .maybeSingle()
  if (error) {
    console.error("Invoice status update failed:", { code: error.code, message: error.message, orderId: order.id, workspaceId })
    redirect("/workspace/reports?error=invoice")
  }
  if (!updatedOrder) redirect("/workspace/reports?error=invoice-conflict")
  revalidatePath("/workspace/reports")
  redirect("/workspace/reports?invoice=updated")
}
