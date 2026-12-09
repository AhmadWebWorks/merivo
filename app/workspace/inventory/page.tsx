import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, Boxes } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"
export const metadata = { title: "Inventory · Merivo", robots: { index: false } }

export default async function InventoryPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")
  const { data: membership } = await supabase.from("workspace_memberships").select("workspace_id").eq("user_id", user.id).order("created_at").limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")
  const { data: products, error } = await supabase.from("products").select("id, name, sku, stock, reorder_level, status").eq("workspace_id", membership.workspace_id).order("name")
  const lowStock = (products ?? []).filter((product) => product.stock <= product.reorder_level)
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Operations</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Inventory</h1><p className="mt-2 text-sm text-muted-foreground">Current stock levels for your saved products.</p></div><Button asChild variant="outline"><Link href="/workspace"><ArrowLeft className="mr-2 size-4" />Overview</Link></Button></div>
      <div className="mt-8 grid gap-3 sm:grid-cols-3"><div className="rounded-xl border border-border bg-card p-5"><p className="text-sm text-muted-foreground">Tracked products</p><p className="mt-2 text-3xl font-semibold tabular-nums">{products?.length ?? 0}</p></div><div className="rounded-xl border border-border bg-card p-5"><p className="text-sm text-muted-foreground">Low / out of stock</p><p className="mt-2 text-3xl font-semibold tabular-nums">{lowStock.length}</p></div><div className="rounded-xl border border-border bg-card p-5"><p className="text-sm text-muted-foreground">Total units</p><p className="mt-2 text-3xl font-semibold tabular-nums">{(products ?? []).reduce((sum, product) => sum + product.stock, 0)}</p></div></div>
      <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card"><div className="flex items-center justify-between border-b border-border px-5 py-4"><div><h2 className="font-semibold">Stock overview</h2><p className="text-xs text-muted-foreground">Live quantities from your database</p></div><Boxes className="size-5 text-muted-foreground" /></div>{error ? <p className="p-6 text-sm text-destructive">Inventory could not be loaded.</p> : products?.length ? <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="bg-muted/50 text-xs text-muted-foreground"><tr><th className="px-5 py-3 font-medium">Product</th><th className="px-4 py-3 font-medium">SKU</th><th className="px-4 py-3 text-right font-medium">In stock</th><th className="px-4 py-3 text-right font-medium">Reorder level</th><th className="px-5 py-3 text-right font-medium">Health</th></tr></thead><tbody>{products.map((product) => { const low = product.stock <= product.reorder_level; return <tr key={product.id} className="border-t border-border"><td className="px-5 py-4 font-medium">{product.name}</td><td className="px-4 py-4 text-muted-foreground">{product.sku || "—"}</td><td className="px-4 py-4 text-right tabular-nums">{product.stock}</td><td className="px-4 py-4 text-right tabular-nums">{product.reorder_level}</td><td className="px-5 py-4 text-right"><span className={low ? "rounded-full bg-amber-500/10 px-2.5 py-1 text-xs text-amber-700 dark:text-amber-300" : "rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-700 dark:text-emerald-300"}>{low ? "Reorder" : "Healthy"}</span></td></tr> })}</tbody></table></div> : <div className="px-6 py-16 text-center"><Boxes className="mx-auto size-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">No inventory to track yet</h3><p className="mt-1 text-sm text-muted-foreground">Add products first. Stock adjustment history will be enabled with the inventory transaction workflow.</p><Button asChild className="mt-4"><Link href="/workspace/products">Add a product</Link></Button></div>}</section>
    </main>
  )
}
