export type ProductStatus = "active" | "draft" | "archived"

export interface Product {
  id: string
  sku: string
  name: string
  category: string
  price: number
  cost: number
  stock: number
  reorderLevel: number
  status: ProductStatus
  description: string
  updatedAt: string
}

export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"

export type OrderChannel = "online" | "wholesale" | "in-store"

export interface OrderItem {
  productId: string
  name: string
  sku: string
  price: number
  quantity: number
}

export interface Order {
  id: string
  number: string
  customerId: string
  items: OrderItem[]
  status: OrderStatus
  channel: OrderChannel
  total: number
  notes: string
  createdAt: string
  updatedAt: string
}

export type CustomerSegment = "retail" | "wholesale" | "vip"

export interface Customer {
  id: string
  name: string
  email: string
  phone: string
  company: string
  city: string
  country: string
  segment: CustomerSegment
  notes: string
  createdAt: string
}

export interface StockMovement {
  id: string
  productId: string
  change: number
  resultingStock: number
  reason: string
  createdAt: string
}

export type ActivityType =
  | "order"
  | "product"
  | "inventory"
  | "customer"
  | "settings"
  | "system"

export interface ActivityItem {
  id: string
  type: ActivityType
  message: string
  createdAt: string
}

export const CURRENCY_CODES = [
  "USD", "EUR", "GBP", "PKR", "CAD", "AUD", "NZD", "JPY", "CNY", "HKD",
  "SGD", "INR", "BDT", "LKR", "AED", "SAR", "QAR", "KWD", "BHD", "OMR",
  "CHF", "SEK", "NOK", "DKK", "PLN", "CZK", "HUF", "RON", "TRY", "RUB",
  "BRL", "MXN", "ARS", "CLP", "ZAR", "NGN", "KES", "EGP", "THB", "MYR",
  "IDR", "PHP", "KRW", "VND", "ILS"
] as const

export type CurrencyCode = (typeof CURRENCY_CODES)[number]

export interface Settings {
  business: {
    name: string
    email: string
    phone: string
    website: string
    address: string
    taxId: string
  }
  preferences: {
    currency: CurrencyCode
    lowStockThreshold: number
    emailNotifications: boolean
    lowStockAlerts: boolean
    weeklyDigest: boolean
  }
  account: {
    name: string
    email: string
    role: string
    timezone: string
  }
}

export interface DemoState {
  version: number
  seededAt: string
  products: Product[]
  categories: string[]
  customers: Customer[]
  orders: Order[]
  stockMovements: StockMovement[]
  activity: ActivityItem[]
  settings: Settings
}

export type StockLevel = "in-stock" | "low" | "out"
