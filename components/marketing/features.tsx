import {
  BarChart3,
  Boxes,
  Package,
  ShoppingCart,
  SlidersHorizontal,
  Users,
} from "lucide-react"

const features = [
  {
    icon: Package,
    title: "Product catalog",
    body: "Organise SKUs with categories, pricing, costs and status. Search and filter your catalogue quickly.",
  },
  {
    icon: Boxes,
    title: "Inventory control",
    body: "Current stock levels, reorder points and a movement log. Low-stock items surface before they become a problem.",
  },
  {
    icon: ShoppingCart,
    title: "Order management",
    body: "Create and track orders from pending to delivered, with stock updates reflected across the workspace.",
  },
  {
    icon: Users,
    title: "Customer profiles",
    body: "Retail, wholesale and VIP customer profiles with lifetime value, order history and notes in one place.",
  },
  {
    icon: BarChart3,
    title: "Analytics that explain",
    body: "Revenue trends, category mix and product performance — calculated from the orders recorded in your workspace.",
  },
  {
    icon: SlidersHorizontal,
    title: "Shaped to your business",
    body: "Set your currency, alert thresholds and business profile. Merivo adapts to how you organise your work.",
  },
]

export function Features() {
  return (
    <section id="features" aria-labelledby="features-title" className="scroll-mt-20 py-20 md:py-28">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <p className="text-sm font-semibold text-primary">Features</p>
          <h2 id="features-title" className="mt-3 text-3xl font-bold text-balance md:text-4xl">
            Everything your operations depend on, connected.
          </h2>
          <p className="mt-4 leading-relaxed text-pretty text-muted-foreground">
            Each module shares the same workspace data. A new order updates stock,
            the customer&apos;s history and revenue figures together.
          </p>
        </div>
        <ul className="grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
          {features.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex flex-col gap-3 bg-card p-6 md:p-7">
              <span className="flex size-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <h3 className="text-base font-semibold">{title}</h3>
              <p className="text-sm leading-relaxed text-muted-foreground">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
