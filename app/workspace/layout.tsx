import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { WorkspaceNavigation } from "./workspace-navigation"

export const dynamic = "force-dynamic"

export default async function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")
  const [{ data: membership }, { data: profile }] = await Promise.all([
    supabase.from("workspace_memberships").select("workspace_id,role").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
  ])
  if (!membership) redirect("/workspace?error=workspace")
  const { data: workspace } = await supabase.from("workspaces").select("id,name").eq("id", membership.workspace_id).maybeSingle()
  if (!workspace) redirect("/workspace?error=workspace")
  return <WorkspaceNavigation identity={{ name: profile?.full_name || user.user_metadata?.full_name || "Merivo user", email: user.email || "", role: membership.role, workspaceName: workspace.name, workspaceId: workspace.id }}>{children}</WorkspaceNavigation>
}
