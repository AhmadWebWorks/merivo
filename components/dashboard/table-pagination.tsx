"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

export function usePagination<T>(items: T[], pageSize = 10, resetKey = "") {
  const [page, setPage] = useState(1)
  const [lastKey, setLastKey] = useState(resetKey)
  if (lastKey !== resetKey) {
    setLastKey(resetKey)
    setPage(1)
  }
  const pageCount = Math.max(1, Math.ceil(items.length / pageSize))
  const current = Math.min(page, pageCount)
  const start = (current - 1) * pageSize
  return {
    page: current,
    pageCount,
    setPage,
    total: items.length,
    start,
    end: Math.min(start + pageSize, items.length),
    pageItems: items.slice(start, start + pageSize),
  }
}

export function TablePagination({
  page,
  pageCount,
  setPage,
  total,
  start,
  end,
  noun,
}: ReturnType<typeof usePagination<unknown>> & { noun: string }) {
  if (total === 0) return null
  return (
    <div className="flex items-center justify-between gap-4 border-t border-border px-4 py-3 text-sm text-muted-foreground">
      <p>
        Showing <span className="font-medium text-foreground">{start + 1}–{end}</span> of{" "}
        <span className="font-medium text-foreground">{total}</span> {noun}
      </p>
      <div className="flex items-center gap-1">
        <Button variant="outline" size="icon-sm" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}>
          <ChevronLeft />
        </Button>
        <span className="px-2 tabular-nums">
          {page} / {pageCount}
        </span>
        <Button variant="outline" size="icon-sm" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage(page + 1)}>
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}
