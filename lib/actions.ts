"use client"

import { createId } from "./format"
import { getDemoState, resetDemoState, setDemoState } from "./store"
import type {
  ActivityItem,
  ActivityType,
  Customer,
  DemoState,
  Order,
  OrderChannel,
  OrderItem,
  OrderStatus,
  Product,
  Settings,
} from "./types"

export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string }

const ok = <T,>(data: T): ActionResult<T> => ({ ok: true, data })
const fail = (error: string): ActionResult<never> => ({ ok: false, error })

function withActivity(s: DemoState, type: ActivityType, message: string): ActivityItem[] {
  const entry: ActivityItem = {
    id: createId("act"),
    type,
    message,
    createdAt: new Date().toISOString(),
  }
  return [entry, ...s.activity].slice(0, 60)
}

/* Products */

export type ProductInput = Omit<Product, "id" | "updatedAt">

export function createProduct(input: ProductInput): ActionResult<Product> {
  const s = getDemoState()
  if (s.products.some((p) => p.sku.toLowerCase() === input.sku.toLowerCase())) {
    return fail(`SKU ${input.sku} is already in use.`)
  }
  const product: Product = { ...input, id: createId("prd"), updatedAt: new Date().toISOString() }
  setDemoState((cur) => ({
    ...cur,
    products: [product, ...cur.products],
    activity: withActivity(cur, "product", `${product.name} added to the catalog`),
  }))
  return ok(product)
}

export function updateProduct(id: string, input: ProductInput): ActionResult<Product> {
  const s = getDemoState()
  const existing = s.products.find((p) => p.id === id)
  if (!existing) return fail("Product not found.")
  if (s.products.some((p) => p.id !== id && p.sku.toLowerCase() === input.sku.toLowerCase())) {
    return fail(`SKU ${input.sku} is already in use.`)
  }
  const product: Product = { ...existing, ...input, updatedAt: new Date().toISOString() }
  setDemoState((cur) => ({
    ...cur,
    products: cur.products.map((p) => (p.id === id ? product : p)),
    activity: withActivity(cur, "product", `${product.name} updated`),
  }))
  return ok(product)
}

export function deleteProduct(id: string): ActionResult {
  const s = getDemoState()
  const product = s.products.find((p) => p.id === id)
  if (!product) return fail("Product not found.")
  setDemoState((cur) => ({
    ...cur,
    products: cur.products.filter((p) => p.id !== id),
    stockMovements: cur.stockMovements.filter((m) => m.productId !== id),
    activity: withActivity(cur, "product", `${product.name} removed from the catalog`),
  }))
  return ok(undefined)
}

export function createCategory(name: string): ActionResult {
  const trimmed = name.trim()
  if (trimmed.length < 2) return fail("Category name must be at least 2 characters.")
  const s = getDemoState()
  if (s.categories.some((c) => c.toLowerCase() === trimmed.toLowerCase())) {
    return fail("That category already exists.")
  }
  setDemoState((cur) => ({
    ...cur,
    categories: [...cur.categories, trimmed],
    activity: withActivity(cur, "product", `Category “${trimmed}” created`),
  }))
  return ok(undefined)
}

export function deleteCategory(name: string): ActionResult {
  const s = getDemoState()
  const inUse = s.products.filter((p) => p.category === name).length
  if (inUse > 0) {
    return fail(`Move or delete the ${inUse} product${inUse === 1 ? "" : "s"} in “${name}” first.`)
  }
  setDemoState((cur) => ({
    ...cur,
    categories: cur.categories.filter((c) => c !== name),
    activity: withActivity(cur, "product", `Category “${name}” deleted`),
  }))
  return ok(undefined)
}

/* Inventory */

export function adjustStock(
  productId: string,
  mode: "add" | "remove" | "set",
  quantity: number,
  reason: string
): ActionResult<number> {
  const s = getDemoState()
  const product = s.products.find((p) => p.id === productId)
  if (!product) return fail("Product not found.")
  const next =
    mode === "add" ? product.stock + quantity : mode === "remove" ? product.stock - quantity : quantity
  if (next < 0) return fail(`Only ${product.stock} units are available to remove.`)
  const change = next - product.stock
  if (change === 0) return fail("Stock level is unchanged.")
  const now = new Date().toISOString()
  setDemoState((cur) => ({
    ...cur,
    products: cur.products.map((p) =>
      p.id === productId ? { ...p, stock: next, updatedAt: now } : p
    ),
    stockMovements: [
      { id: createId("mov"), productId, change, resultingStock: next, reason, createdAt: now },
      ...cur.stockMovements,
    ].slice(0, 200),
    activity: withActivity(
      cur,
      "inventory",
      `${product.name} stock ${change > 0 ? "increased" : "reduced"} (${change > 0 ? "+" : ""}${change} units)`
    ),
  }))
  return ok(next)
}

/* Orders */

export interface OrderInput {
  customerId: string
  channel: OrderChannel
  notes: string
  items: { productId: string; quantity: number }[]
}

export function createOrder(input: OrderInput): ActionResult<Order> {
  const s = getDemoState()
  const customer = s.customers.find((c) => c.id === input.customerId)
  if (!customer) return fail("Select a valid customer.")
  if (input.items.length === 0) return fail("Add at least one product.")

  const merged = new Map<string, number>()
  for (const it of input.items) merged.set(it.productId, (merged.get(it.productId) ?? 0) + it.quantity)

  const items: OrderItem[] = []
  for (const [productId, quantity] of merged) {
    const product = s.products.find((p) => p.id === productId)
    if (!product) return fail("One of the selected products no longer exists.")
    if (!Number.isInteger(quantity) || quantity < 1) return fail("Quantities must be whole numbers above zero.")
    if (quantity > product.stock) {
      return fail(`Only ${product.stock} units of ${product.name} are in stock.`)
    }
    items.push({ productId, name: product.name, sku: product.sku, price: product.price, quantity })
  }

  const maxNumber = s.orders.reduce((m, o) => Math.max(m, Number(o.number.split("-")[1]) || 0), 10000)
  const now = new Date().toISOString()
  const order: Order = {
    id: createId("ord"),
    number: `MRV-${maxNumber + 1}`,
    customerId: customer.id,
    items,
    status: "pending",
    channel: input.channel,
    total: items.reduce((sum, it) => sum + it.price * it.quantity, 0),
    notes: input.notes.trim(),
    createdAt: now,
    updatedAt: now,
  }

  setDemoState((cur) => ({
    ...cur,
    orders: [order, ...cur.orders],
    products: cur.products.map((p) => {
      const qty = merged.get(p.id)
      return qty ? { ...p, stock: p.stock - qty, updatedAt: now } : p
    }),
    stockMovements: [
      ...items.map((it) => {
        const p = cur.products.find((x) => x.id === it.productId)!
        return {
          id: createId("mov"),
          productId: it.productId,
          change: -it.quantity,
          resultingStock: p.stock - it.quantity,
          reason: `Order ${order.number}`,
          createdAt: now,
        }
      }),
      ...cur.stockMovements,
    ].slice(0, 200),
    activity: withActivity(cur, "order", `New order ${order.number} placed by ${customer.name}`),
  }))
  return ok(order)
}

export function updateOrderStatus(id: string, status: OrderStatus): ActionResult {
  const s = getDemoState()
  const order = s.orders.find((o) => o.id === id)
  if (!order) return fail("Order not found.")
  if (order.status === status) return ok(undefined)
  if (order.status === "cancelled") return fail("Cancelled orders cannot be reopened.")

  const now = new Date().toISOString()
  const restock = status === "cancelled"
  setDemoState((cur) => ({
    ...cur,
    orders: cur.orders.map((o) => (o.id === id ? { ...o, status, updatedAt: now } : o)),
    products: restock
      ? cur.products.map((p) => {
          const line = order.items.find((it) => it.productId === p.id)
          return line ? { ...p, stock: p.stock + line.quantity, updatedAt: now } : p
        })
      : cur.products,
    stockMovements: restock
      ? [
          ...order.items
            .filter((it) => cur.products.some((p) => p.id === it.productId))
            .map((it) => {
              const p = cur.products.find((x) => x.id === it.productId)!
              return {
                id: createId("mov"),
                productId: it.productId,
                change: it.quantity,
                resultingStock: p.stock + it.quantity,
                reason: `Cancelled ${order.number}`,
                createdAt: now,
              }
            }),
          ...cur.stockMovements,
        ]
      : cur.stockMovements,
    activity: withActivity(cur, "order", `Order ${order.number} marked as ${status}`),
  }))
  return ok(undefined)
}

/* Customers */

export type CustomerInput = Omit<Customer, "id" | "createdAt">

export function createCustomer(input: CustomerInput): ActionResult<Customer> {
  const s = getDemoState()
  if (s.customers.some((c) => c.email.toLowerCase() === input.email.toLowerCase())) {
    return fail("A customer with that email already exists.")
  }
  const customer: Customer = { ...input, id: createId("cus"), createdAt: new Date().toISOString() }
  setDemoState((cur) => ({
    ...cur,
    customers: [customer, ...cur.customers],
    activity: withActivity(cur, "customer", `${customer.name} added as a customer`),
  }))
  return ok(customer)
}

export function updateCustomer(id: string, input: CustomerInput): ActionResult<Customer> {
  const s = getDemoState()
  const existing = s.customers.find((c) => c.id === id)
  if (!existing) return fail("Customer not found.")
  if (s.customers.some((c) => c.id !== id && c.email.toLowerCase() === input.email.toLowerCase())) {
    return fail("A customer with that email already exists.")
  }
  const customer = { ...existing, ...input }
  setDemoState((cur) => ({
    ...cur,
    customers: cur.customers.map((c) => (c.id === id ? customer : c)),
    activity: withActivity(cur, "customer", `${customer.name}’s profile updated`),
  }))
  return ok(customer)
}

export function deleteCustomer(id: string): ActionResult {
  const s = getDemoState()
  const customer = s.customers.find((c) => c.id === id)
  if (!customer) return fail("Customer not found.")
  const orderCount = s.orders.filter((o) => o.customerId === id).length
  if (orderCount > 0) {
    return fail(`${customer.name} has ${orderCount} order${orderCount === 1 ? "" : "s"} on record and can’t be deleted.`)
  }
  setDemoState((cur) => ({
    ...cur,
    customers: cur.customers.filter((c) => c.id !== id),
    activity: withActivity(cur, "customer", `${customer.name} removed`),
  }))
  return ok(undefined)
}

/* Settings */

export function updateSettings<K extends keyof Settings>(section: K, value: Settings[K]): ActionResult {
  setDemoState((cur) => ({
    ...cur,
    settings: { ...cur.settings, [section]: value },
    activity: withActivity(cur, "settings", `${section[0].toUpperCase()}${section.slice(1)} settings updated`),
  }))
  return ok(undefined)
}

export function resetDemoData(): ActionResult {
  resetDemoState()
  return ok(undefined)
}
