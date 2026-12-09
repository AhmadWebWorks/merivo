import { AuthShell } from "@/components/auth/auth-shell"
import { ForgotPasswordForm } from "./forgot-password-form"

export const metadata = { title: "Reset password · Merivo" }

export default function ForgotPasswordPage() {
  return <AuthShell><ForgotPasswordForm /></AuthShell>
}
