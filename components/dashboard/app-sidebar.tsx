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
    <Sidebar collapsible="icon" className="border-r border-sidebar-border/80">
      <SidebarHeader className="h-[4.25rem] justify-center border-b border-sidebar-border/70 px-3">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton asChild size="lg" tooltip="Merivo home" className="h-11 rounded-lg px-2 hover:bg-sidebar-accent/60">
              <Link href="/dashboard" onClick={() => setOpenMobile(false)}>
                <LogoMark className="size-8!" />
                <span className="flex flex-col leading-tight">
                  <span className="font-heading text-base font-bold tracking-tight text-sidebar-accent-foreground">Merivo</span>
                  <span className="truncate text-[11px] text-sidebar-foreground/75">
                    {state?.settings.business.name ?? "Loading workspace"}
                  </span>
                </span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="gap-1 px-2 py-3">
        {dashboardNav.map((group) => (
          <SidebarGroup key={group.label} className="py-2">
            <SidebarGroupLabel className="px-2 text-[10px] font-semibold uppercase tracking-[0.12em] text-sidebar-foreground/55">
              {group.label}
            </SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu className="gap-1">
                {group.items.map((item) => {
                  const active = isActivePath(pathname, item.href)
                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        asChild
                        isActive={active}
                        tooltip={item.label}
                        className="h-9 rounded-lg px-2.5 text-[13px] font-medium transition-colors data-active:bg-sidebar-accent data-active:text-sidebar-accent-foreground data-active:[&_svg]:text-sidebar-primary hover:bg-sidebar-accent/60"
                      >
                        <Link href={item.href} aria-current={active ? "page" : undefined} onClick={() => setOpenMobile(false)}>
                          <item.icon className="size-[17px]" />
                          <span>{item.label}</span>
                        </Link>
                      </SidebarMenuButton>
                      {badges[item.href] !== undefined && (
                        <SidebarMenuBadge className="top-2! rounded-md bg-sidebar-primary/15 px-1.5 text-[10px] font-semibold text-sidebar-primary">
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
      <SidebarFooter className="p-3">
        <div className="rounded-lg border border-sidebar-border/80 bg-sidebar-accent/30 p-3 text-xs leading-relaxed text-sidebar-foreground group-data-[collapsible=icon]:hidden">
          <p className="font-semibold text-sidebar-accent-foreground">Demo workspace</p>
          <p className="mt-1 text-[11px] text-sidebar-foreground/75">Sample data, saved in this browser only.</p>
        </div>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
