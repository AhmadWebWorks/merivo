import type { LucideIcon } from "lucide-react"
import { Search } from "lucide-react"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { CustomerSegment, OrderStatus, StockLevel } from "@/lib/types"

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold md:text-3xl">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-pretty text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon
  title: string
  description: string
  action?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 px-6 py-14 text-center", className)}>
      <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div>
        <p className="font-heading font-semibold">{title}</p>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  )
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  label,
  className,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  label: string
  className?: string
}) {
  return (
    <div className={cn("relative w-full sm:max-w-xs", className)}>
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
      <Input
        type="search"
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 bg-card pl-9"
      />
    </div>
  )
}

const orderStatusStyles: Record<OrderStatus, string> = {
  pending: "bg-warning/12 text-warning",
  processing: "bg-primary/10 text-primary",
  shipped: "bg-chart-2/20 text-secondary-foreground",
  delivered: "bg-success/12 text-success",
  cancelled: "bg-muted text-muted-foreground line-through decoration-muted-foreground/50",
}

export const orderStatuses: OrderStatus[] = ["pending", "processing", "shipped", "delivered", "cancelled"]

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={cn("inline-flex h-6 items-center rounded-full px-2.5 text-xs font-medium capitalize", orderStatusStyles[status])}>
      {status}
    </span>
  )
}

const stockStyles: Record<StockLevel, { label: string; dot: string; text: string }> = {
  "in-stock": { label: "In stock", dot: "bg-success", text: "text-success" },
  low: { label: "Low stock", dot: "bg-warning", text: "text-warning" },
  out: { label: "Out of stock", dot: "bg-destructive", text: "text-destructive" },
}

export function StockBadge({ level }: { level: StockLevel }) {
  const s = stockStyles[level]
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap", s.text)}>
      <span className={cn("size-1.5 rounded-full", s.dot)} aria-hidden="true" />
      {s.label}
    </span>
  )
}

const segmentStyles: Record<CustomerSegment, string> = {
  retail: "bg-muted text-muted-foreground",
  wholesale: "bg-secondary text-secondary-foreground",
  vip: "bg-primary text-primary-foreground",
}

export function SegmentBadge({ segment }: { segment: CustomerSegment }) {
  return (
    <span className={cn("inline-flex h-5 items-center rounded-full px-2 text-[11px] font-semibold uppercase tracking-wide", segmentStyles[segment])}>
      {segment === "vip" ? "VIP" : segment}
    </span>
  )
}

export function PageSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-4 w-72" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4">
        {Array.from({ length: rows }).map((_, i) => (
          <Skeleton key={i} className="h-10" />
        ))}
      </div>
    </div>
  )
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
  contentClassName,
}: {
  title?: string
  description?: string
  action?: React.ReactNode
  children: React.ReactNode
  className?: string
  contentClassName?: string
}) {
  return (
    <section className={cn("flex flex-col rounded-xl border border-border bg-card shadow-xs", className)}>
      {(title || action) && (
        <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
          <div>
            {title && <h2 className="text-base font-semibold">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
          </div>
          {action}
        </div>
      )}
      <div className={cn("flex-1", contentClassName)}>{children}</div>
    </section>
  )
}

export function KpiCard({
  label,
  value,
  delta,
  deltaLabel,
  icon: Icon,
  tone = "neutral",
}: {
  label: string
  value: string
  delta?: string
  deltaLabel?: string
  icon: LucideIcon
  tone?: "positive" | "negative" | "neutral" | "warning"
}) {
  const toneClass = {
    positive: "text-success",
    negative: "text-destructive",
    neutral: "text-muted-foreground",
    warning: "text-warning",
  }[tone]
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-5 shadow-xs">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <span className="flex size-8 items-center justify-center rounded-lg bg-secondary text-primary">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="font-heading text-2xl font-bold tabular-nums md:text-[1.75rem]">{value}</p>
      {(delta || deltaLabel) && (
        <p className="text-xs text-muted-foreground">
          {delta && <span className={cn("font-semibold", toneClass)}>{delta}</span>} {deltaLabel}
        </p>
      )}
    </div>
  )
}
