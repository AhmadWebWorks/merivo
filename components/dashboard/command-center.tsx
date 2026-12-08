"use client"

import Link from "next/link"
import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowUpRight, Package, Plus, Search, ShoppingCart, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { CreateOrderDialog } from "@/components/orders/create-order-dialog"
import { ProductFormDialog } from "@/components/products/product-form-dialog"
import { useDemoState } from "@/lib/store"

type SearchResult = {
  id: string
  type: "Product" | "Order" | "Customer"
  title: string
  detail: string
  href: string
}

export function CommandCenter() {
  const state = useDemoState()
  const router = useRouter()
  const [searchOpen, setSearchOpen] = useState(false)
  const [quickMenuOpen, setQuickMenuOpen] = useState(false)
  const [quickProductOpen, setQuickProductOpen] = useState(false)
  const [quickOrderOpen, setQuickOrderOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [activeIndex, setActiveIndex] = useState(0)

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase()
      if ((event.metaKey || event.ctrlKey) && key === "k") {
        event.preventDefault()
        setSearchOpen(true)
      }
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && key === "p") {
        event.preventDefault()
        setSearchOpen(false)
        setQuickMenuOpen(true)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
    }
  }, [])

  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  const results = useMemo(() => {
    if (!state) return []
    const q = query.trim().toLowerCase()
    if (!q) return []
    const customers = new Map(state.customers.map((customer) => [customer.id, customer]))
    const items: SearchResult[] = [
      ...state.products.map((product) => ({
        id: product.id,
        type: "Product" as const,
        title: product.name,
        detail: `${product.sku} · ${product.category}`,
        href: "/dashboard/products",
      })),
      ...state.orders.map((order) => ({
        id: order.id,
        type: "Order" as const,
        title: order.number,
        detail: `${customers.get(order.customerId)?.name ?? "Unknown customer"} · ${order.status}`,
        href: "/dashboard/orders",
      })),
      ...state.customers.map((customer) => ({
        id: customer.id,
        type: "Customer" as const,
        title: customer.name,
        detail: [customer.email, customer.company].filter(Boolean).join(" · ") || customer.city,
        href: "/dashboard/customers",
      })),
    ]
    return items
      .filter((item) => `${item.title} ${item.detail} ${item.type}`.toLowerCase().includes(q))
      .slice(0, 12)
  }, [state, query])

  function closeSearch() {
    setSearchOpen(false)
    setQuery("")
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="h-9 min-w-0 justify-start gap-2 rounded-lg border-border/80 px-2.5 text-muted-foreground shadow-none sm:w-52"
        onClick={() => setSearchOpen(true)}
        aria-label="Search Merivo"
        aria-keyshortcuts="Control+K Meta+K"
      >
        <Search className="size-4 shrink-0" />
        <span className="hidden flex-1 text-left text-xs sm:inline">Search anything...</span>
        <kbd className="hidden rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground sm:inline">Ctrl / ⌘ K</kbd>
      </Button>

      <DropdownMenu open={quickMenuOpen} onOpenChange={setQuickMenuOpen}>
        <DropdownMenuTrigger asChild>
          <Button size="sm" className="h-9 gap-1.5 rounded-lg px-3" aria-keyshortcuts="Control+Shift+P Meta+Shift+P">
            <Plus className="size-4" />
            <span className="hidden sm:inline">Create</span>
            <kbd className="hidden rounded border border-primary-foreground/30 px-1 py-0.5 font-mono text-[9px] text-primary-foreground/80 xl:inline">Ctrl / ⌘ ⇧ P</kbd>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel>Quick actions</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setQuickProductOpen(true)}>
            <Package />
            Add product
          </DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setQuickOrderOpen(true)}>
            <ShoppingCart />
            Create order
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={searchOpen} onOpenChange={(open) => { setSearchOpen(open); if (!open) setQuery("") }}>
        <DialogContent className="top-[18%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl">
          <DialogHeader className="border-b px-4 py-4 text-left">
            <DialogTitle className="flex items-center gap-2 text-base">
              <Search className="size-4 text-muted-foreground" />
              Search Merivo
            </DialogTitle>
            <DialogDescription>Find products, orders and customers in this workspace.</DialogDescription>
          </DialogHeader>
          <div className="p-3">
            <Input
              autoFocus
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" && results.length) {
                  event.preventDefault()
                  setActiveIndex((index) => (index + 1) % results.length)
                } else if (event.key === "ArrowUp" && results.length) {
                  event.preventDefault()
                  setActiveIndex((index) => (index - 1 + results.length) % results.length)
                } else if (event.key === "Enter" && results[activeIndex]) {
                  event.preventDefault()
                  const result = results[activeIndex]
                  closeSearch()
                  router.push(result.href)
                }
              }}
              placeholder="Search by name, SKU, order number or email..."
              aria-label="Search products, orders and customers"
              className="h-11 border-0 bg-muted/60 shadow-none focus-visible:ring-1"
            />
          </div>
          <div className="max-h-[min(50vh,420px)] overflow-y-auto px-2 pb-2">
            {!query.trim() ? (
              <p className="px-3 py-8 text-center text-sm text-muted-foreground">Start typing to search across your workspace.</p>
            ) : results.length ? (
              <div className="flex flex-col gap-1" role="listbox" aria-label="Search results">
                {results.map((result, index) => (
                  <Link
                    key={`${result.type}-${result.id}`}
                    href={result.href}
                    role="option"
                    aria-selected={activeIndex === index}
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={closeSearch}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 outline-none transition-colors focus-visible:bg-muted ${activeIndex === index ? "bg-muted" : "hover:bg-muted"}`}
                  >
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                      {result.type === "Product" ? <Package className="size-4" /> : result.type === "Order" ? <ShoppingCart className="size-4" /> : <Users className="size-4" />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{result.title}</span>
                      <span className="block truncate text-xs text-muted-foreground">{result.type} · {result.detail}</span>
                    </span>
                    <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" />
                  </Link>
                ))}
              </div>
            ) : (
              <p className="px-3 py-8 text-center text-sm text-muted-foreground">No matching records. Try another name, SKU or order number.</p>
            )}
          </div>
          <div className="flex items-center justify-between border-t bg-muted/30 px-4 py-2 text-[11px] text-muted-foreground">
            <span>↑ ↓ to navigate · Enter to open</span>
            <span>Esc to close</span>
          </div>
        </DialogContent>
      </Dialog>

      {state && (
        <>
          <ProductFormDialog
            open={quickProductOpen}
            onOpenChange={setQuickProductOpen}
            product={null}
            categories={state.categories}
            defaultReorderLevel={state.settings.preferences.lowStockThreshold}
          />
          <CreateOrderDialog
            open={quickOrderOpen}
            onOpenChange={setQuickOrderOpen}
            state={state}
          />
        </>
      )}
    </>
  )
}
