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
    .select("workspace_id")
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle()

  if (error || !membership) redirect("/workspace?error=workspace")
  return { supabase, workspaceId: membership.workspace_id }
}

export async function createProduct(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim()
  const sku = String(formData.get("sku") ?? "").trim()
  const categoryName = String(formData.get("category_name") ?? "").trim()
  const description = String(formData.get("description") ?? "").trim()
  const price = Number(formData.get("price") ?? 0)
  const cost = Number(formData.get("cost") ?? 0)

  if (!name || name.length > 180 || !Number.isFinite(price) || price < 0 || !Number.isFinite(cost) || cost < 0) {
    redirect("/workspace/products?error=validation")
  }

  const { supabase, workspaceId } = await getOwnedWorkspace()
  const { error } = await supabase.from("products").insert({
    workspace_id: workspaceId,
    name,
    sku: sku || null,
    category_name: categoryName,
    description,
    price,
    cost,
    stock: 0,
    reorder_level: 0,
    status: "active",
  })

  if (error) redirect("/workspace/products?error=save")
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
  })

  if (error) redirect("/workspace/customers?error=save")
  revalidatePath("/workspace/customers")
  revalidatePath("/workspace")
  redirect("/workspace/customers?created=1")
}
