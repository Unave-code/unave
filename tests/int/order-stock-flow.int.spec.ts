/**
 * @vitest-environment node
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

/**
 * How orders move stock, through a mocked payload and stock store (no
 * database): the cash insert records exactly what it took, a same-key loser
 * answers with the winner's order rather than a shortage, cancelling puts back
 * exactly what the order recorded taking, and a paid online order records
 * what it took and what ran short, retrying that write once.
 */

const mocks = vi.hoisted(() => ({
  orderStockNeeds: vi.fn(),
  returnStock: vi.fn(),
  takeAllOrNothing: vi.fn(),
  takeStock: vi.fn(),
}))

vi.mock('../../src/collections/Products/stockStore', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/collections/Products/stockStore')>()),
  returnStock: mocks.returnStock,
  revalidateStock: vi.fn(),
  takeAllOrNothing: mocks.takeAllOrNothing,
  takeStock: mocks.takeStock,
  txExecutor: vi.fn().mockResolvedValue({ execute: vi.fn() }),
}))

vi.mock('../../src/collections/Orders/intent', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/collections/Orders/intent')>()),
  deleteCheckoutIntent: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('../../src/collections/Orders/mail', () => ({ sendOrderMails: vi.fn().mockResolvedValue(undefined) }))

vi.mock('../../src/collections/Orders/orderStock', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/collections/Orders/orderStock')>()),
  orderStockNeeds: mocks.orderStockNeeds,
}))

import { recordCashOrder } from '../../src/collections/Orders/cash'
import { transitionCashOrder } from '../../src/collections/Orders/cashActions'
import { recordPaidOrder } from '../../src/collections/Orders/confirm'
import type { OrderIntent } from '../../src/collections/Orders/intent'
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
  mocks.takeAllOrNothing.mockReset().mockResolvedValue({ ok: true, taken: [need] })
  mocks.takeStock.mockReset().mockResolvedValue({ short: [], taken: [need] })
})

const takenRow = { productId: 7, qty: 2, sizeLabel: null }

describe('recordCashOrder and stock', () => {
  it('records exactly what the order took, inside the transaction', async () => {
    const { create, db, payload } = cashPayload([[]])
    const result = await recordCashOrder(payload, checkout, 'key-1')

    expect(result.recorded).toBe(true)
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ stockTakenItems: [takenRow] }),
        req: { transactionID: 'tx-1' },
      }),
    )
    expect(db.commitTransaction).toHaveBeenCalledWith('tx-1')
  })

  it('records nothing for an order with nothing counted', async () => {
    mocks.orderStockNeeds.mockResolvedValue([])
    const { create, payload } = cashPayload([[]])
    await recordCashOrder(payload, checkout, 'key-2')

    expect(mocks.takeAllOrNothing).not.toHaveBeenCalled()
    expect(create.mock.calls[0]?.[0].data).not.toHaveProperty('stockTakenItems')
  })

  it('records only the needs that were lowered, not the skipped ones', async () => {
    const skipped = { productId: 8, qty: 1, sizeLabel: null, title: 'Untracked' }
    mocks.orderStockNeeds.mockResolvedValue([need, skipped])
    const { create, payload } = cashPayload([[]])
    await recordCashOrder(payload, checkout, 'key-5')

    expect(create.mock.calls[0]?.[0].data.stockTakenItems).toEqual([takenRow])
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

  it('puts back exactly what the order recorded taking, without a recount', async () => {
    const sized = { productId: 9, qty: 1, sizeLabel: '500 g' }
    const result = await transitionCashOrder(
      cancelPayload(true, { stockTakenItems: [takenRow, sized] }),
      5,
      'cancelled',
      1,
    )

    expect(result.ok).toBe(true)
    expect(mocks.orderStockNeeds).not.toHaveBeenCalled()
    expect(mocks.returnStock).toHaveBeenCalledWith(expect.anything(), [
      { ...takenRow, title: '' },
      { ...sized, title: '' },
    ])
  })

  it('puts nothing back for an order that recorded taking nothing', async () => {
    for (const stockTakenItems of [null, undefined, [], 'junk', [{ productId: 'x', qty: 2 }]]) {
      mocks.returnStock.mockClear()
      const result = await transitionCashOrder(cancelPayload(true, { stockTakenItems }), 5, 'cancelled', 1)

      expect(result.ok).toBe(true)
      expect(mocks.returnStock).not.toHaveBeenCalled()
    }
    expect(mocks.orderStockNeeds).not.toHaveBeenCalled()
  })

  it('puts nothing back when the order had already moved', async () => {
    const result = await transitionCashOrder(cancelPayload(false, { stockTakenItems: [takenRow] }), 5, 'cancelled', 1)

    expect(result).toEqual({ ok: false, status: 409 })
    expect(mocks.returnStock).not.toHaveBeenCalled()
  })

  it('puts nothing back when an order is collected', async () => {
    await transitionCashOrder(cancelPayload(true, { stockTakenItems: [takenRow] }), 5, 'collected', 1)

    expect(mocks.returnStock).not.toHaveBeenCalled()
  })
})

describe('a paid online order and stock', () => {
  const intent = {
    customerId: '3',
    delivery: checkout.delivery,
    id: 12,
    items: [{ days: 0, durationLabel: 'One-time', product: 7, productTitle: 'Rice box', qty: 2, unitPrice: 4900 }],
    total: 9800,
  } as unknown as OrderIntent

  const onlinePayload = (update: ReturnType<typeof vi.fn>) => {
    const logger = { error: vi.fn(), info: vi.fn(), warn: vi.fn() }
    const payload = {
      create: vi.fn().mockImplementation(async ({ data }) => ({ id: 51, ...data })),
      find: vi.fn().mockResolvedValue({ docs: [] }),
      logger,
      update,
    } as never
    return { logger, payload }
  }

  const pay = (payload: never) =>
    recordPaidOrder(payload, { gatewayOrderId: 'order_1', intent, paymentId: 'pay_1', signature: null })

  it('records what it took and what ran short', async () => {
    const short = { productId: 8, qty: 1, sizeLabel: '1 kg', title: 'Millet mix' }
    mocks.takeStock.mockResolvedValue({ short: [short], taken: [need] })
    const update = vi.fn().mockImplementation(async ({ data }) => ({ id: 51, ...data }))
    const { payload } = onlinePayload(update)

    const result = await pay(payload)

    expect(result.recorded).toBe(true)
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { stockShort: true, stockShortNote: 'Millet mix ×1 (1 kg)', stockTakenItems: [takenRow] },
        id: 51,
      }),
    )
  })

  it('retries the flag once when the first write fails', async () => {
    const update = vi
      .fn()
      .mockRejectedValueOnce(new Error('busy'))
      .mockImplementation(async ({ data }) => ({ id: 51, ...data }))
    const { logger, payload } = onlinePayload(update)

    const result = await pay(payload)

    expect(update).toHaveBeenCalledTimes(2)
    expect(result.order).toMatchObject({ stockTakenItems: [takenRow] })
    expect(logger.error).not.toHaveBeenCalled()
  })

  it('logs order_stock_flag_failed with the short lines when the retry fails too', async () => {
    const short = { productId: 8, qty: 1, sizeLabel: null, title: 'Millet mix' }
    mocks.takeStock.mockResolvedValue({ short: [short], taken: [] })
    const update = vi.fn().mockRejectedValue(new Error('down'))
    const { logger, payload } = onlinePayload(update)

    const result = await pay(payload)

    expect(result.recorded).toBe(true)
    expect(update).toHaveBeenCalledTimes(2)
    expect(logger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        msg: 'order_stock_flag_failed',
        order: 51,
        short: [{ product: 8, qty: 1, size: null }],
      }),
    )
  })
})
