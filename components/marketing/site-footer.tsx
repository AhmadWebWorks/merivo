import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Logo } from "@/components/brand/logo"
import { Button } from "@/components/ui/button"
import { marketingNav } from "./nav"

export function CallToAction() {
  return (
    <section aria-labelledby="cta-title" className="px-4 pb-20 sm:px-6 md:pb-28">
      <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-2xl bg-primary px-6 py-10 text-primary-foreground md:flex-row md:items-center md:px-12 md:py-14">
        <div className="max-w-xl">
          <h2 id="cta-title" className="text-2xl font-bold text-balance md:text-3xl">
            See your business the way Merivo does.
          </h2>
          <p className="mt-3 leading-relaxed text-primary-foreground/80">
            Open the demo workspace and try every module with sample data.
          </p>
        </div>
        <Button asChild size="lg" variant="secondary" className="h-11 px-5">
          <Link href="/dashboard">
            Open the demo
            <ArrowRight data-icon="inline-end" />
          </Link>
        </Button>
      </div>
    </section>
  )
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col gap-8 px-4 py-10 sm:px-6 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-2">
          <Logo />
          <p className="text-sm text-muted-foreground">Run your business. See the bigger picture.</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          {marketingNav.map((item) => (
            <Link key={item.href} href={item.href} className="text-sm text-muted-foreground hover:text-foreground">
              {item.label}
            </Link>
          ))}
          <Link href="/sign-in" className="text-sm text-muted-foreground hover:text-foreground">
            Sign in
          </Link>
        </nav>
      </div>
      <div className="border-t border-border">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 sm:px-6 md:flex-row md:items-center md:justify-between">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} Merivo. Product in early development — all figures shown are sample data.
          </p>
          <p className="text-xs text-muted-foreground">
            Designed &amp; developed by{" "}
            <a
              href="https://ahmadwebworks.dev"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-foreground transition-colors hover:text-primary"
            >
              Ahmad WebWorks
            </a>
          </p>
        </div>
      </div>
    </footer>
  )
}
