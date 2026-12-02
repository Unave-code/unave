import { describe, expect, it } from 'vitest'

import { isProductSellable } from '@/utilities/combos'
import { stockMessage } from '@/utilities/stock'
import type { Product } from '@/payload-types'

const item = (stock: null | number | undefined) =>
  ({ available: true, stock, title: 'Ragi dosa mix', type: 'one-time' }) as unknown as Product

describe('product stock', () => {
  it('says nothing when stock is not counted', () => {
    expect(stockMessage(item(null))).toBeNull()
    expect(stockMessage(item(undefined))).toBeNull()
    expect(isProductSellable(item(null))).toBe(true)
  })

  it('shows the count, a low-stock nudge under 5, and out of stock at 0', () => {
    expect(stockMessage(item(12))).toBe('12 in stock')
    expect(stockMessage(item(5))).toBe('5 in stock')
    expect(stockMessage(item(4))).toBe('Only 4 left')
    expect(stockMessage(item(1))).toBe('Only 1 left')
    expect(stockMessage(item(0))).toBe('Out of stock')
  })

  it('stops a product at 0 from being sold', () => {
    expect(isProductSellable(item(0))).toBe(false)
    expect(isProductSellable(item(3))).toBe(true)
  })
})
