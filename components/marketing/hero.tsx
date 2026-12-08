import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ProductPreview } from "./product-preview"

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden">
      <div className="mx-auto flex max-w-6xl flex-col items-center px-4 pt-16 text-center sm:px-6 md:pt-24">
        <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          Business operations platform
        </p>
        <h1
          id="hero-title"
          className="max-w-3xl text-4xl font-extrabold leading-[1.05] text-balance sm:text-5xl md:text-6xl"
        >
          Run your business.{" "}
          <span className="text-primary">See the bigger picture.</span>
        </h1>
        <p className="mt-6 max-w-xl text-base leading-relaxed text-pretty text-muted-foreground sm:text-lg">
          Merivo brings products, inventory, orders and customers into one calm
          workspace — so the numbers that matter are always one glance away.
        </p>
        <div className="mt-8 flex w-full flex-col items-center justify-center gap-3 sm:w-auto sm:flex-row">
          <Button asChild size="lg" className="h-11 w-full px-5 text-sm sm:w-auto">
            <Link href="/get-started">
              Get started
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
          <Button asChild variant="outline" size="lg" className="h-11 w-full px-5 text-sm sm:w-auto">
            <Link href="/dashboard">Explore the live demo</Link>
          </Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">
          The demo workspace runs in your browser with sample data. No account needed.
        </p>
      </div>

      <div className="relative mt-16 md:mt-20">
        <div className="absolute inset-x-0 bottom-0 top-1/3 bg-navy" aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl px-4 pb-16 sm:px-6 md:pb-24">
          <ProductPreview />
        </div>
      </div>
    </section>
  )
}
