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
    <div className="flex flex-col gap-4 border-b border-border/70 pb-5 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <div className="mb-2 flex items-center gap-2">
          <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
          <span className="text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Workspace</span>
        </div>
        <h1 className="text-[1.7rem] font-bold leading-[1.12] tracking-[-0.04em] md:text-[2rem]">{title}</h1>
        {description && <p className="mt-2 max-w-2xl text-[13px] leading-6 text-pretty text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex w-full shrink-0 flex-wrap items-center gap-2 sm:w-auto sm:justify-end">{actions}</div>}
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
    <div className={cn("flex flex-col items-center justify-center gap-3 px-6 py-16 text-center", className)}>
      <span className="flex size-11 items-center justify-center rounded-xl border border-border bg-muted/70 text-muted-foreground">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div>
        <p className="font-heading text-sm font-semibold">{title}</p>
        <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{description}</p>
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
        className="h-10 rounded-lg border-border/90 bg-background pl-9 shadow-none placeholder:text-muted-foreground/75 focus-visible:bg-card"
      />
    </div>
  )
}

const orderStatusStyles: Record<OrderStatus, string> = {
  pending: "bg-warning/10 text-warning ring-1 ring-inset ring-warning/15",
  processing: "bg-primary/10 text-primary ring-1 ring-inset ring-primary/15",
  shipped: "bg-chart-2/15 text-secondary-foreground ring-1 ring-inset ring-chart-2/20",
  delivered: "bg-success/10 text-success ring-1 ring-inset ring-success/15",
  cancelled: "bg-muted text-muted-foreground ring-1 ring-inset ring-border",
}

export const orderStatuses: OrderStatus[] = ["pending", "processing", "shipped", "delivered", "cancelled"]

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={cn("inline-flex h-6 items-center rounded-md px-2 text-xs font-medium capitalize", orderStatusStyles[status])}>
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
  retail: "bg-muted text-muted-foreground ring-1 ring-inset ring-border",
  wholesale: "bg-secondary text-secondary-foreground ring-1 ring-inset ring-border/70",
  vip: "bg-primary/10 text-primary ring-1 ring-inset ring-primary/15",
}

export function SegmentBadge({ segment }: { segment: CustomerSegment }) {
  return (
    <span className={cn("inline-flex h-5 items-center rounded-md px-2 text-[11px] font-semibold uppercase tracking-wide", segmentStyles[segment])}>
      {segment === "vip" ? "VIP" : segment}
    </span>
  )
}

export function PageSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Loading">
      <div className="flex flex-col gap-2 border-b border-border/70 pb-5">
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
    <section className={cn("flex min-w-0 flex-col overflow-hidden rounded-xl border border-border/80 bg-card shadow-[0_1px_2px_rgba(15,23,42,0.025)]", className)}>
      {(title || action) && (
        <div className="flex flex-col gap-3 border-b border-border/70 px-4 py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4 sm:px-5">
          <div className="min-w-0">
            {title && <h2 className="text-sm font-semibold tracking-[-0.01em]">{title}</h2>}
            {description && <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>}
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
    <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.025)] transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-primary/20 hover:shadow-[0_8px_24px_rgba(15,23,42,0.045)] sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-[13px] font-medium leading-5 text-muted-foreground">{label}</p>
        <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4" aria-hidden="true" />
        </span>
      </div>
      <p className="font-heading text-[1.7rem] font-bold leading-none tracking-[-0.04em] tabular-nums md:text-[1.85rem]">{value}</p>
      {(delta || deltaLabel) && (
        <p className="text-xs leading-5 text-muted-foreground">
          {delta && <span className={cn("mr-1 font-semibold", toneClass)}>{delta}</span>}{deltaLabel}
        </p>
      )}
    </div>
  )
}
