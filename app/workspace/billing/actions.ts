"use server"

import { createClient } from "@/lib/supabase/server"

export async function startPremiumCheckout(): Promise<{ transactionId: string } | { error: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "Please sign in again." }

  const { data: membership, error: membershipError } = await supabase
    .from("workspace_memberships")
    .select("workspace_id, role")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle()

  if (membershipError || !membership || membership.role !== "owner") {
    return { error: "Only the workspace owner can start a subscription." }
  }

  const { data, error } = await supabase.functions.invoke("merivo-create-paddle-checkout", {
    body: {},
  })

  if (error || typeof data?.checkout_url !== "string" || !data.checkout_url.startsWith("https://")) {
    return { error: "Checkout could not be started. Please try again." }
  }

  let transactionId: string | null = null
  try {
    transactionId = new URL(data.checkout_url).searchParams.get("_ptxn")
  } catch {
    transactionId = null
  }

  if (!transactionId || !/^txn_[A-Za-z0-9]+$/.test(transactionId)) {
    return { error: "Paddle did not return a valid transaction. Please contact support." }
  }

  return { transactionId }
}
