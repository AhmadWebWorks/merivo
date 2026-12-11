"use client"

export function PrintReceiptButton() {
  return <button type="button" onClick={() => window.print()} className="no-print inline-flex h-10 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm hover:bg-primary/90">Print receipt</button>
}
