import Link from "next/link"
import { Logo } from "@/components/brand/logo"

const links = [
  { href: "/workspace", label: "Overview" },
  { href: "/workspace/products", label: "Products" },
  { href: "/workspace/customers", label: "Customers" },
  { href: "/workspace/orders", label: "Orders" },
  { href: "/workspace/inventory", label: "Inventory" },
  { href: "/workspace/analytics", label: "Analytics" },
  { href: "/workspace/settings", label: "Settings" },
]

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-svh bg-muted/30">
      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Logo />
          <nav aria-label="Workspace navigation" className="flex items-center gap-1 overflow-x-auto">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      {children}
    </div>
  )
}
