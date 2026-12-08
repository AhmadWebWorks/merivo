/**
 * SAMPLE DATA — every product, customer and order below is fictional demo
 * content for "Harbor & Pine Goods", an imaginary home goods business.
 * Generation is deterministic (seeded PRNG) and anchored to the date the
 * demo is first loaded so charts always show the last 12 months.
 */
import type {
  ActivityItem,
  Customer,
  CustomerSegment,
  DemoState,
  Order,
  OrderChannel,
  OrderItem,
  OrderStatus,
  Product,
  StockMovement,
} from "./types"

export const DEMO_VERSION = 2

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const CATEGORIES = [
  "Kitchen",
  "Lighting",
  "Textiles",
  "Furniture",
  "Decor",
  "Stationery",
]

type ProductSeed = [
  name: string,
  category: string,
  price: number,
  cost: number,
  stock: number,
  reorder: number,
  description: string,
]

const PRODUCT_SEEDS: ProductSeed[] = [
  ["Stoneware Mug Set (4)", "Kitchen", 48, 19, 86, 20, "Reactive-glaze stoneware, 350 ml, dishwasher safe."],
  ["Walnut Serving Board", "Kitchen", 64, 24, 34, 12, "Solid American walnut with a hand-oiled finish."],
  ["Cast Iron Skillet 10\"", "Kitchen", 72, 31, 9, 15, "Pre-seasoned, oven safe to 260°C."],
  ["Linen Apron", "Kitchen", 38, 13, 52, 15, "Stonewashed European linen with adjustable strap."],
  ["Ceramic Pour-Over Dripper", "Kitchen", 34, 11, 0, 10, "Fits standard #2 filters. Matte white finish."],
  ["Brass Task Lamp", "Lighting", 189, 82, 14, 6, "Adjustable arm, solid brass, warm-dim LED."],
  ["Opal Glass Pendant", "Lighting", 145, 58, 21, 8, "Hand-blown opal glass, 30 cm diameter."],
  ["Rechargeable Table Lamp", "Lighting", 96, 41, 4, 10, "Cordless, 3 brightness levels, 24h battery."],
  ["Linen Drum Shade", "Lighting", 58, 21, 27, 10, "Natural linen, fits E27 fittings."],
  ["Merino Throw Blanket", "Textiles", 165, 68, 18, 8, "100% merino wool, 130 × 180 cm."],
  ["Waffle Bath Towel Set", "Textiles", 79, 29, 64, 20, "Long-staple cotton waffle weave, set of 3."],
  ["Stonewashed Linen Duvet", "Textiles", 229, 96, 11, 6, "Queen size, pre-washed for softness."],
  ["Wool Floor Cushion", "Textiles", 89, 34, 7, 8, "Hand-woven wool cover with removable insert."],
  ["Oak Side Table", "Furniture", 249, 112, 9, 4, "Solid white oak, 45 cm height."],
  ["Rattan Lounge Chair", "Furniture", 420, 198, 3, 3, "Natural rattan with linen seat cushion."],
  ["Folding Bistro Stool", "Furniture", 119, 49, 22, 6, "Powder-coated steel, folds flat."],
  ["Hand-thrown Bud Vase", "Decor", 42, 14, 41, 12, "Small-batch ceramic, each piece unique."],
  ["Travertine Bookends", "Decor", 98, 39, 16, 6, "Honed travertine, sold as a pair."],
  ["Beeswax Taper Candles (6)", "Decor", 28, 9, 120, 30, "Pure beeswax, 25 cm, approx. 8h burn."],
  ["Woven Seagrass Basket", "Decor", 54, 19, 12, 12, "Hand-woven seagrass with leather handles."],
  ["Cloth-bound Notebook A5", "Stationery", 24, 7, 140, 40, "192 pages, lay-flat binding, dot grid."],
  ["Brass Desk Organizer", "Stationery", 76, 30, 19, 8, "Machined brass tray with three compartments."],
  ["Recycled Kraft Gift Wrap", "Stationery", 12, 3, 210, 50, "10 m roll, 100% recycled paper."],
  ["Fountain Pen — Matte Black", "Stationery", 68, 26, 0, 10, "Steel nib, refillable converter included."],
]

type CustomerSeed = [
  name: string,
  company: string,
  city: string,
  country: string,
  segment: CustomerSegment,
]

const CUSTOMER_SEEDS: CustomerSeed[] = [
  ["Amara Okafor", "", "London", "United Kingdom", "vip"],
  ["Lukas Brenner", "Brenner Interiors", "Munich", "Germany", "wholesale"],
  ["Sofia Marquez", "", "Barcelona", "Spain", "retail"],
  ["Daniel Kim", "", "Toronto", "Canada", "retail"],
  ["Priya Raman", "Raman & Co. Studio", "Bengaluru", "India", "wholesale"],
  ["Elise Laurent", "", "Lyon", "France", "vip"],
  ["Marcus Bell", "", "Chicago", "United States", "retail"],
  ["Hana Sato", "", "Osaka", "Japan", "retail"],
  ["Tomás Silva", "Casa Silva Concept Store", "Lisbon", "Portugal", "wholesale"],
  ["Grace Mensah", "", "Accra", "Ghana", "retail"],
  ["Oliver Hughes", "", "Manchester", "United Kingdom", "retail"],
  ["Ingrid Nilsson", "Nordform Living", "Stockholm", "Sweden", "wholesale"],
  ["Rafael Costa", "", "São Paulo", "Brazil", "retail"],
  ["Chloe Martin", "", "Melbourne", "Australia", "vip"],
  ["Yusuf Demir", "", "Istanbul", "Türkiye", "retail"],
  ["Nora Fitzgerald", "", "Dublin", "Ireland", "retail"],
  ["Mateo Rossi", "Rossi Hospitality Group", "Milan", "Italy", "wholesale"],
  ["Leah Goldberg", "", "New York", "United States", "retail"],
]

function slugEmail(name: string, company: string) {
  const [first, last] = name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(" ")
  const domain = company
    ? company.toLowerCase().replace(/[^a-z]/g, "").slice(0, 14) + ".example"
    : "example.com"
  return `${first}.${last}@${domain}`
}

function pad(n: number, size = 3) {
  return n.toString().padStart(size, "0")
}

export function createSeedState(now = new Date()): DemoState {
  const rand = mulberry32(20260412)
  const pick = <T,>(list: T[]) => list[Math.floor(rand() * list.length)]
  const day = 24 * 60 * 60 * 1000

  const products: Product[] = PRODUCT_SEEDS.map((p, i) => ({
    id: `prd_${pad(i + 1)}`,
    sku: `HP-${p[1].slice(0, 3).toUpperCase()}-${pad(101 + i)}`,
    name: p[0],
    category: p[1],
    price: p[2],
    cost: p[3],
    stock: p[4],
    reorderLevel: p[5],
    status: i === 23 ? "draft" : "active",
    description: p[6],
    updatedAt: new Date(now.getTime() - (i + 2) * day).toISOString(),
  }))

  const customers: Customer[] = CUSTOMER_SEEDS.map((c, i) => ({
    id: `cus_${pad(i + 1)}`,
    name: c[0],
    company: c[1],
    email: slugEmail(c[0], c[1]),
    phone: `+1 555 01${pad(10 + i, 2)}`,
    city: c[2],
    country: c[3],
    segment: c[4],
    notes: "",
    createdAt: new Date(now.getTime() - (380 - i * 9) * day).toISOString(),
  }))

  const activeProducts = products.filter((p) => p.status === "active")
  const draftOrders: Omit<Order, "id" | "number">[] = []

  for (let offset = 11; offset >= 0; offset--) {
    const monthStart = new Date(now.getFullYear(), now.getMonth() - offset, 1)
    const daysInMonth = new Date(
      monthStart.getFullYear(),
      monthStart.getMonth() + 1,
      0
    ).getDate()
    const seasonal = monthStart.getMonth() >= 9 ? 6 : monthStart.getMonth() <= 1 ? -3 : 0
    const count = 13 + (11 - offset) + seasonal + Math.floor(rand() * 5)

    for (let n = 0; n < count; n++) {
      const date = new Date(monthStart)
      date.setDate(1 + Math.floor(rand() * daysInMonth))
      date.setHours(8 + Math.floor(rand() * 11), Math.floor(rand() * 60))
      if (date > now) continue

      const customer = pick(customers)
      const isWholesale = customer.segment === "wholesale"
      const lineCount = 1 + Math.floor(rand() * (isWholesale ? 4 : 3))
      const used = new Set<string>()
      const items: OrderItem[] = []
      for (let l = 0; l < lineCount; l++) {
        const product = pick(activeProducts)
        if (used.has(product.id)) continue
        used.add(product.id)
        items.push({
          productId: product.id,
          name: product.name,
          sku: product.sku,
          price: isWholesale ? Math.round(product.price * 0.8) : product.price,
          quantity: isWholesale
            ? Math.max(2, Math.round((3 + Math.floor(rand() * 4)) * Math.min(1, 120 / product.price)))
            : 1 + Math.floor(rand() * 2),
        })
      }

      const ageDays = (now.getTime() - date.getTime()) / day
      let status: OrderStatus = "delivered"
      if (ageDays < 2) status = pick<OrderStatus>(["pending", "pending", "processing"])
      else if (ageDays < 6) status = pick<OrderStatus>(["processing", "shipped", "shipped"])
      else if (ageDays < 12) status = pick<OrderStatus>(["shipped", "delivered", "delivered"])
      if (rand() < 0.04) status = "cancelled"

      const channel: OrderChannel = isWholesale
        ? "wholesale"
        : rand() < 0.78
          ? "online"
          : "in-store"

      draftOrders.push({
        customerId: customer.id,
        items,
        status,
        channel,
        total: items.reduce((sum, it) => sum + it.price * it.quantity, 0),
        notes: "",
        createdAt: date.toISOString(),
        updatedAt: date.toISOString(),
      })
    }
  }

  draftOrders.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  const orders: Order[] = draftOrders
    .map((o, i) => ({ ...o, id: `ord_${pad(i + 1, 4)}`, number: `MRV-${10001 + i}` }))
    .reverse()

  const lowOrOut = products.filter((p) => p.stock <= p.reorderLevel)
  const stockMovements: StockMovement[] = [
    ...lowOrOut.slice(0, 3).map((p, i) => ({
      id: `mov_${pad(i + 1)}`,
      productId: p.id,
      change: -Math.max(2, Math.round(p.reorderLevel / 2)),
      resultingStock: p.stock,
      reason: "Order fulfilment",
      createdAt: new Date(now.getTime() - (i + 1) * 0.6 * day).toISOString(),
    })),
    {
      id: "mov_010",
      productId: "prd_019",
      change: 60,
      resultingStock: 120,
      reason: "Supplier delivery",
      createdAt: new Date(now.getTime() - 3.2 * day).toISOString(),
    },
  ]

  const recentOrders = orders.slice(0, 4)
  const activity: ActivityItem[] = [
    ...recentOrders.map((o, i) => {
      const c = customers.find((x) => x.id === o.customerId)
      return {
        id: `act_${pad(i + 1)}`,
        type: "order" as const,
        message: `New order ${o.number} placed by ${c?.name ?? "a customer"}`,
        createdAt: o.createdAt,
      }
    }),
    {
      id: "act_010",
      type: "inventory",
      message: "Beeswax Taper Candles (6) restocked (+60 units)",
      createdAt: new Date(now.getTime() - 3.2 * day).toISOString(),
    },
    {
      id: "act_011",
      type: "product",
      message: "Fountain Pen — Matte Black saved as draft",
      createdAt: new Date(now.getTime() - 4.5 * day).toISOString(),
    },
    {
      id: "act_012",
      type: "customer",
      message: "Rossi Hospitality Group added as a wholesale customer",
      createdAt: new Date(now.getTime() - 6 * day).toISOString(),
    },
  ].sort((a, b) => b.createdAt.localeCompare(a.createdAt)) as ActivityItem[]

  return {
    version: DEMO_VERSION,
    seededAt: now.toISOString(),
    products,
    categories: CATEGORIES,
    customers,
    orders,
    stockMovements,
    activity,
    settings: {
      business: {
        name: "Harbor & Pine Goods",
        email: "hello@harborandpine.example",
        phone: "+1 555 0100",
        website: "https://harborandpine.example",
        address: "214 Wharf Street, Portland, ME 04101",
        taxId: "US-00-0000000",
      },
      preferences: {
        currency: "USD",
        lowStockThreshold: 10,
        emailNotifications: true,
        lowStockAlerts: true,
        weeklyDigest: false,
      },
      account: {
        name: "Jordan Avery",
        email: "jordan@harborandpine.example",
        role: "Owner",
        timezone: "America/New_York",
      },
    },
  }
}
