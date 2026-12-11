"use client"

import { useState } from "react"
import Script from "next/script"

declare global {
  interface Window {
    Paddle?: {
      Environment: { set: (environment: "sandbox" | "production") => void }
      Initialize: (options: { token: string }) => void
      Checkout: { open: (options: { transactionId: string }) => void }
    }
  }
}

export function PaddleTransactionCheckout({ transactionId }: { transactionId: string }) {
  const [error, setError] = useState<string | null>(null)
  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN

  if (!token) {
    return <p role="alert" className="text-sm text-destructive">Secure checkout is not configured. Please contact support.</p>
  }

  return (
    <div className="mx-auto flex min-h-[70svh] max-w-lg flex-col items-center justify-center px-6 text-center">
      <Script
        src="https://cdn.paddle.com/paddle/v2/paddle.js"
        strategy="afterInteractive"
        onReady={() => {
          try {
            if (!window.Paddle) throw new Error("Paddle.js did not load.")
            window.Paddle.Environment.set("sandbox")
            window.Paddle.Initialize({ token })
            window.Paddle.Checkout.open({ transactionId })
          } catch (cause) {
            setError(cause instanceof Error ? cause.message : "Unable to open secure checkout.")
          }
        }}
        onError={() => setError("Paddle.js could not be loaded. Check your connection and try again.")}
      />
      <div className="space-y-3">
        <h1 className="font-heading text-2xl font-bold">Opening secure checkout…</h1>
        <p className="text-sm text-muted-foreground">Keep this page open while Paddle loads.</p>
        {error && (
          <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </div>
  )
}
