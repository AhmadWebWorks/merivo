import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, Package, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { createProduct } from "../actions"

export const dynamic = "force-dynamic"
export const metadata = { title: "Products · Merivo", robots: { index: false } }

type SearchParams = Promise<{ created?: string; error?: string }>

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")

  const { data: membership } = await supabase.from("workspace_memberships")
    .select("workspace_id").eq("user_id", user.id).order("created_at").limit(1).maybeSingle()

  if (!membership) redirect("/workspace?error=workspace")

  const { data: products, error } = await supabase.from("products")
    .select("id, name, sku, category_name, price, stock, status, created_at")
    .eq("workspace_id", membership.workspace_id)
    .order("created_at", { ascending: false })

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Operations</p>
          <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Products</h1>
          <p className="mt-2 text-sm text-muted-foreground">Your saved product catalogue, stored in your secured workspace.</p>
        </div>
        <Button asChild variant="outline"><Link href="/workspace"><ArrowLeft className="mr-2 size-4" />Overview</Link></Button>
      </div>

      {params.created && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">Product saved successfully.</p>}
      {params.error && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{params.error === "validation" ? "Please check the product name and non-negative price/cost values." : "Product could not be saved. Please try again."}</p>}
      {error && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 p-3 text-sm text-destructive">Products could not be loaded.</p>}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <div><h2 className="font-semibold">Product catalogue</h2><p className="text-xs text-muted-foreground">{products?.length ?? 0} saved products</p></div>
            <Package className="size-5 text-muted-foreground" />
          </div>
          {products?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[620px] text-left text-sm">
                <thead className="bg-muted/50 text-xs text-muted-foreground"><tr><th className="px-5 py-3 font-medium">Product</th><th className="px-4 py-3 font-medium">SKU</th><th className="px-4 py-3 font-medium">Category</th><th className="px-4 py-3 text-right font-medium">Price</th><th className="px-5 py-3 text-right font-medium">Stock</th></tr></thead>
                <tbody>{products.map((product) => <tr key={product.id} className="border-t border-border"><td className="px-5 py-4"><p className="font-medium">{product.name}</p><p className="text-xs capitalize text-muted-foreground">{product.status}</p></td><td className="px-4 py-4 text-muted-foreground">{product.sku || "—"}</td><td className="px-4 py-4 text-muted-foreground">{product.category_name || "Uncategorised"}</td><td className="px-4 py-4 text-right tabular-nums">{Number(product.price).toFixed(2)}</td><td className="px-5 py-4 text-right tabular-nums">{product.stock}</td></tr>)}</tbody>
              </table>
            </div>
          ) : <div className="px-6 py-14 text-center"><Package className="mx-auto size-8 text-muted-foreground" /><h3 className="mt-3 font-semibold">No products yet</h3><p className="mt-1 text-sm text-muted-foreground">Add your first product to start building your catalogue.</p></div>}
        </section>

        <section className="h-fit rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2"><Plus className="size-4 text-primary" /><h2 className="font-semibold">Add a product</h2></div>
          <form action={createProduct} className="mt-5 space-y-4">
            <label className="block text-sm font-medium">Product name<input required maxLength={180} name="name" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" placeholder="e.g. Everyday backpack" /></label>
            <label className="block text-sm font-medium">SKU <span className="font-normal text-muted-foreground">(optional)</span><input name="sku" maxLength={80} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" placeholder="SKU-001" /></label>
            <label className="block text-sm font-medium">Category<input name="category_name" maxLength={80} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" placeholder="Accessories" /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium">Price<input required name="price" type="number" min="0" step="0.01" defaultValue="0" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" /></label>
              <label className="block text-sm font-medium">Cost<input required name="cost" type="number" min="0" step="0.01" defaultValue="0" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" /></label>
            </div>
            <label className="block text-sm font-medium">Description<textarea name="description" rows={3} className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm" /></label>
            <p className="text-xs leading-5 text-muted-foreground">New products start with zero stock. Use the inventory workflow when stock adjustments are connected.</p>
            <Button type="submit" className="w-full">Save product</Button>
          </form>
        </section>
      </div>
    </main>
  )
}
