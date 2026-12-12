"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Command, Package, Search, ShoppingCart, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"

type Result = { id: string; type: "Product" | "Order" | "Customer"; title: string; detail: string; href: string }

const icons = { Product: Package, Order: ShoppingCart, Customer: Users }

export function WorkspaceSearch() {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<Result[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState("")

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  useEffect(() => {
    const term = query.trim()
    if (!open || term.length < 2) {
      setResults([])
      setLoading(false)
      setError("")
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(async () => {
      setLoading(true)
      setError("")
      try {
        const response = await fetch(`/api/workspace/search?q=${encodeURIComponent(term)}`, { signal: controller.signal })
        if (!response.ok) throw new Error("Search is temporarily unavailable.")
        const payload = await response.json()
        setResults(payload.results ?? [])
      } catch (cause) {
        if (!controller.signal.aborted) setError(cause instanceof Error ? cause.message : "Search failed.")
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }, 180)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [open, query])

  return <>
    <Button variant="outline" size="sm" className="h-9 gap-2 rounded-lg px-2.5 text-muted-foreground sm:px-3" onClick={() => setOpen(true)}>
      <Search className="size-4" /><span className="hidden sm:inline">Search</span>
      <kbd className="pointer-events-none hidden rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium sm:inline-flex"><Command className="mr-1 size-3" />K</kbd>
    </Button>
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="top-[18%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl">
        <DialogHeader className="sr-only"><DialogTitle>Search your workspace</DialogTitle><DialogDescription>Search products, orders, and customers.</DialogDescription></DialogHeader>
        <div className="flex items-center gap-3 border-b px-4">
          <Search className="size-5 shrink-0 text-muted-foreground" />
          <Input autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder="Search products, orders, customers..." className="h-14 border-0 px-0 shadow-none focus-visible:ring-0" />
          <kbd className="rounded border px-1.5 py-1 text-[10px] text-muted-foreground">ESC</kbd>
        </div>
        <div className="max-h-[min(55vh,440px)] overflow-y-auto p-2">
          {query.trim().length < 2 ? <p className="px-3 py-8 text-center text-sm text-muted-foreground">Type at least 2 characters to search your business.</p>
            : loading ? <p className="px-3 py-8 text-center text-sm text-muted-foreground">Searching your workspace…</p>
            : error ? <p role="alert" className="px-3 py-8 text-center text-sm text-destructive">{error}</p>
            : results.length ? <div className="space-y-1">{results.map(result => {
              const Icon = icons[result.type]
              return <Link key={result.type + result.id} href={result.href} onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-3 transition-colors hover:bg-muted">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4" /></span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{result.title}</span><span className="block truncate text-xs text-muted-foreground">{result.detail}</span></span>
                <span className="text-[10px] text-muted-foreground">{result.type}</span>
              </Link>
            })}</div>
            : <p className="px-3 py-8 text-center text-sm text-muted-foreground">No matching products, orders, or customers.</p>}
        </div>
        <div className="border-t bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">Results are restricted to your active workspace.</div>
      </DialogContent>
    </Dialog>
  </>
}
