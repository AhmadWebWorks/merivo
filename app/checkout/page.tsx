import Link from "next/link"
import { redirect } from "next/navigation"
import { PaddleTransactionCheckout } from "@/components/billing/paddle-transaction-checkout"

export const dynamic = "force-dynamic"
export const metadata = { title: "Secure checkout · Merivo", robots: { index: false } }

type SearchParams = Promise<{ transaction_id?: string }>

export default async function CheckoutPage({ searchParams }: { searchParams: SearchParams }) {
  const { transaction_id: transactionId } = await searchParams
  if (!transactionId || !/^txn_[A-Za-z0-9]+$/.test(transactionId)) {
    redirect("/workspace/billing?error=checkout")
  }

  return (
    <main className="min-h-svh bg-background">
      <header className="border-b border-border px-6 py-4">
        <Link href="/workspace/billing" className="font-heading text-lg font-bold">Merivo</Link>
      </header>
      <PaddleTransactionCheckout transactionId={transactionId} />
    </main>
  )
}
