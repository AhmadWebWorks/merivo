import {
  BarChart3,
  Boxes,
  LayoutDashboard,
  Package,
  Settings,
  ShoppingCart,
  Users,
  type LucideIcon,
} from "lucide-react"

export interface NavItem {
  href: string
  label: string
  icon: LucideIcon
}

export const dashboardNav: { label: string; items: NavItem[] }[] = [
  {
    label: "Business",
    items: [{ href: "/dashboard", label: "Overview", icon: LayoutDashboard }],
  },
  {
    label: "Operations",
    items: [
      { href: "/dashboard/orders", label: "Orders", icon: ShoppingCart },
      { href: "/dashboard/products", label: "Products", icon: Package },
      { href: "/dashboard/inventory", label: "Inventory", icon: Boxes },
      { href: "/dashboard/customers", label: "Customers", icon: Users },
    ],
  },
  {
    label: "Insights",
    items: [{ href: "/dashboard/analytics", label: "Analytics", icon: BarChart3 }],
  },
  {
    label: "Workspace",
    items: [{ href: "/dashboard/settings", label: "Settings", icon: Settings }],
  },
]

export const allNavItems = dashboardNav.flatMap((g) => g.items)

export function isActivePath(pathname: string, href: string) {
  return href === "/dashboard" ? pathname === href : pathname.startsWith(href)
}
