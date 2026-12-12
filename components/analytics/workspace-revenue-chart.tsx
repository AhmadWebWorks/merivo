"use client"

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"

type Point = { date: string; revenue: number }

export function WorkspaceRevenueChart({ data, currency }: { data: Point[]; currency: string }) {
  const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 }).format(value)
  const label = (value: string) => new Date(value + "T12:00:00").toLocaleDateString(undefined, { month: "short", day: "numeric" })
  return <div className="h-[250px] w-full">
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={data} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
        <defs><linearGradient id="merivoRevenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--primary)" stopOpacity={0.28}/><stop offset="95%" stopColor="var(--primary)" stopOpacity={0.015}/></linearGradient></defs>
        <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false}/>
        <XAxis dataKey="date" tickFormatter={label} tickLine={false} axisLine={false} minTickGap={24} tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}/>
        <YAxis tickFormatter={value => money(Number(value))} tickLine={false} axisLine={false} width={64} tick={{ fill: "var(--muted-foreground)", fontSize: 10 }}/>
        <Tooltip labelFormatter={value => label(String(value))} formatter={value => [money(Number(value)), "Revenue"]} contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--popover-foreground)" }}/>
        <Area type="monotone" dataKey="revenue" stroke="var(--primary)" strokeWidth={2.5} fill="url(#merivoRevenueFill)" activeDot={{ r: 4, strokeWidth: 0 }}/>
      </AreaChart>
    </ResponsiveContainer>
  </div>
}
