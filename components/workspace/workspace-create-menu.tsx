"use client"

import Link from "next/link"
import { ArrowUpRight, Boxes, Package, Plus, ShoppingCart, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

const actions = [
  { href: "/workspace/orders#create-order", label: "Create order", detail: "Record a sale and reserve stock", icon: ShoppingCart },
  { href: "/workspace/products#create-product", label: "Add product", detail: "Create a catalogue item", icon: Package },
  { href: "/workspace/customers", label: "Add customer", detail: "Open customer management", icon: Users },
  { href: "/workspace/inventory", label: "Adjust inventory", detail: "Restock or record a correction", icon: Boxes },
]

export function WorkspaceCreateMenu() {
  return <DropdownMenu>
    <DropdownMenuTrigger asChild>
      <Button size="sm" className="h-10 gap-2 rounded-xl px-3.5 shadow-sm shadow-primary/15 transition hover:-translate-y-px hover:shadow-md" aria-label="Create new workspace record">
        <span className="flex size-5 items-center justify-center rounded-md bg-primary-foreground/15"><Plus className="size-4"/></span>
        <span className="hidden sm:inline">Create</span>
      </Button>
    </DropdownMenuTrigger>
    <DropdownMenuContent align="end" sideOffset={10} className="w-[min(19rem,calc(100vw-2rem))] rounded-xl p-2 shadow-xl">
      <DropdownMenuLabel className="px-2 pb-2 pt-1"><span className="block text-sm font-semibold">Quick create</span><span className="mt-0.5 block text-[11px] font-normal text-muted-foreground">Start a task anywhere in your workspace.</span></DropdownMenuLabel>
      <DropdownMenuSeparator/>
      {actions.map(({href,label,detail,icon:Icon})=><DropdownMenuItem key={href} asChild className="cursor-pointer rounded-lg px-2 py-2.5 focus:bg-primary/5">
        <Link href={href} className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="size-4"/></span>
          <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{label}</span><span className="block truncate text-[11px] text-muted-foreground">{detail}</span></span>
          <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground"/>
        </Link>
      </DropdownMenuItem>)}
    </DropdownMenuContent>
  </DropdownMenu>
}
