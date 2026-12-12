"use client"

import Link from "next/link"
import { Plus, Package, ShoppingCart, Users, ArrowUpRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"

export function WorkspaceCreateMenu() {
  return <DropdownMenu>
    <DropdownMenuTrigger asChild><Button size="sm" className="h-9 gap-1.5 rounded-lg px-3 shadow-sm"><Plus className="size-4"/><span className="hidden sm:inline">Create</span></Button></DropdownMenuTrigger>
    <DropdownMenuContent align="end" className="w-56">
      <DropdownMenuLabel>Quick create</DropdownMenuLabel><DropdownMenuSeparator/>
      <DropdownMenuItem asChild><Link href="/workspace/orders"><ShoppingCart className="mr-2 size-4"/>New order<ArrowUpRight className="ml-auto size-3.5 text-muted-foreground"/></Link></DropdownMenuItem>
      <DropdownMenuItem asChild><Link href="/workspace/products"><Package className="mr-2 size-4"/>Add product<ArrowUpRight className="ml-auto size-3.5 text-muted-foreground"/></Link></DropdownMenuItem>
      <DropdownMenuItem asChild><Link href="/workspace/customers"><Users className="mr-2 size-4"/>Add customer<ArrowUpRight className="ml-auto size-3.5 text-muted-foreground"/></Link></DropdownMenuItem>
    </DropdownMenuContent>
  </DropdownMenu>
}
