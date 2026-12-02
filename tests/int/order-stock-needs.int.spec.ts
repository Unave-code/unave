/**
 * @vitest-environment node
 */
import { describe, expect, it, vi } from 'vitest'

import { orderStockNeeds, stockShortNote } from '../../src/collections/Orders/orderStock'

/** What an order takes off the shelf, read through a mocked payload (no database). */

const payloadWith = (docs: unknown[]) => {
  const find = vi.fn().mockResolvedValue({ docs })
  return { find, payload: { find } as never }
}

const rice = { id: 7, sizes: [], stock: 5, title: 'Rice box', trackStock: true, type: 'one-time' }
const shirt = {
  id: 8,
  sizes: [
    { label: 'Small', price: 100, stock: 3 },
    { label: 'Large', price: 120, stock: 4 },
  ],
  title: 'Tiffin bag',
  trackStock: true,
  type: 'one-time',
}

describe('orderStockNeeds', () => {
  it('reads an order line by its product link and quantity', async () => {
    const { find, payload } = payloadWith([rice])
    const needs = await orderStockNeeds(payload, [
      { durationLabel: 'One-time', product: 7, productTitle: 'Rice box', qty: 2 },
    ])

    expect(needs).toEqual([{ productId: 7, qty: 2, sizeLabel: null, title: 'Rice box' }])
    expect(find).toHaveBeenCalledWith(
      expect.objectContaining({ collection: 'products', depth: 1, where: { id: { in: [7] } } }),
    )
  })

  it('takes the size from durationLabel for a sized item', async () => {
    const { payload } = payloadWith([shirt])
    const needs = await orderStockNeeds(payload, [
      { durationLabel: 'large', product: { id: 8 }, productTitle: 'Tiffin bag', qty: 1 },
    ])

    expect(needs).toEqual([{ productId: 8, qty: 1, sizeLabel: 'large', title: 'Tiffin bag' }])
  })

  it('accepts the stored snapshot shape (productRef / productId)', async () => {
    const { payload } = payloadWith([rice])
    const needs = await orderStockNeeds(payload, [
      { durationLabel: 'One-time', productId: 7, productRef: 7, productTitle: 'Rice box', qty: 3 },
    ])

    expect(needs).toEqual([{ productId: 7, qty: 3, sizeLabel: null, title: 'Rice box' }])
  })

  it('reads a combo through its populated items and their sizes', async () => {
    const combo = {
      components: [
        { product: rice, size: null },
        { product: shirt, size: 'Small' },
      ],
      id: 9,
      title: 'Lunch combo',
      type: 'combo',
    }
    const { payload } = payloadWith([combo])
    const needs = await orderStockNeeds(payload, [
      { durationLabel: 'One-time', product: 9, productTitle: 'Lunch combo', qty: 2 },
    ])

    expect(needs).toEqual([
      { productId: 7, qty: 2, sizeLabel: null, title: 'Rice box' },
      { productId: 8, qty: 2, sizeLabel: 'Small', title: 'Tiffin bag' },
    ])
  })

  it('leaves out plans, untracked items and lines with no product', async () => {
    const plan = { components: [{ product: rice, size: null }], id: 10, title: 'Plan', type: 'plan' }
    const loose = { ...rice, id: 11, trackStock: false }
    const { payload } = payloadWith([plan, loose])
    const needs = await orderStockNeeds(payload, [
      { durationLabel: 'One week', product: 10, productTitle: 'Plan', qty: 1 },
      { durationLabel: 'One-time', product: 11, productTitle: 'Loose', qty: 1 },
      { durationLabel: 'Built plan', product: null, productTitle: 'Built plan', qty: 1 },
    ])

    expect(needs).toEqual([])
  })

  it('loads nothing when no line names a product', async () => {
    const { find, payload } = payloadWith([])

    expect(await orderStockNeeds(payload, [{ product: null, productTitle: 'Built plan', qty: 1 }])).toEqual([])
    expect(await orderStockNeeds(payload, null)).toEqual([])
    expect(find).not.toHaveBeenCalled()
  })

  it('ignores a product that no longer exists', async () => {
    const { payload } = payloadWith([])

    expect(await orderStockNeeds(payload, [{ product: 99, productTitle: 'Gone', qty: 1 }])).toEqual([])
  })
})

describe('stockShortNote', () => {
  it('writes one line per short need, the size in brackets when sized', () => {
    expect(
      stockShortNote([
        { productId: 7, qty: 2, sizeLabel: null, title: 'Rice box' },
        { productId: 8, qty: 1, sizeLabel: 'Large', title: 'Tiffin bag' },
      ]),
    ).toBe('Rice box ×2\nTiffin bag ×1 (Large)')
  })
})
