import { describe, expect, it } from 'vitest'

import { isProductSellable } from '@/utilities/combos'
import {
  allSizesOut,
  comboStockLeft,
  isLowStock,
  itemStockLeft,
  stockMessage,
  stockNeeds,
} from '@/utilities/stock'
import type { Product } from '@/payload-types'

const make = (over: Record<string, unknown>) =>
  ({ available: true, title: 'Item', type: 'one-time', ...over }) as unknown as Product

const single = (stock: null | number | undefined, trackStock = true) =>
  make({ id: 1, stock, trackStock })

describe('stock messages', () => {
  it('words the count', () => {
    expect(stockMessage(12, 5)).toBe('12 in stock')
    expect(stockMessage(5, 5)).toBe('5 in stock')
    expect(stockMessage(4, 5)).toBe('Only 4 left')
    expect(stockMessage(1, 5)).toBe('Only 1 left')
    expect(stockMessage(0, 5)).toBe('Out of stock')
    expect(stockMessage(null, 5)).toBeNull()
    expect(isLowStock(4, 5)).toBe(true)
    expect(isLowStock(5, 5)).toBe(false)
    expect(isLowStock(0, 5)).toBe(false)
  })
})

describe('itemStockLeft', () => {
  it('is null when untracked, a plan or a combo', () => {
    expect(itemStockLeft(single(0, false))).toBeNull()
    expect(itemStockLeft(make({ stock: 0, trackStock: true, type: 'plan' }))).toBeNull()
    expect(itemStockLeft(make({ stock: 0, trackStock: true, type: 'combo' }))).toBeNull()
  })

  it('reads product stock when unsized, ignoring sizes', () => {
    expect(itemStockLeft(single(7))).toBe(7)
    expect(itemStockLeft(make({ stock: 7, trackStock: true, sizes: [{ label: ' ', stock: 1 }] }))).toBe(7)
  })

  it('reads the named size when sized, ignoring product stock', () => {
    const sized = make({
      sizes: [{ label: '500 g', stock: 3 }, { label: '1 kg', stock: 0 }],
      stock: 99,
      trackStock: true,
    })
    expect(itemStockLeft(sized, '500 G')).toBe(3)
    expect(itemStockLeft(sized, '1 kg')).toBe(0)
    expect(itemStockLeft(sized)).toBeNull()
    expect(itemStockLeft(sized, '2 kg')).toBeNull()
    expect(allSizesOut(sized)).toBe(false)
    expect(allSizesOut({ ...sized, sizes: [{ label: 'a', stock: 0 }] } as Product)).toBe(true)
  })
})

describe('isProductSellable with stock', () => {
  it('sells untracked products at stock 0', () => {
    expect(isProductSellable(single(0, false))).toBe(true)
  })

  it('stops a tracked unsized product at 0', () => {
    expect(isProductSellable(single(0))).toBe(false)
    expect(isProductSellable(single(3))).toBe(true)
  })

  it('sells a sized product while any size has stock', () => {
    const sizes = (a: number, b: number) =>
      make({ sizes: [{ label: 'S', stock: a }, { label: 'L', stock: b }], trackStock: true })
    expect(isProductSellable(sizes(0, 2))).toBe(true)
    expect(isProductSellable(sizes(0, 0))).toBe(false)
  })

  it('stops a combo with a tracked item at 0, not one with an unsized-row sized item', () => {
    const combo = (item: Product, size?: string) =>
      make({
        components: [{ product: item, productTitleSnapshot: 'x', size }],
        type: 'combo',
      })
    expect(isProductSellable(combo(single(0)))).toBe(false)
    const sized = make({ id: 2, sizes: [{ label: 'S', stock: 0 }], trackStock: true })
    expect(comboStockLeft(combo(sized))).toBeNull()
    expect(isProductSellable(combo(sized))).toBe(true)
    expect(isProductSellable(combo(sized, 'S'))).toBe(false)
  })

  it('never stops a plan, even with components at 0', () => {
    expect(
      isProductSellable(make({ components: [{ product: single(0) }], type: 'plan' })),
    ).toBe(true)
  })
})

describe('stockNeeds', () => {
  const A = make({ id: 1, stock: 10, title: 'A', trackStock: true })
  const B = make({ id: 2, sizes: [{ label: '500 g', stock: 4 }], title: 'B', trackStock: true })
  const combo = make({
    components: [{ product: 1 }, { product: B, size: '500 g' }],
    id: 3,
    title: 'Combo',
    type: 'combo',
  })
  const products = new Map<number, Product>([[1, A], [2, B], [3, combo]])

  it('sums items across lines and expands combos', () => {
    expect(
      stockNeeds(
        [
          { productId: 1, productTitle: 'A', qty: 2, type: 'one-time' },
          { productId: 3, productTitle: 'Combo', qty: 1, type: 'combo' },
        ],
        products,
      ),
    ).toEqual([
      { productId: 1, qty: 3, sizeLabel: null, title: 'A' },
      { productId: 2, qty: 1, sizeLabel: '500 g', title: 'B' },
    ])
  })

  it('skips plans and untracked items', () => {
    const plan = make({ id: 4, trackStock: true, stock: 1, type: 'plan' })
    expect(
      stockNeeds([{ productId: 4, productTitle: 'P', qty: 1, type: 'plan' }], new Map([[4, plan]])),
    ).toEqual([])
    expect(
      stockNeeds(
        [{ productId: 1, productTitle: 'A', qty: 1, type: 'one-time' }],
        new Map([[1, single(5, false)]]),
      ),
    ).toEqual([])
  })
})
