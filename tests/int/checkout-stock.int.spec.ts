/**
 * @vitest-environment node
 */
import { describe, expect, it, vi } from 'vitest'

import { STOCK_SHORT, stockShortMessage } from '../../src/collections/Orders/checkout'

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
