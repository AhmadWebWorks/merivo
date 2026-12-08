"use client"

import { useState } from "react"
import { Plus, Tags, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { EmptyState, Panel } from "@/components/dashboard/shared"
import { createCategory, deleteCategory } from "@/lib/actions"
import { formatCurrency } from "@/lib/format"
import type { CurrencyCode, Product } from "@/lib/types"

export function CategoriesPanel({
  categories,
  products,
  currency,
}: {
  categories: string[]
  products: Product[]
  currency: CurrencyCode
}) {
  const [name, setName] = useState("")
  const [error, setError] = useState<string | null>(null)

  function onAdd(e: React.FormEvent) {
    e.preventDefault()
    const result = createCategory(name)
    if (!result.ok) {
      setError(result.error)
      return
    }
    toast.success("Category created", { description: name.trim() })
    setName("")
    setError(null)
  }

  function onDelete(category: string) {
    const result = deleteCategory(category)
    if (!result.ok) toast.error("Category not deleted", { description: result.error })
    else toast.success("Category deleted", { description: category })
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <Panel title="Categories" description="Group products for filtering and reporting." className="lg:col-span-2">
        {categories.length === 0 ? (
          <EmptyState icon={Tags} title="No categories yet" description="Create your first category to start organising products." />
        ) : (
          <ul className="divide-y divide-border">
            {categories.map((c) => {
              const items = products.filter((p) => p.category === c)
              const value = items.reduce((s, p) => s + p.price * p.stock, 0)
              return (
                <li key={c} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <div className="min-w-0">
                    <p className="font-medium">{c}</p>
                    <p className="text-xs text-muted-foreground">
                      {items.length} product{items.length === 1 ? "" : "s"} · {formatCurrency(value, currency)} retail stock value
                    </p>
                  </div>
                  <Button variant="ghost" size="icon-sm" aria-label={`Delete ${c}`} onClick={() => onDelete(c)}>
                    <Trash2 />
                  </Button>
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
      <Panel title="New category" className="lg:self-start">
        <form onSubmit={onAdd} noValidate className="flex flex-col gap-3 p-5">
          <Label htmlFor="new-category">Category name</Label>
          <Input
            id="new-category"
            value={name}
            aria-invalid={!!error}
            onChange={(e) => {
              setName(e.target.value)
              setError(null)
            }}
            placeholder="e.g. Outdoor"
          />
          {error && (
            <p role="alert" className="text-xs font-medium text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" className="mt-1">
            <Plus data-icon="inline-start" />
            Add category
          </Button>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Categories with products assigned can&apos;t be deleted until those products are moved.
          </p>
        </form>
      </Panel>
    </div>
  )
}
