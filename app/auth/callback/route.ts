import { NextResponse, type NextRequest } from "next/server"
import type { EmailOtpType } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/server"

function safeNextPath(value: string | null) {
  return value?.startsWith("/") && !value.startsWith("//") ? value : "/workspace"
}

const otpTypes = new Set<EmailOtpType>([
  "invite",
  "signup",
  "magiclink",
  "recovery",
  "email_change",
  "email",
])

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const tokenHash = searchParams.get("token_hash")
  const otpType = searchParams.get("type") as EmailOtpType | null
  const defaultNext = otpType === "invite" ? "/accept-invitation" : "/workspace"
  const next = safeNextPath(searchParams.get("next") ?? defaultNext)

  const supabase = await createClient()
  let verified = false

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    verified = !error
  } else if (tokenHash && otpType && otpTypes.has(otpType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: otpType,
    })
    verified = !error
  }

  if (verified) {
    return NextResponse.redirect(new URL(next, origin))
  }

  return NextResponse.redirect(new URL("/sign-in?error=confirmation", origin))
}
