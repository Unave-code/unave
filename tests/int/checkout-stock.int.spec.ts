/**
 * @vitest-environment node
 */
import { describe, expect, it, vi } from 'vitest'

import { BASKET_CHANGED, cartProblem, STOCK_SHORT, stockShortMessage } from '../../src/collections/Orders/checkout'
import type { ResolvedCartLine } from '../../src/utilities/cartLines'

/** The pre-payment stock check, through a mocked payload (no database). */

const payloadWith = (docs: unknown[], left: null | number) =>
  ({
    db: {
      drizzle: {
        execute: vi.fn().mockResolvedValue({ rows: left === null ? [] : [{ left }] }),
      },
    },
    find: vi.fn().mockResolvedValue({ docs }),
  }) as never

const item = { id: 7, slug: 'rice', stock: 2, title: 'Rice box', trackStock: true, type: 'one-time' }
const line = { productId: 7, productTitle: 'Rice box', qty: 3, size: null, type: 'one-time' as const }

describe('stockShortMessage', () => {
  it('names the item and what is left when a line asks for more', async () => {
    expect(await stockShortMessage(payloadWith([item], 2), [line])).toBe(
      'Only 2 of Rice box left. Lower the quantity to continue.',
    )
  })

  it('says out of stock at zero', async () => {
    expect(await stockShortMessage(payloadWith([item], 0), [line])).toBe(STOCK_SHORT('Rice box', 0))
    expect(STOCK_SHORT('Rice box', 0)).toBe('Rice box is out of stock. Remove it to continue.')
  })

  it('passes when stock covers the line', async () => {
    expect(await stockShortMessage(payloadWith([item], 5), [line])).toBeNull()
  })

  it('does not check an untracked product', async () => {
    const payload = payloadWith([{ ...item, trackStock: false }], null)

    expect(await stockShortMessage(payload, [line])).toBeNull()
  })

  it('never checks or loads for meal plans', async () => {
    const payload = payloadWith([], null)

    expect(await stockShortMessage(payload, [{ ...line, productId: null, type: 'plan' }])).toBeNull()
    expect((payload as unknown as { find: ReturnType<typeof vi.fn> }).find).not.toHaveBeenCalled()
  })

  it('names the combo item that is short', async () => {
    const combo = { id: 9, components: [{ product: item, size: null }], slug: 'c', title: 'Combo', type: 'combo' }
    const message = await stockShortMessage(payloadWith([combo], 2), [
      { productId: 9, productTitle: 'Combo', qty: 3, size: null, type: 'combo' },
    ])

    expect(message).toBe('Only 2 of Rice box left. Lower the quantity to continue.')
  })
})

describe('cartProblem (what checkout refuses a resolved cart with)', () => {
  const resolved = (over: Partial<ResolvedCartLine>): ResolvedCartLine =>
    ({
      addonIds: [],
      addons: [],
      basePrice: 4900,
      days: null,
      duration: 'One-time',
      key: 'k',
      lineTotal: 4900,
      price: 4900,
      productId: 7,
      productTitle: 'Rice box',
      qty: 1,
      reason: null,
      size: null,
      slug: 'rice',
      stale: false,
      stockLeft: null,
      type: 'one-time',
      ...over,
    }) as ResolvedCartLine

  it('names the item, not the generic changed message, when a line asks for more than is left', async () => {
    const line = resolved({ qty: 3, stockLeft: 2 })

    expect(await cartProblem(payloadWith([item], 2), { stale: [], usable: [line] })).toEqual({
      message: 'Only 2 of Rice box left. Lower the quantity to continue.',
      reason: 'stock-short',
    })
  })

  it('names a sold-out item rather than saying the cart changed', async () => {
    const soldOut = resolved({ reason: 'out-of-stock', stale: true, stockLeft: 0 })
    const other = resolved({ key: 'k2', productId: 8, productTitle: 'Dal tin' })

    expect(await cartProblem(payloadWith([{ ...item, stock: 0 }], 0), { stale: [soldOut], usable: [other] })).toEqual({
      message: 'Rice box is out of stock. Remove it to continue.',
      reason: 'stock-short',
    })
  })

  it('names a sold-out size of a sized item', async () => {
    const sizedItem = { ...item, sizes: [{ label: '500 g', price: 9000, stock: 0 }], stock: null }
    const soldOut = resolved({ reason: 'out-of-stock', size: '500 g', stale: true, stockLeft: 0 })

    expect(await cartProblem(payloadWith([sizedItem], 0), { stale: [soldOut], usable: [] })).toEqual({
      message: STOCK_SHORT('Rice box', 0),
      reason: 'stock-short',
    })
  })

  it('still names the line when the live count cannot be read', async () => {
    const payload = {
      db: { drizzle: { execute: vi.fn().mockRejectedValue(new Error('down')) } },
      find: vi.fn().mockResolvedValue({ docs: [item] }),
    } as never
    const soldOut = resolved({ reason: 'out-of-stock', stale: true, stockLeft: 0 })

    expect(await cartProblem(payload, { stale: [soldOut], usable: [] })).toEqual({
      message: STOCK_SHORT('Rice box', 0),
      reason: 'stock-short',
    })
  })

  it('keeps the general message when any stale line is stale for another reason', async () => {
    const soldOut = resolved({ reason: 'out-of-stock', stale: true, stockLeft: 0 })
    const paused = resolved({ key: 'k2', reason: 'paused', stale: true })

    expect(await cartProblem(payloadWith([item], 0), { stale: [soldOut, paused], usable: [] })).toEqual({
      message: BASKET_CHANGED,
    })
    expect(await cartProblem(payloadWith([], null), { stale: [], usable: [] })).toEqual({ message: BASKET_CHANGED })
  })

  it('passes a cart that stock covers', async () => {
    expect(await cartProblem(payloadWith([item], 5), { stale: [], usable: [resolved({ qty: 2, stockLeft: 5 })] })).toBeNull()
  })
})
