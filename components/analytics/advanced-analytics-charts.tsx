"use client"

import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"

type TrendPoint = { label: string; revenue: number }
type BreakdownPoint = { name: string; revenue: number }

const trendConfig = { revenue: { label: "Revenue", color: "var(--chart-1)" } } satisfies ChartConfig
const breakdownConfig = { revenue: { label: "Revenue", color: "var(--chart-2)" } } satisfies ChartConfig
const palette = ["var(--chart-1)","var(--chart-2)","var(--chart-3)","var(--chart-4)","var(--chart-5)"]

export function AdvancedAnalyticsCharts({ trend, channels, categories, currency }: {
  trend: TrendPoint[]
  channels: BreakdownPoint[]
  categories: BreakdownPoint[]
  currency: string
}) {
  const money = (value: number) => new Intl.NumberFormat(undefined,{style:"currency",currency,notation:"compact",maximumFractionDigits:1}).format(value)
  return <section className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
    <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Performance</p><h2 className="mt-1 font-semibold">Revenue trajectory</h2><p className="mt-1 text-xs text-muted-foreground">Interactive revenue trend for the selected reporting period.</p></div><span className="rounded-lg bg-primary/10 px-3 py-2 text-xs font-semibold text-primary">{trend.length} data points</span></div>
      {trend.length ? <ChartContainer config={trendConfig} className="mt-4 h-[270px] w-full">
        <AreaChart data={trend} margin={{top:12,right:12,left:4,bottom:0}}>
          <defs><linearGradient id="advancedRevenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--color-revenue)" stopOpacity={0.3}/><stop offset="100%" stopColor="var(--color-revenue)" stopOpacity={0.02}/></linearGradient></defs>
          <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 4"/>
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{fill:"var(--muted-foreground)",fontSize:10}} minTickGap={24}/>
          <YAxis tickLine={false} axisLine={false} width={58} tickFormatter={(v)=>money(Number(v))} tick={{fill:"var(--muted-foreground)",fontSize:10}}/>
          <Tooltip content={<ChartTooltipContent formatter={(value)=>money(Number(value))}/>} cursor={{stroke:"var(--border)",strokeDasharray:"4 4"}}/>
          <Area type="monotone" dataKey="revenue" stroke="var(--color-revenue)" strokeWidth={2.5} fill="url(#advancedRevenueFill)" activeDot={{r:5,strokeWidth:0}}/>
        </AreaChart>
      </ChartContainer> : <p className="py-16 text-center text-sm text-muted-foreground">Revenue trend will appear as sales are recorded.</p>}
    </article>
    <article className="rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Sales mix</p><h2 className="mt-1 font-semibold">Revenue by channel</h2><p className="mt-1 text-xs text-muted-foreground">Share of sales across all recorded channels.</p></div>
      {channels.length ? <div className="mt-3"><div className="h-[210px] w-full"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={channels} dataKey="revenue" nameKey="name" innerRadius={58} outerRadius={88} paddingAngle={3} stroke="none">{channels.map((item,index)=><Cell key={item.name} fill={palette[index%palette.length]}/>)}</Pie><Tooltip formatter={(value)=>money(Number(value))} contentStyle={{background:"var(--popover)",border:"1px solid var(--border)",borderRadius:12,color:"var(--popover-foreground)"}}/></PieChart></ResponsiveContainer></div><div className="mt-2 space-y-2">{channels.map((item,index)=><div key={item.name} className="flex items-center justify-between gap-3 text-xs"><span className="flex min-w-0 items-center gap-2"><span className="size-2.5 shrink-0 rounded-sm" style={{background:palette[index%palette.length]}}/><span className="truncate capitalize">{item.name}</span></span><strong className="tabular-nums">{money(item.revenue)}</strong></div>)}</div></div> : <p className="py-16 text-center text-sm text-muted-foreground">Channel mix appears when orders are recorded.</p>}
    </article>
    <article className="rounded-2xl border border-border bg-card p-5 shadow-sm xl:col-span-2">
      <div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Merchandising</p><h2 className="mt-1 font-semibold">Category performance</h2><p className="mt-1 text-xs text-muted-foreground">Compare category revenue at a glance.</p></div>
      {categories.length ? <ChartContainer config={breakdownConfig} className="mt-4 w-full" style={{height:Math.max(180,categories.length*42)}}><BarChart data={categories} layout="vertical" margin={{left:12,right:18,top:4,bottom:4}}><CartesianGrid horizontal={false} stroke="var(--border)"/><XAxis type="number" hide/><YAxis type="category" dataKey="name" tickLine={false} axisLine={false} width={112} tick={{fill:"var(--muted-foreground)",fontSize:11}}/><Tooltip cursor={{fill:"var(--muted)",opacity:.45}} content={<ChartTooltipContent formatter={(value)=>money(Number(value))}/>} /><Bar dataKey="revenue" fill="var(--color-revenue)" radius={[0,6,6,0]} maxBarSize={24}/></BarChart></ChartContainer> : <p className="py-12 text-center text-sm text-muted-foreground">Category performance appears after sales.</p>}
    </article>
  </section>
}
