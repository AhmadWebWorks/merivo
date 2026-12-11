"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export async function addWorkspaceMember(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    redirect("/workspace/team?error=" + encodeURIComponent("Enter a valid email address."))
  }
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")
  const { data, error } = await supabase.functions.invoke("merivo-workspace-team", { body: { action: "add", email } })
  if (error || data?.error) {
    redirect("/workspace/team?error=" + encodeURIComponent(data?.error ?? "The member could not be added. Please try again."))
  }
  revalidatePath("/workspace/team")
  redirect("/workspace/team?success=added")
}

export async function removeWorkspaceMember(formData: FormData) {
  const userId = String(formData.get("user_id") ?? "").trim()
  if (!userId) redirect("/workspace/team?error=" + encodeURIComponent("Choose a workspace member."))
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")
  const { data, error } = await supabase.functions.invoke("merivo-workspace-team", { body: { action: "remove", user_id: userId } })
  if (error || data?.error) {
    redirect("/workspace/team?error=" + encodeURIComponent(data?.error ?? "The member could not be removed. Please try again."))
  }
  revalidatePath("/workspace/team")
  redirect("/workspace/team?success=removed")
}
