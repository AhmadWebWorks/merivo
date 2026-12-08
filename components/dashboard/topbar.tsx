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
import { allNavItems, isActivePath } from "./nav"
import { ResetDemoDialog } from "./reset-demo-dialog"

export function Topbar() {
  const pathname = usePathname()
  const state = useDemoState()
  const { resolvedTheme, setTheme } = useTheme()
  const [resetOpen, setResetOpen] = useState(false)
  const current = [...allNavItems].reverse().find((i) => isActivePath(pathname, i.href))
  const account = state?.settings.account

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background/90 px-4 backdrop-blur-md md:px-6">
      <SidebarTrigger className="-ml-1" />
      <span aria-hidden="true" className="h-5 w-px bg-border" />
      <p className="font-heading text-sm font-semibold">{current?.label ?? "Dashboard"}</p>
      <Badge variant="secondary" className="ml-1 hidden sm:inline-flex">
        Sample data
      </Badge>

      <div className="ml-auto flex items-center gap-1.5">
        <Button
          variant="ghost"
          size="icon"
          aria-label={resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
          <Sun className="hidden dark:block" />
          <Moon className="dark:hidden" />
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-9 gap-2 px-1.5" aria-label="Account menu">
              <Avatar className="size-7">
                <AvatarFallback className="bg-primary text-xs font-semibold text-primary-foreground">
                  {account ? initials(account.name) : ""}
                </AvatarFallback>
              </Avatar>
              <span className="hidden text-sm font-medium md:inline">{account?.name}</span>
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
