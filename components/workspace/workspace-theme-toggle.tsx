"use client"

import { useEffect, useState } from "react"
import { useTheme } from "next-themes"
import { Moon, Sun } from "lucide-react"
import { Button } from "@/components/ui/button"

export function WorkspaceThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])
  if (!mounted) return <Button variant="ghost" size="icon" className="size-9" aria-label="Change theme" disabled><Sun className="size-4" /></Button>
  const dark = resolvedTheme === "dark"
  return <Button variant="ghost" size="icon" className="size-9 rounded-lg text-muted-foreground hover:text-foreground" aria-label={dark ? "Switch to light mode" : "Switch to dark mode"} title={dark ? "Light mode" : "Dark mode"} onClick={() => setTheme(dark ? "light" : "dark")}>
    {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
  </Button>
}
