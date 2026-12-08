import type { Customer, Order, Product } from "./types"

export interface MonthPoint {
  key: string
  label: string
  revenue: number
  orders: number
  profit: number
}

const monthLabel = new Intl.DateTimeFormat("en-US", { month: "short" })

export const isRevenue = (o: Order) => o.status !== "cancelled"

export function monthlySeries(orders: Order[], products: Product[], months = 12, now = new Date()): MonthPoint[] {
  const costById = new Map(products.map((p) => [p.id, p.cost]))
  const points: MonthPoint[] = []
  const index = new Map<string, MonthPoint>()
  for (let i = months - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${d.getFullYear()}-${d.getMonth()}`
    const label = i === 0 ? `${monthLabel.format(d)}*` : monthLabel.format(d)
    const point = { key, label, revenue: 0, orders: 0, profit: 0 }
    points.push(point)
    index.set(key, point)
  }
  for (const o of orders) {
    if (!isRevenue(o)) continue
    const d = new Date(o.createdAt)
    const point = index.get(`${d.getFullYear()}-${d.getMonth()}`)
    if (!point) continue
    point.revenue += o.total
    point.orders += 1
    point.profit += o.items.reduce(
      (sum, it) => sum + (it.price - (costById.get(it.productId) ?? it.price * 0.45)) * it.quantity,
      0
    )
  }
  return points.map((p) => ({ ...p, revenue: Math.round(p.revenue), profit: Math.round(p.profit) }))
}

export function ordersInRange(orders: Order[], from: Date, to: Date) {
  return orders.filter((o) => {
    const t = new Date(o.createdAt).getTime()
    return t >= from.getTime() && t < to.getTime()
  })
}

export function sumRevenue(orders: Order[]) {
  return orders.filter(isRevenue).reduce((s, o) => s + o.total, 0)
}

export function percentChange(current: number, previous: number) {
  if (previous === 0) return current === 0 ? 0 : 100
  return ((current - previous) / previous) * 100
}

export function monthBounds(now = new Date(), offset = 0) {
  const start = new Date(now.getFullYear(), now.getMonth() - offset, 1)
  const end = new Date(now.getFullYear(), now.getMonth() - offset + 1, 1)
  return { start, end }
}

export function categoryBreakdown(orders: Order[], products: Product[]) {
  const categoryById = new Map(products.map((p) => [p.id, p.category]))
  const totals = new Map<string, number>()
  for (const o of orders) {
    if (!isRevenue(o)) continue
    for (const it of o.items) {
      const cat = categoryById.get(it.productId) ?? "Uncategorized"
      totals.set(cat, (totals.get(cat) ?? 0) + it.price * it.quantity)
    }
  }
  return [...totals.entries()]
    .map(([category, revenue]) => ({ category, revenue: Math.round(revenue) }))
    .sort((a, b) => b.revenue - a.revenue)
}

export function productPerformance(orders: Order[], products: Product[]) {
  const stats = new Map<string, { units: number; revenue: number; orders: number }>()
  for (const o of orders) {
    if (!isRevenue(o)) continue
    for (const it of o.items) {
      const s = stats.get(it.productId) ?? { units: 0, revenue: 0, orders: 0 }
      s.units += it.quantity
      s.revenue += it.price * it.quantity
      s.orders += 1
      stats.set(it.productId, s)
    }
  }
  return products
    .map((p) => {
      const s = stats.get(p.id) ?? { units: 0, revenue: 0, orders: 0 }
      const margin = p.price > 0 ? ((p.price - p.cost) / p.price) * 100 : 0
      return { product: p, ...s, margin }
    })
    .sort((a, b) => b.revenue - a.revenue)
}

export function customerStats(customer: Customer, orders: Order[]) {
  const own = orders.filter((o) => o.customerId === customer.id)
  const spent = sumRevenue(own)
  const last = own.reduce<string | null>((m, o) => (!m || o.createdAt > m ? o.createdAt : m), null)
  return { orders: own, orderCount: own.length, spent, lastOrderAt: last }
}

export function channelBreakdown(orders: Order[]) {
  const totals = { online: 0, wholesale: 0, "in-store": 0 }
  for (const o of orders) if (isRevenue(o)) totals[o.channel] += o.total
  return totals
}

export function dailySeries(orders: Order[], products: Product[], days = 30, now = new Date()): MonthPoint[] {
  const costById = new Map(products.map((p) => [p.id, p.cost]))
  const points: MonthPoint[] = []
  const index = new Map<string, MonthPoint>()
  const dateLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" })
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    const point = { key, label: dateLabel.format(d), revenue: 0, orders: 0, profit: 0 }
    points.push(point)
    index.set(key, point)
  }
  for (const o of orders) {
    if (!isRevenue(o)) continue
    const d = new Date(o.createdAt)
    const point = index.get(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`)
    if (!point) continue
    point.revenue += o.total
    point.orders += 1
    point.profit += o.items.reduce(
      (sum, it) => sum + (it.price - (costById.get(it.productId) ?? it.price * 0.45)) * it.quantity,
      0
    )
  }
  return points.map((p) => ({ ...p, revenue: Math.round(p.revenue), profit: Math.round(p.profit) }))
}
