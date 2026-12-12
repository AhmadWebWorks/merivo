"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { BarChart3, Boxes, CreditCard, ExternalLink, FileBarChart, LayoutDashboard, LogOut, Package, Settings, ShoppingCart, Users } from "lucide-react"
import { LogoMark } from "@/components/brand/logo"
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent,
  SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton,
  SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger, useSidebar,
} from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { signOut } from "./sign-out"
import { WorkspaceSearch } from "@/components/workspace/workspace-search"
import { WorkspaceThemeToggle } from "@/components/workspace/workspace-theme-toggle"
import { WorkspaceIdentityMenu } from "@/components/workspace/workspace-identity-menu"
import { WorkspaceCreateMenu } from "@/components/workspace/workspace-create-menu"

const groups = [
  { label: "Business", items: [{ href: "/workspace", label: "Overview", icon: LayoutDashboard }] },
  { label: "Operations", items: [
    { href: "/workspace/orders", label: "Orders", icon: ShoppingCart },
    { href: "/workspace/products", label: "Products", icon: Package },
    { href: "/workspace/inventory", label: "Inventory", icon: Boxes },
    { href: "/workspace/customers", label: "Customers", icon: Users },
  ] },
  { label: "Insights", items: [{ href: "/workspace/analytics", label: "Analytics", icon: BarChart3 }, { href: "/workspace/analytics/advanced", label: "Advanced Analytics", icon: FileBarChart }, { href: "/workspace/reports", label: "Sales reports", icon: FileBarChart }] },
  { label: "Workspace", items: [{ href: "/workspace/team", label: "Team members", icon: Users }, { href: "/workspace/settings", label: "Settings", icon: Settings }] },
]

function WorkspaceSidebar() {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  return (
    <Sidebar collapsible="icon" className="border-r border-sidebar-border/80">
      <SidebarHeader className="h-[4.25rem] justify-center border-b border-sidebar-border/70 px-3">
        <SidebarMenu><SidebarMenuItem>
          <SidebarMenuButton asChild size="lg" tooltip="Merivo workspace" className="h-11 rounded-lg px-2">
            <Link href="/workspace" onClick={() => setOpenMobile(false)}>
              <LogoMark className="size-8!" />
              <span className="font-heading text-base font-bold tracking-tight text-sidebar-accent-foreground">Merivo</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem></SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="gap-1 px-2 py-3">
        {groups.map(group => <SidebarGroup key={group.label} className="py-2">
          <SidebarGroupLabel className="px-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/55">{group.label}</SidebarGroupLabel>
          <SidebarGroupContent><SidebarMenu>
            {group.items.map(item => {
              const active = item.href === "/workspace" || item.href === "/workspace/analytics" ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/")
              const Icon = item.icon
              return <SidebarMenuItem key={item.href}>
                <SidebarMenuButton asChild isActive={active} tooltip={item.label} className="h-10 rounded-lg px-2.5">
                  <Link href={item.href} onClick={() => setOpenMobile(false)} aria-current={active ? "page" : undefined}>
                    <Icon /><span>{item.label}</span>
                  </Link>
                </SidebarMenuButton>
              </SidebarMenuItem>
            })}
          </SidebarMenu></SidebarGroupContent>
        </SidebarGroup>)}
      </SidebarContent>
      <SidebarFooter className="border-t border-sidebar-border/70 p-2">
        <SidebarMenu>
          <SidebarMenuItem><SidebarMenuButton asChild isActive={pathname.startsWith("/workspace/billing")} tooltip="Plan and billing"><Link href="/workspace/billing" onClick={() => setOpenMobile(false)} aria-current={pathname.startsWith("/workspace/billing") ? "page" : undefined}><CreditCard/><span>Plan & billing</span></Link></SidebarMenuButton></SidebarMenuItem>
          <SidebarMenuItem><SidebarMenuButton asChild tooltip="Back to website"><Link href="/" onClick={() => setOpenMobile(false)}><ExternalLink/><span>Back to website</span></Link></SidebarMenuButton></SidebarMenuItem>
          <SidebarMenuItem><form action={signOut}><SidebarMenuButton type="submit" tooltip="Sign out"><LogOut/><span>Sign out</span></SidebarMenuButton></form></SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}

export function WorkspaceNavigation({ children, identity }: { children: React.ReactNode; identity: { name: string; email: string; role: string; workspaceName: string; workspaceId: string } }) {
  const pathname = usePathname()
  const active = groups.flatMap(group => group.items).sort((a,b) => b.href.length-a.href.length).find(item => item.href === "/workspace" ? pathname === item.href : pathname === item.href || pathname.startsWith(item.href + "/")) ?? (pathname.startsWith("/workspace/billing") ? { label: "Plan & billing" } : undefined)
  return (
    <SidebarProvider>
      <WorkspaceSidebar />
      <SidebarInset className="min-w-0 bg-muted/30">
        <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border/70 bg-background/90 px-4 backdrop-blur-xl md:px-7">
          <SidebarTrigger className="-ml-1 rounded-lg" />
          <span aria-hidden="true" className="h-5 w-px bg-border/80" />
          <div className="min-w-0"><p className="truncate text-[13px] font-semibold">{active?.label ?? "Workspace"}</p><p className="hidden text-[10px] text-muted-foreground sm:block">Your business workspace</p></div>
          <div className="ml-auto flex items-center gap-2"><WorkspaceSearch /><WorkspaceCreateMenu /><WorkspaceThemeToggle /><WorkspaceIdentityMenu {...identity} /></div>
        </header>
        <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col px-4 py-5 sm:px-5 md:px-7 md:py-7 xl:px-8">
          <div className="flex-1">{children}</div>
          <footer className="mt-12 flex flex-col gap-2 border-t border-border/70 pt-5 text-[11px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} Merivo</span>
            <span>Designed &amp; developed by <a href="https://ahmadwebworks.dev" target="_blank" rel="noopener noreferrer" className="font-medium text-foreground transition-colors hover:text-primary">Ahmad WebWorks</a></span>
          </footer>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
