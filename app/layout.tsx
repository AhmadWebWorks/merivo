import type { Metadata, Viewport } from "next"
import { Inter, Manrope } from "next/font/google"
import { PaddleCheckoutProvider } from "@/components/billing/paddle-checkout-provider"
import { ThemeProvider } from "@/components/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { TooltipProvider } from "@/components/ui/tooltip"
import "./globals.css"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })
const manrope = Manrope({ subsets: ["latin"], variable: "--font-manrope" })

const brandTitle = "Merivo — Business, in control."
const brandDescription =
  "A connected business workspace for products, inventory, orders, customers and insights."

export const metadata: Metadata = {
  title: {
    default: brandTitle,
    template: "%s · Merivo",
  },
  description: brandDescription,
  applicationName: "Merivo",
  appleWebApp: {
    capable: true,
    title: "Merivo",
    statusBarStyle: "black-translucent",
  },
  openGraph: {
    type: "website",
    siteName: "Merivo",
    title: brandTitle,
    description: brandDescription,
  },
  twitter: {
    card: "summary",
    title: brandTitle,
    description: brandDescription,
  },
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f7fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0f24" },
  ],
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${manrope.variable} bg-background antialiased`}
    >
      <body className="min-h-svh">
        <PaddleCheckoutProvider />
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <TooltipProvider>
            {children}
            <Toaster
              position="bottom-right"
              richColors
              closeButton
              toastOptions={{ classNames: { toast: "cn-toast font-sans" } }}
            />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
