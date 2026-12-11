"use client"

import Script from "next/script"

declare global {
  interface Window {
    Paddle?: {
      Environment: {
        set: (environment: "sandbox" | "production") => void
      }
      Initialize: (options: { token: string }) => void
      Checkout: {
        open: (options: { transactionId: string }) => void
      }
    }
  }
}

let initializedToken: string | null = null

export function PaddleCheckoutProvider() {
  const token = process.env.NEXT_PUBLIC_PADDLE_CLIENT_TOKEN

  if (!token) return null

  return (
    <Script
      src="https://cdn.paddle.com/paddle/v2/paddle.js"
      strategy="afterInteractive"
      onReady={() => {
        if (!window.Paddle || initializedToken === token) return

        window.Paddle.Environment.set("sandbox")
        window.Paddle.Initialize({ token })
        initializedToken = token
      }}
    />
  )
}
