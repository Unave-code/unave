/**
 * @vitest-environment node
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * How cash orders move stock, through a mocked payload and stock store (no
 * database): the cash insert records that stock was taken, a same-key loser
 * answers with the winner's order rather than a shortage, and cancelling puts
 * stock back only for an order that took it.
 */

const mocks = vi.hoisted(() => ({
  orderStockNeeds: vi.fn(),
  returnStock: vi.fn(),
  takeAllOrNothing: vi.fn(),
}))

vi.mock('../../src/collections/Products/stockStore', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/collections/Products/stockStore')>()),
  returnStock: mocks.returnStock,
  revalidateStock: vi.fn(),
  takeAllOrNothing: mocks.takeAllOrNothing,
  txExecutor: vi.fn().mockResolvedValue({ execute: vi.fn() }),
}))

vi.mock('../../src/collections/Orders/orderStock', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/collections/Orders/orderStock')>()),
  orderStockNeeds: mocks.orderStockNeeds,
}))

import { recordCashOrder } from '../../src/collections/Orders/cash'
import { transitionCashOrder } from '../../src/collections/Orders/cashActions'
import type { PreparedCheckout } from '../../src/collections/Orders/checkout'
import { StockShortError } from '../../src/collections/Products/stockStore'

const need = { productId: 7, qty: 2, sizeLabel: null, title: 'Rice box' }

const checkout = {
  customer: { id: 3 },
  delivery: {
    addressLine1: '12 Test Road',
    city: 'Pune',
    foodPreference: 'none',
    name: 'Asha Kale',
    phone: '9876543210',
    pincode: '411001',
    state: 'Maharashtra',
  },
  items: [
    { days: 0, durationLabel: 'One-time', productId: 7, productRef: 7, productTitle: 'Rice box', qty: 2, unitPrice: 4900 },
  ],
  total: 9800,
} as unknown as PreparedCheckout

const cashPayload = (orderFinds: unknown[][]) => {
  const find = vi.fn()
  for (const docs of orderFinds) find.mockResolvedValueOnce({ docs })
  const db = {
    beginTransaction: vi.fn().mockResolvedValue('tx-1'),
    commitTransaction: vi.fn().mockResolvedValue(undefined),
    rollbackTransaction: vi.fn().mockResolvedValue(undefined),
  }
  const create = vi.fn().mockImplementation(async ({ data }) => ({ id: 41, ...data }))
  return { create, db, payload: { create, db, find } as never }
}

beforeEach(() => {
  mocks.orderStockNeeds.mockReset().mockResolvedValue([need])
  mocks.returnStock.mockReset().mockResolvedValue(undefined)
  mocks.takeAllOrNothing.mockReset().mockResolvedValue({ ok: true })
})

describe('recordCashOrder and stock', () => {
  it('marks the order as having taken stock, inside the transaction', async () => {
    const { create, db, payload } = cashPayload([[]])
    const result = await recordCashOrder(payload, checkout, 'key-1')

    expect(result.recorded).toBe(true)
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ stockTaken: true }),
        req: { transactionID: 'tx-1' },
      }),
    )
    expect(db.commitTransaction).toHaveBeenCalledWith('tx-1')
  })

  it('does not mark an order with nothing counted', async () => {
    mocks.orderStockNeeds.mockResolvedValue([])
    const { create, payload } = cashPayload([[]])
    await recordCashOrder(payload, checkout, 'key-2')

    expect(mocks.takeAllOrNothing).not.toHaveBeenCalled()
    expect(create).toHaveBeenCalledWith(expect.objectContaining({ data: expect.objectContaining({ stockTaken: false }) }))
  })

  it('answers a same-key loser with the winner when the winner took the last ones', async () => {
    mocks.takeAllOrNothing.mockRejectedValue(new StockShortError([need]))
    const winner = { customer: 3, id: 40 }
    const { create, db, payload } = cashPayload([[], [winner]])

    expect(await recordCashOrder(payload, checkout, 'key-3')).toEqual({ order: winner, recorded: false })
    expect(db.rollbackTransaction).toHaveBeenCalledWith('tx-1')
    expect(create).not.toHaveBeenCalled()
  })

  it('throws the shortage when no order holds the key', async () => {
    mocks.takeAllOrNothing.mockRejectedValue(new StockShortError([need]))
    const { db, payload } = cashPayload([[], []])

    await expect(recordCashOrder(payload, checkout, 'key-4')).rejects.toBeInstanceOf(StockShortError)
    expect(db.rollbackTransaction).toHaveBeenCalledWith('tx-1')
  })
})

describe('cancelling a cash order', () => {
  const cancelPayload = (moved: boolean, order: Record<string, unknown>) =>
    ({
      db: { drizzle: { execute: vi.fn().mockResolvedValue({ rows: moved ? [{ id: 5 }] : [] }) } },
      findByID: vi.fn().mockResolvedValue({ id: 5, items: [{ product: 7, productTitle: 'Rice box', qty: 2 }], ...order }),
      logger: { error: vi.fn(), info: vi.fn() },
    }) as never

  it('puts stock back for an order that took it', async () => {
    const result = await transitionCashOrder(cancelPayload(true, { stockTaken: true }), 5, 'cancelled', 1)

    expect(result.ok).toBe(true)
    expect(mocks.returnStock).toHaveBeenCalledWith(expect.anything(), [need])
  })

  it('puts nothing back for an order placed before stock was taken', async () => {
    const result = await transitionCashOrder(cancelPayload(true, { stockTaken: false }), 5, 'cancelled', 1)

    expect(result.ok).toBe(true)
    expect(mocks.orderStockNeeds).not.toHaveBeenCalled()
    expect(mocks.returnStock).not.toHaveBeenCalled()
  })

  it('puts nothing back when the order had already moved', async () => {
    const result = await transitionCashOrder(cancelPayload(false, { stockTaken: true }), 5, 'cancelled', 1)

    expect(result).toEqual({ ok: false, status: 409 })
    expect(mocks.returnStock).not.toHaveBeenCalled()
  })

  it('puts nothing back when an order is collected', async () => {
    await transitionCashOrder(cancelPayload(true, { stockTaken: true }), 5, 'collected', 1)

    expect(mocks.returnStock).not.toHaveBeenCalled()
  })
})
