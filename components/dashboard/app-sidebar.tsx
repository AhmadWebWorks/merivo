"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { LogoMark } from "@/components/brand/logo"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  useSidebar,
} from "@/components/ui/sidebar"
import { useDemoState } from "@/lib/store"
import { stockLevel } from "@/lib/format"
import { dashboardNav, isActivePath } from "./nav"

export function AppSidebar() {
  const pathname = usePathname()
  const { setOpenMobile } = useSidebar()
  const state = useDemoState()

  const badges: Record<string, number | undefined> = state
    ? {
        "/dashboard/orders": state.orders.filter((o) => o.status === "pending").length || undefined,
        "/dashboard/inventory":
          state.products.filter((p) => p.status !== "archived" && stockLevel(p) !== "in-stock").length || undefined,
      }
    : {}

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="h-16 justify-center">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip="Merivo home" className="hover:bg-transparent">
              <Link href="/dashboard" onClick={() => setOpenMobile(false)}>
                <LogoMark className="size-8!" />
                <span className="flex flex-col leading-tight">
                  <span className="font-heading text-base font-bold text-sidebar-accent-foreground">Merivo</span>
                  <span className="truncate text-xs text-sidebar-foreground">
                    {state?.settings.business.name ?? "Loading workspace"}
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {dashboardNav.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel className="text-sidebar-foreground/60">{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const active = isActivePath(pathname, item.href)
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.label}
                        className="h-9 data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground data-active:[&_svg]:text-sidebar-primary"
                      >
                        <Link href={item.href} aria-current={active ? "page" : undefined} onClick={() => setOpenMobile(false)}>
                          <item.icon />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                      {badges[item.href] !== undefined && (
                        <SidebarMenuBadge className="top-2! rounded-full bg-sidebar-primary/20 text-sidebar-primary">
                          {badges[item.href]}
                        </SidebarMenuBadge>
                      )}
                    </SidebarMenuItem>
                  )
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <div className="rounded-lg border border-sidebar-border p-3 text-xs leading-relaxed text-sidebar-foreground group-data-[collapsible=icon]:hidden">
          <p className="font-semibold text-sidebar-accent-foreground">Demo workspace</p>
          <p className="mt-1">Sample data, saved in this browser only.</p>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
