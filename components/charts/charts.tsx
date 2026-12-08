"use client"

import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import type { MonthPoint } from "@/lib/analytics"
import { formatCurrency, formatNumber } from "@/lib/format"
import type { CurrencyCode } from "@/lib/types"
import { cn } from "@/lib/utils"

function tooltipFormatter(config: ChartConfig, format: (n: number) => string) {
  return function Formatter(value: unknown, name: unknown, item: { color?: string }) {
    const key = String(name)
    return (
      <div className="flex w-full items-center gap-2">
        <span className="size-2.5 shrink-0 rounded-[2px]" style={{ background: item.color }} />
        <span className="text-muted-foreground">{config[key]?.label ?? key}</span>
        <span className="ml-auto pl-3 font-mono font-medium text-foreground tabular-nums">{format(Number(value))}</span>
      </div>
    )
  }
}

export function RevenueAreaChart({
  data,
  currency,
  showProfit = false,
  className,
}: {
  data: MonthPoint[]
  currency: CurrencyCode
  showProfit?: boolean
  className?: string
}) {
  const config = {
    revenue: { label: "Revenue", color: "var(--chart-1)" },
    profit: { label: "Gross profit", color: "var(--chart-3)" },
  } satisfies ChartConfig

  return (
    <ChartContainer config={config} className={cn("aspect-auto h-64 w-full md:h-72", className)}>
      <AreaChart data={data} margin={{ left: 4, right: 8, top: 8 }}>
        <defs>
          <linearGradient id="fill-revenue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--color-revenue)" stopOpacity={0.22} />
            <stop offset="100%" stopColor="var(--color-revenue)" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={56}
          tickFormatter={(v: number) => formatCurrency(v, currency, { compact: true })}
        />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent indicator="dot" formatter={tooltipFormatter(config, (n) => formatCurrency(n, currency))} />}
        />
        <Area
          dataKey="revenue"
          type="monotone"
          stroke="var(--color-revenue)"
          strokeWidth={2}
          fill="url(#fill-revenue)"
        />
        {showProfit && (
          <Area dataKey="profit" type="monotone" stroke="var(--color-profit)" strokeWidth={2} strokeDasharray="4 4" fill="none" />
        )}
      </AreaChart>
    </ChartContainer>
  )
}

export function OrdersBarChart({ data, className }: { data: MonthPoint[]; className?: string }) {
  const config = { orders: { label: "Orders", color: "var(--chart-2)" } } satisfies ChartConfig
  return (
    <ChartContainer config={config} className={cn("aspect-auto h-56 w-full", className)}>
      <BarChart data={data} margin={{ left: -16, right: 8, top: 8 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent formatter={tooltipFormatter(config, formatNumber)} />} />
        <Bar dataKey="orders" fill="var(--color-orders)" radius={[4, 4, 0, 0]} maxBarSize={32} />
      </BarChart>
    </ChartContainer>
  )
}

export function CategoryBarChart({
  data,
  currency,
  className,
}: {
  data: { category: string; revenue: number }[]
  currency: CurrencyCode
  className?: string
}) {
  const config = { revenue: { label: "Revenue", color: "var(--chart-1)" } } satisfies ChartConfig
  return (
    <ChartContainer config={config} className={cn("aspect-auto w-full", className)} style={{ height: Math.max(180, data.length * 44) }}>
      <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
        <CartesianGrid horizontal={false} />
        <XAxis type="number" hide />
        <YAxis dataKey="category" type="category" tickLine={false} axisLine={false} width={84} />
        <ChartTooltip
          cursor={false}
          content={<ChartTooltipContent hideLabel formatter={tooltipFormatter(config, (n) => formatCurrency(n, currency))} />}
        />
        <Bar dataKey="revenue" fill="var(--color-revenue)" radius={4} maxBarSize={24} />
      </BarChart>
    </ChartContainer>
  )
}
