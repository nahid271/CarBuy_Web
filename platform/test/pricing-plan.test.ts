import assert from 'node:assert/strict'
import test from 'node:test'
import { priceEstimate, readPlan, sharePlan } from '../../shared/pricing-plan.ts'
import { planDealerCredits, quoteSubtotal } from '../../shared/pricing.ts'

const plan = (query: string) => readPlan(new URLSearchParams(query))

test('single-car extras are itemised once when three private cars renew', () => {
  const input = plan('cars=3&renew=1&top_7d=1&auction_sheet=2')
  const estimate = priceEstimate(input)
  assert.equal(estimate.total, 4500)
  assert.deepEqual(estimate.lines.map(l => l.quantity), [6, 1, 2])
  assert.deepEqual(readPlan(sharePlan(input, 'bn')), input)
})

test('dealer pack costs include unused credits, and previously granted credits reduce the purchase', () => {
  const example = (needed: number, held: number) => {
    const q = planDealerCredits(needed, held)
    return [quoteSubtotal(q.lines), q.bought, q.left]
  }
  assert.deepEqual(example(48, 0), [10000, 50, 2])
  assert.deepEqual(example(48, 38), [2500, 10, 0])
  assert.deepEqual(example(48, 50), [0, 0, 2])
  assert.deepEqual(example(60, 0), [12500, 60, 0])
  assert.deepEqual(example(40, 0), [10000, 40, 0]) // Same cost as 50 credits; avoid unused stock.
  assert.deepEqual(example(180, 0), [30000, 200, 20]) // A larger pack can cost less.
  assert.deepEqual(example(6000, 0), [900000, 6000, 0])
  const input = plan('for=dealer&stock=24&terms=2&balance=38')
  assert.deepEqual(readPlan(sharePlan(input, 'bn')), input)
  assert.equal(priceEstimate(input).total, 2500)
})

test('shared quotes validate counts, ignore supplied prices, and keep free browsing independent of seller fees', () => {
  assert.equal(priceEstimate(plan('for=buyer&cars=3&top_7d=2')).total, 0)
  assert.equal(priceEstimate(plan('for=buyer&sheet=1&total=1')).total, 1200)
  assert.equal(priceEstimate(plan('for=admin&cars=-1&featured_7d=80')).total, 300)
  assert.equal(plan('for=dealer&stock=9999999999999999999&balance=NaN').stock, 10)
})
