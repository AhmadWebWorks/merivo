import Link from "next/link"
import { redirect } from "next/navigation"
import { ArrowLeft, Package, Plus } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { createProduct, updateProduct, deleteProduct } from "../actions"

export const dynamic = "force-dynamic"
export const metadata = { title: "Products · Merivo", robots: { index: false } }
type SearchParams = Promise<{ created?: string; updated?: string; deleted?: string; error?: string; status?: string; stock?: string }>

export default async function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams
  const supabase = await createClient()
  const { data: claimsResult } = await supabase.auth.getClaims()
  const claims = claimsResult?.claims
  const user = claims?.sub ? { id: claims.sub, email: typeof claims.email === "string" ? claims.email : "" } : null
  if (!user) redirect("/sign-in")
  const { data: membership } = await supabase.from("workspace_memberships").select("workspace_id,role").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle()
  if (!membership) redirect("/workspace?error=workspace")
  const canDelete = membership.role === "owner" || membership.role === "admin"
  const [{ data: products, error, count }, { data: workspace }, { data: subscription }] = await Promise.all([supabase.from("products")
    .select("id,name,sku,category_name,price,cost,stock,reorder_level,status,description,created_at", { count: "exact" })
    .eq("workspace_id", membership.workspace_id).order("created_at", { ascending: false }), supabase.from("workspaces").select("currency,settings").eq("id", membership.workspace_id).maybeSingle(), supabase.from("workspace_subscriptions").select("plan_key,status").eq("workspace_id", membership.workspace_id).maybeSingle()])
  const isPremium = subscription?.plan_key === "premium" && ["active", "trialing"].includes(subscription.status)
  const productLimit = isPremium ? 100 : 20
  const defaultReorderLevel = Number((workspace?.settings as any)?.preferences?.defaultReorderLevel ?? 5)
  const productCount = count ?? products?.length ?? 0
  const atProductLimit = productCount >= productLimit
  const statuses = ["all", "active", "draft", "archived"]
  const stockFilters = ["all", "healthy", "low", "out"]
  const selectedStatus = statuses.includes(params.status ?? "all") ? params.status ?? "all" : "all"
  const selectedStock = stockFilters.includes(params.stock ?? "all") ? params.stock ?? "all" : "all"
  const filteredProducts = (products ?? []).filter(product => (selectedStatus === "all" || product.status === selectedStatus) && (selectedStock === "all" || (selectedStock === "out" ? product.stock <= 0 : selectedStock === "low" ? product.stock > 0 && product.stock <= product.reorder_level : product.stock > product.reorder_level)))
  const money = (value: number) => new Intl.NumberFormat(undefined, { style: "currency", currency: workspace?.currency ?? "USD", maximumFractionDigits: 2 }).format(value)
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-primary">Workspace · Operations</p><h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">Products</h1><p className="mt-2 text-sm text-muted-foreground">Your secured product catalogue. Stock is managed separately through inventory.</p></div><Button asChild variant="outline"><Link href="/workspace"><ArrowLeft className="mr-2 size-4"/>Overview</Link></Button></div>
      {params.created && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">Product saved.</p>}
      {params.updated && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">Product updated.</p>}
      {params.deleted && <p role="status" className="mt-6 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">Product deleted.</p>}
      {params.error && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">{params.error === "validation" ? "Check the product details and numeric values." : params.error === "limit" ? `Your ${productLimit}-product plan limit has been reached.` : params.error === "permission" ? "Only workspace admins can delete products." : params.error === "delete" ? "This product may be used in existing records and cannot be deleted." : "Product could not be saved. Please check SKU uniqueness and try again."}</p>}
      {error && <p role="alert" className="mt-6 rounded-lg border border-destructive/30 p-3 text-sm text-destructive">Products could not be loaded.</p>}
      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <section className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4"><div><h2 className="font-semibold">Product catalogue</h2><p className="text-xs text-muted-foreground">{productCount} of {productLimit} products used · {isPremium ? "Premium" : "Free"}</p></div><Package className="size-5 text-muted-foreground"/></div>
          <form method="get" className="flex flex-wrap gap-2 border-b border-border bg-muted/20 px-5 py-3"><select name="status" defaultValue={selectedStatus} aria-label="Filter by product status" className="h-9 rounded-lg border border-input bg-background px-3 text-xs"><option value="all">All statuses</option><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></select><select name="stock" defaultValue={selectedStock} aria-label="Filter by stock health" className="h-9 rounded-lg border border-input bg-background px-3 text-xs"><option value="all">All stock levels</option><option value="healthy">Healthy</option><option value="low">Low stock</option><option value="out">Out of stock</option></select><Button type="submit" variant="outline" size="sm">Apply filters</Button></form>
          {filteredProducts.length ? <div className="divide-y divide-border">{filteredProducts.map(product=><article key={product.id} className="px-5 py-4">
            <div className="flex flex-wrap items-start justify-between gap-3"><div className="min-w-0"><p className="font-medium">{product.name}</p><p className="mt-1 text-xs text-muted-foreground">{product.sku || "No SKU"} · {product.category_name || "Uncategorised"} · Stock {product.stock} · Reorder at {product.reorder_level} · Added {new Date(product.created_at).toLocaleDateString()}</p></div><div className="text-right"><p className="font-semibold tabular-nums">{money(Number(product.price))}</p><p className="text-xs capitalize text-muted-foreground">{product.status}</p></div></div>
            <details className="mt-3"><summary className="w-fit cursor-pointer text-xs font-medium text-primary">Edit product details</summary>
              <form action={updateProduct} className="mt-4 grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="id" value={product.id}/>
                <label className="text-sm font-medium">Name<input required name="name" maxLength={180} defaultValue={product.name} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
                <label className="text-sm font-medium">SKU<input name="sku" maxLength={80} defaultValue={product.sku ?? ""} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
                <label className="text-sm font-medium">Category<input name="category_name" maxLength={80} defaultValue={product.category_name ?? ""} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
                <label className="text-sm font-medium">Status<select name="status" defaultValue={product.status} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"><option value="active">Active</option><option value="draft">Draft</option><option value="archived">Archived</option></select></label>
                <label className="text-sm font-medium">Price<input name="price" type="number" min="0" step="0.01" defaultValue={product.price} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
                <label className="text-sm font-medium">Cost<input name="cost" type="number" min="0" step="0.01" defaultValue={product.cost} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
                <label className="text-sm font-medium">Reorder level<input name="reorder_level" type="number" min="0" step="1" defaultValue={product.reorder_level} className="mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
                <label className="text-sm font-medium sm:col-span-2">Description<textarea name="description" rows={2} defaultValue={product.description ?? ""} className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"/></label>
                <div className="flex flex-wrap gap-2 sm:col-span-2"><Button type="submit" size="sm">Save changes</Button></div>
              </form>
              {canDelete && <form action={deleteProduct} className="mt-2"><input type="hidden" name="id" value={product.id}/><Button type="submit" size="sm" variant="destructive">Delete product</Button></form>}
            </details>
          </article>)}</div> : <div className="px-6 py-14 text-center"><Package className="mx-auto size-8 text-muted-foreground"/><h3 className="mt-3 font-semibold">No products yet</h3><p className="mt-1 text-sm text-muted-foreground">Add your first product to start building your catalogue.</p></div>}
        </section>
        <section id="create-product" className="h-fit scroll-mt-24 rounded-2xl border border-border bg-card p-5"><div className="flex items-center gap-2"><Plus className="size-4 text-primary"/><h2 className="font-semibold">Add a product</h2></div>
          <p className="mt-2 text-xs text-muted-foreground">{productCount} / {productLimit} products used on your {isPremium ? "Premium" : "Free"} plan.</p>
          {atProductLimit && <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm">You have reached your {productLimit}-product limit. {isPremium ? "Remove a product to add another." : "Upgrade to Premium for up to 100 products."}</p>}
          {!atProductLimit ? <form action={createProduct} className="mt-5 space-y-4">
            <label className="block text-sm font-medium">Product name<input required maxLength={180} name="name" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" placeholder="e.g. Everyday backpack"/></label>
            <label className="block text-sm font-medium">SKU <span className="font-normal text-muted-foreground">(optional)</span><input name="sku" maxLength={80} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" placeholder="SKU-001"/></label>
            <label className="block text-sm font-medium">Category<input name="category_name" maxLength={80} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm" placeholder="Accessories"/></label>
            <div className="grid grid-cols-2 gap-3"><label className="block text-sm font-medium">Price<input required name="price" type="number" min="0" step="0.01" defaultValue="0" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label><label className="block text-sm font-medium">Cost<input required name="cost" type="number" min="0" step="0.01" defaultValue="0" className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label></div>
            <label className="block text-sm font-medium">Reorder level<input name="reorder_level" type="number" min="0" max="100000" step="1" defaultValue={defaultReorderLevel} className="mt-1.5 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm"/></label>
            <label className="block text-sm font-medium">Description<textarea name="description" rows={3} className="mt-1.5 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm"/></label>
            <p className="text-xs leading-5 text-muted-foreground">New products start with zero stock. Use Inventory to add stock. SKU is optional and unique within your workspace when provided.</p>
            <Button type="submit" className="w-full">Save product</Button>
          </form> : <div className="mt-5 rounded-xl border border-border bg-muted/40 p-4"><p className="text-sm font-medium">Product limit reached</p><p className="mt-1 text-xs leading-5 text-muted-foreground">{isPremium ? "Remove an existing product to create another." : "Free includes 20 products. Upgrade to Premium for a 100-product limit."}</p>{!isPremium && <Button asChild size="sm" className="mt-3"><Link href="/workspace/billing">Explore Premium</Link></Button>}</div>}
        </section>
      </div>
    </main>
  )
}
