import { planDealerCredits, quoteSubtotal, type QuoteLine } from './pricing.ts'

export const extras = ['top_7d', 'featured_7d', 'urgent_7d', 'auction_sheet'] as const
export type Extra = typeof extras[number]
export type Audience = 'private' | 'dealer' | 'buyer'
export interface PricePlan {
  audience: Audience
  cars: number
  renew: boolean
  addOns: Record<Extra, number>
  stock: number
  terms: number
  balance: number
  buyerSheet: boolean
}

export function readPlan(params: URLSearchParams): PricePlan {
  function integer(key: string, fallback: number, min: number, max: number) {
    const raw = params.get(key)
    if (!raw || !/^\d+$/.test(raw)) return fallback
    const value = Number(raw)
    return value >= min && value <= max ? value : fallback
  }
  const audience = params.get('for')
  const cars = integer('cars', 1, 1, 3)
  return {
    audience: audience === 'buyer' || audience === 'dealer' ? audience : 'private',
    cars, renew: params.get('renew') === '1',
    addOns: {
      top_7d: integer('top_7d', 0, 0, cars), featured_7d: integer('featured_7d', 0, 0, cars),
      urgent_7d: integer('urgent_7d', 0, 0, cars), auction_sheet: integer('auction_sheet', 0, 0, cars),
    },
    stock: integer('stock', 10, 1, 1000), terms: integer('terms', 1, 1, 6),
    balance: integer('balance', 0, 0, 6000), buyerSheet: params.get('sheet') === '1',
  }
}

export function sharePlan(plan: PricePlan, language: 'en' | 'bn') {
  const params = new URLSearchParams({ for: plan.audience, lang: language })
  if (plan.audience === 'private') {
    params.set('cars', String(plan.cars))
    if (plan.renew) params.set('renew', '1')
    for (const key of extras) if (plan.addOns[key]) params.set(key, String(plan.addOns[key]))
  } else if (plan.audience === 'dealer') {
    params.set('stock', String(plan.stock))
    params.set('terms', String(plan.terms))
    if (plan.balance) params.set('balance', String(plan.balance))
  } else if (plan.buyerSheet) params.set('sheet', '1')
  return params
}

export function priceEstimate(plan: PricePlan) {
  let lines: QuoteLine[] = []
  let credits
  if (plan.audience === 'private') {
    lines.push({ product: 'private_listing', quantity: plan.cars * (plan.renew ? 2 : 1) })
    for (const product of extras) {
      const quantity = Math.min(plan.cars, plan.addOns[product])
      if (quantity) lines.push({ product, quantity })
    }
  } else if (plan.audience === 'dealer') {
    credits = planDealerCredits(plan.stock * plan.terms, plan.balance)
    lines = credits.lines
  } else if (plan.buyerSheet) {
    lines.push({ product: 'auction_sheet', quantity: 1 })
  }
  return { lines, credits, total: quoteSubtotal(lines) }
}
