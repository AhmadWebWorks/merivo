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

  redirect(data.checkout_url)
}
