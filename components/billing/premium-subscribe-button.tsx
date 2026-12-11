"use client"

import { useState, type MouseEvent } from "react"
import Script from "next/script"
import { Button } from "@/components/ui/button"
import { startPremiumCheckout } from "@/app/workspace/billing/actions"

declare global {
  interface Window {
    Paddle?: {
      Environment: { set: (environment: "sandbox" | "production") => void }
      Initialize: (options: { token: string }) => void
      Checkout: { open: (options: { transactionId: string }) => void }
    }
  }
}

let paddleInitializedFor: string | null = null

export function PremiumSubscribeButton() {
  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN
  const [sdkReady, setSdkReady] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function initializePaddle() {
    if (!token || !window.Paddle) {
      setError("Secure checkout is unavailable. Please try again.")
      return
    }
    try {
      if (paddleInitializedFor !== token) {
        window.Paddle.Environment.set("sandbox")
        window.Paddle.Initialize({ token })
        paddleInitializedFor = token
      }
      setSdkReady(true)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Paddle could not initialize.")
    }
  }

  async function handleSubscribe(event: MouseEvent<HTMLButtonElement>) {
    // This is a real button (not a link), but explicitly cancel any browser/form navigation
    // before starting the asynchronous transaction request.
    event.preventDefault()
    event.stopPropagation()
    if (!window.Paddle || !sdkReady || busy) return
    setBusy(true)
    setError(null)
    try {
      const result = await startPremiumCheckout()
      if ("error" in result) {
        setError(result.error)
        return
      }
      // Open the Paddle overlay after the server returns the transaction ID.
      // No location change or payment-link redirect is used in this click path.
      window.Paddle.Checkout.open({ transactionId: result.transactionId })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Checkout could not be started.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mt-6">
      <Script
        src="https://cdn.paddle.com/paddle/v2/paddle.js"
        strategy="afterInteractive"
        onReady={initializePaddle}
        onError={() => setError("Paddle.js could not be loaded. Please refresh and try again.")}
      />
      <Button type="button" className="w-full" disabled={!sdkReady || busy || !token} onClick={handleSubscribe}>
        {busy ? "Preparing secure checkout…" : !sdkReady ? "Loading secure checkout…" : "Continue to secure checkout"}
      </Button>
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
    </div>
  )
}
