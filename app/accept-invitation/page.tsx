import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { AcceptInvitationForm } from "./accept-invitation-form"

export const metadata: Metadata = { title: "Accept invitation · Merivo", robots: { index: false } }

export default async function AcceptInvitationPage() {
  const supabase = await createClient()
  const { data: claimsResult } = await supabase.auth.getClaims()
  const claims = claimsResult?.claims
  if (!claims?.sub) redirect("/sign-in?next=/accept-invitation")
  return <AcceptInvitationForm />
}
