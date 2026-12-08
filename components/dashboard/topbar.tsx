"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"
import { useTheme } from "next-themes"
import { ExternalLink, LogOut, Moon, RotateCcw, Settings, Sun } from "lucide-react"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { initials } from "@/lib/format"
import { useDemoState } from "@/lib/store"
import { dashboardNav, isActivePath } from "./nav"
import { ResetDemoDialog } from "./reset-demo-dialog"
import { CommandCenter } from "./command-center"

export function Topbar() {
  const pathname = usePathname()
  const state = useDemoState()
  const { resolvedTheme, setTheme } = useTheme()
  const [resetOpen, setResetOpen] = useState(false)
  const currentGroup = dashboardNav.find((group) => group.items.some((item) => isActivePath(pathname, item.href)))
  const current = currentGroup?.items.find((item) => isActivePath(pathname, item.href))
  const account = state?.settings.account

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border/70 bg-background/90 px-4 backdrop-blur-xl md:px-7">
      <SidebarTrigger className="-ml-1 rounded-lg" />
      <span aria-hidden="true" className="h-5 w-px bg-border/80" />
      <div className="flex min-w-0 flex-col justify-center gap-0.5">
        <span className="hidden text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground sm:block">{currentGroup?.label ?? "Workspace"}</span>
        <p className="truncate font-heading text-[13px] font-semibold tracking-[-0.01em]">{current?.label ?? "Dashboard"}</p>
      </div>
      <Badge variant="secondary" className="ml-1 hidden rounded-md border border-border/70 bg-muted/70 px-2 text-[10px] font-medium tracking-wide text-muted-foreground sm:inline-flex">
        SAMPLE DATA
      </Badge>

      <div className="ml-auto flex items-center gap-1">
        <CommandCenter />
        <Button
          variant="ghost"
          size="icon"
          className="rounded-lg text-muted-foreground hover:text-foreground"
          aria-label={resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
          <Sun className="hidden dark:block" />
          <Moon className="dark:hidden" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-9 gap-2 rounded-lg px-1.5 hover:bg-muted/80" aria-label="Account menu">
              <Avatar className="size-7">
                <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                  {account ? initials(account.name) : ""}
                </AvatarFallback>
              </Avatar>
              <span className="hidden text-[13px] font-medium md:inline">{account?.name}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel className="flex flex-col">
              <span className="text-sm font-medium text-foreground">{account?.name}</span>
              <span className="truncate text-xs font-normal text-muted-foreground">{account?.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem asChild>
                <Link href="/dashboard/settings">
                  <Settings />
                  Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => setResetOpen(true)}>
                <RotateCcw />
                Reset demo data
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/">
                  <ExternalLink />
                  Back to website
                </Link>
              </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/sign-in">
                <LogOut />
                Sign out
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <ResetDemoDialog open={resetOpen} onOpenChange={setResetOpen} />
    </header>
  )
}
