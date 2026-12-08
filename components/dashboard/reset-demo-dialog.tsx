"use client"

import { toast } from "sonner"
import { resetDemoData } from "@/lib/actions"
import { ConfirmDialog } from "./confirm-dialog"

export function ResetDemoDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Reset demo data?"
      description="All products, orders, customers and settings will return to the original sample data. Changes you made in this browser will be lost."
      confirmLabel="Reset data"
      destructive
      onConfirm={() => {
        resetDemoData()
        toast.success("Demo data reset", { description: "The workspace is back to its original sample data." })
      }}
    />
  )
}
