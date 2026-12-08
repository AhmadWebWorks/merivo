import { About } from "@/components/marketing/about"
import { Contact } from "@/components/marketing/contact"
import { Features } from "@/components/marketing/features"
import { Hero } from "@/components/marketing/hero"
import { ProductOverview } from "@/components/marketing/product-overview"
import { SiteHeader } from "@/components/marketing/site-header"
import { CallToAction, SiteFooter } from "@/components/marketing/site-footer"

export default function HomePage() {
  return (
    <>
      <SiteHeader />
      <main>
        <Hero />
        <Features />
        <ProductOverview />
        <About />
        <Contact />
        <CallToAction />
      </main>
      <SiteFooter />
    </>
  )
}
