"use server"

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export async function startPremiumCheckout() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")

  const { data, error } = await supabase.functions.invoke("merivo-create-paddle-checkout", {
    body: {},
  })

  if (error || typeof data?.checkout_url !== "string" || !data.checkout_url.startsWith("https://")) {
    redirect("/workspace/billing?error=checkout")
  }

  // Paddle's default payment link may point to the marketing homepage.
  // Keep the transaction ID and open it explicitly on our dedicated checkout route.
  let transactionId: string | null = null
  try {
    transactionId = new URL(data.checkout_url).searchParams.get("_ptxn")
  } catch {
    transactionId = null
  }

  if (!transactionId || !/^txn_[A-Za-z0-9]+$/.test(transactionId)) {
    redirect("/workspace/billing?error=checkout")
  }

  redirect(`/checkout?transaction_id=${encodeURIComponent(transactionId)}`)
}
