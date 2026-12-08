import { Logo } from "@/components/brand/logo"

const highlights = [
  "Products, inventory, orders and customers in one place",
  "Revenue and performance analytics built from your orders",
  "Low-stock alerts before shelves run empty",
]

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-svh lg:grid-cols-2">
      <div className="flex flex-col px-4 py-6 sm:px-8">
        <Logo />
        <main className="flex flex-1 items-center justify-center py-12">{children}</main>
      </div>
      <aside className="hidden flex-col justify-between bg-navy p-12 text-navy-foreground lg:flex">
        <p className="text-sm font-semibold text-sidebar-primary">Merivo</p>
        <div>
          <p className="font-heading text-4xl font-bold leading-tight text-balance">
            Run your business. See the bigger picture.
          </p>
          <ul className="mt-10 flex flex-col gap-4">
            {highlights.map((h) => (
              <li key={h} className="flex items-start gap-3 text-navy-muted">
                <span className="mt-2 size-1.5 shrink-0 rounded-full bg-sidebar-primary" aria-hidden="true" />
                {h}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-xs text-navy-muted">Demo environment · sample data only</p>
      </aside>
    </div>
  )
}
