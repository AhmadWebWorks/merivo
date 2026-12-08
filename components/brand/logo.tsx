import Link from "next/link"
import { cn } from "@/lib/utils"

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cn("size-8 shrink-0", className)}
    >
      <rect width="32" height="32" rx="8" className="fill-primary" />
      <rect x="8" y="16" width="4" height="8" rx="1.5" className="fill-primary-foreground/60" />
      <rect x="14" y="11" width="4" height="13" rx="1.5" className="fill-primary-foreground/80" />
      <rect x="20" y="7" width="4" height="17" rx="1.5" className="fill-primary-foreground" />
    </svg>
  )
}

export function Logo({
  href = "/",
  className,
  textClassName,
}: {
  href?: string
  className?: string
  textClassName?: string
}) {
  return (
    <Link
      href={href}
      className={cn("flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-3 focus-visible:ring-ring/50", className)}
    >
      <LogoMark />
      <span className={cn("font-heading text-lg font-bold tracking-tight", textClassName)}>Merivo</span>
    </Link>
  )
}
