// Product hypotheses from PRD §21. These are demo values, not a live tariff.
// A real checkout must load approved prices, taxes and eligibility from the server.
export const priceHypothesesBdt = {
  private_listing: 300, // one car, 60 days
  top_7d: 300,
  featured_7d: 700,
  urgent_7d: 150,
  dealer_10: 2500,
  dealer_25: 5500, // retained for existing demo orders
  dealer_50: 10000,
  dealer_200: 30000,
  auction_sheet: 1200,
} as const

export type PricedProduct = keyof typeof priceHypothesesBdt

// Pack IDs are also used by the dealer portal. Existing orders keep their quoted price.
export const dealerPacks = [
  { id: 'ten', product: 'dealer_10', credits: 10 },
  { id: 'fifty', product: 'dealer_50', credits: 50 },
  { id: 'twohundred', product: 'dealer_200', credits: 200 },
] as const

export type QuoteLine = { product: PricedProduct; quantity: number }
export function quoteSubtotal(lines: QuoteLine[]) {
  return lines.reduce((total, line) => total + priceHypothesesBdt[line.product] * line.quantity, 0)
}

// Choose the lowest outlay that covers demand. At equal prices prefer fewer unused credits.
export function planDealerCredits(required: number, available: number) {
  if (![required, available].every(n => Number.isSafeInteger(n) && n >= 0 && n <= 6000))
    throw new RangeError('Expected 0–6000 credits')
  const deficit = Math.max(0, required - available)
  let lowestCost = Infinity
  let bought = 0
  let lines: QuoteLine[] = []
  for (let large = 0; large <= Math.ceil(deficit / 200); large++) {
    const remaining = Math.max(0, deficit - large * 200)
    for (let medium = 0; medium <= Math.ceil(remaining / 50); medium++) {
      const small = Math.ceil(Math.max(0, remaining - medium * 50) / 10)
      const credits = large * 200 + medium * 50 + small * 10
      const counts = [small, medium, large]
      const mix = dealerPacks.map((pack, i) => ({ product: pack.product, quantity: counts[i] }))
      const cost = quoteSubtotal(mix)
      if (cost < lowestCost || (cost === lowestCost && credits < bought)) {
        lowestCost = cost
        bought = credits
        lines = mix.filter(line => line.quantity > 0)
      }
    }
  }
  return { lines, bought, left: available + bought - required }
}
