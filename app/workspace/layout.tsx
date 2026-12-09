import { WorkspaceNavigation } from "./workspace-navigation"

export const dynamic = "force-dynamic"

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <WorkspaceNavigation>{children}</WorkspaceNavigation>
}
