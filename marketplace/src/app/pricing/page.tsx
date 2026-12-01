import type { Metadata } from "next"
import { SiteHeader } from "@/components/home/site-header"
import { SiteFooter } from "@/components/home/site-footer"
import { PricingContent } from "@/components/pricing-content"

export const metadata: Metadata = {
  title: "Marketplace pricing | CarBuy",
  description: "Estimate private listing fees, dealer credit packs and auction-sheet checks in Bangladesh. Compare proposed prices in taka.",
}

export default function PricingPage() {
  return <><SiteHeader /><PricingContent /><SiteFooter /></>
}
