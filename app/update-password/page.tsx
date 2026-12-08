import { AuthShell } from "@/components/auth/auth-shell"
import { UpdatePasswordForm } from "./update-password-form"

export const metadata = { title: "Choose a new password · Merivo" }

export default function UpdatePasswordPage() {
  return <AuthShell><UpdatePasswordForm /></AuthShell>
}
