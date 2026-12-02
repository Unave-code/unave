/**
 * @vitest-environment node
 */
import { randomUUID } from 'node:crypto'

import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

import { recordCashOrder } from '../../src/collections/Orders/cash'
import { transitionCashOrder } from '../../src/collections/Orders/cashActions'
import type { PreparedCheckout } from '../../src/collections/Orders/checkout'
import { recordPaidOrder } from '../../src/collections/Orders/confirm'
import type { OrderIntent } from '../../src/collections/Orders/intent'
import { StockShortError } from '../../src/collections/Products/stockStore'
import config from '@/payload.config'
import type { Customer, Order, Product } from '@/payload-types'
import { ONE_TIME_DURATION } from '@/utilities/cart'
import { testAudienceId } from '../helpers/audience'
import { checkoutDelivery, createTestCustomer, createTestSubcategory, deleteQuietly } from '../helpers/orderFixtures'

vi.setConfig({ hookTimeout: 120_000, testTimeout: 60_000 })

/**
 * Orders lowering and restoring stock (spec 2026-12-02 product inventory): a
 * paid online order takes what is there and flags the rest, a cash order takes
 * all or nothing with its insert, and cancelling a cash order puts it back
 * once. Needs TEST_DATABASE_URL; without it the suite is skipped so it can
 * never touch the .env database.
 */

const mocks = vi.hoisted(() => ({ sendOrderMails: vi.fn() }))

vi.mock('../../src/collections/Orders/mail', () => ({
  sendOrderMails: mocks.sendOrderMails,
}))

const run = `it-order-stock-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const PRICE = 4900

describe.skipIf(!process.env.TEST_DATABASE_URL)('orders lower and restore stock', () => {
  let payload: Payload
  let audienceId: number
  let subcategoryId: number
  let customer: Customer
  let staffId: number
  const productIDs: number[] = []
  const orderIDs: number[] = []
  const customerIDs: number[] = []
  let n = 0

  beforeAll(async () => {
    payload = await getPayload({ config })
    audienceId = await testAudienceId(payload)
    subcategoryId = await createTestSubcategory(payload, run)
    const made = await createTestCustomer(payload, run)
    customerIDs.push(made.id)
    customer = { email: made.email, id: made.id } as Customer
    const user = await payload.create({
      collection: 'users',
      data: { email: `${run}@unave.test`, name: 'Kitchen staff', password: 'staff-pass-123', role: 'staff' } as never,
      overrideAccess: true,
    })
    staffId = Number(user.id)
  })

  beforeEach(() => {
    mocks.sendOrderMails.mockReset().mockResolvedValue(undefined)
  })

  afterAll(async () => {
    await deleteQuietly(payload, 'orders', orderIDs)
    await deleteQuietly(payload, 'customers', customerIDs)
    await deleteQuietly(payload, 'products', productIDs)
    await deleteQuietly(payload, 'subcategories', [subcategoryId])
    await payload.delete({ collection: 'users', id: staffId, overrideAccess: true }).catch(() => undefined)
  })

  const item = async (stock: number) => {
    const product = (await payload.create({
      collection: 'products',
      context: { disableRevalidate: true },
      data: {
        audience: audienceId,
        available: true,
        category: 'ready-to-eat',
        price: PRICE,
        slug: `${run}-${(n += 1)}`,
        stock,
        subcategory: subcategoryId,
        title: 'Ragi laddu',
        trackStock: true,
        type: 'one-time',
      } as never,
      depth: 0,
      overrideAccess: true,
    })) as Product
    productIDs.push(product.id)
    return product
  }

  const stockOf = async (id: number) =>
    ((await payload.findByID({ collection: 'products', depth: 0, id, overrideAccess: true })) as Product).stock

  const delivery: OrderIntent['delivery'] = {
    addressLine1: checkoutDelivery.line1,
    city: checkoutDelivery.city,
    foodPreference: checkoutDelivery.foodPreference,
    name: checkoutDelivery.name,
    phone: checkoutDelivery.phone,
    pincode: checkoutDelivery.pincode,
    state: checkoutDelivery.state,
  }

  /** A paid online order of `qty`, recorded as the return or the webhook would. */
  const payOnline = async (product: Product, qty: number, gatewayOrderId = `${run}-gw-${(n += 1)}`) => {
    const intent: OrderIntent = {
      customerId: String(customer.id),
      delivery,
      id: 0,
      items: [
        {
          days: 0,
          durationLabel: ONE_TIME_DURATION,
          product: product.id,
          productTitle: product.title,
          qty,
          unitPrice: PRICE,
        },
      ],
      total: PRICE * qty,
    }
    const result = await recordPaidOrder(payload, {
      gatewayOrderId,
      intent,
      paymentId: `pay_${gatewayOrderId}`,
      signature: null,
    })
    if (result.order) orderIDs.push(result.order.id)
    return { gatewayOrderId, result }
  }

  const checkoutFor = (product: Product, qty: number): PreparedCheckout => ({
    customer,
    delivery,
    items: [
      {
        days: 0,
        durationLabel: ONE_TIME_DURATION,
        productId: product.id,
        productRef: product.id,
        productTitle: product.title,
        qty,
        unitPrice: PRICE,
      },
    ],
    total: PRICE * qty,
  })

  const payCash = async (product: Product, qty: number, cashKey: string = randomUUID()) => {
    const result = await recordCashOrder(payload, checkoutFor(product, qty), cashKey)
    orderIDs.push(result.order.id)
    return result
  }

  const ordersWithKey = async (cashKey: string) =>
    (
      await payload.find({
        collection: 'orders',
        depth: 0,
        overrideAccess: true,
        where: { cashKey: { equals: cashKey } },
      })
    ).docs as Order[]

  describe('online', () => {
    it('lowers stock for a paid order', async () => {
      const product = await item(5)
      const { result } = await payOnline(product, 2)

      expect(result.recorded).toBe(true)
      expect(await stockOf(product.id)).toBe(3)
      expect(result.order?.stockShort ?? false).toBe(false)
      expect(result.order?.stockTakenItems).toEqual([{ productId: product.id, qty: 2, sizeLabel: null }])
    })

    it('lowers stock once when the same gateway order is recorded twice', async () => {
      const product = await item(5)
      const { gatewayOrderId } = await payOnline(product, 2)
      const again = await payOnline(product, 2, gatewayOrderId)

      expect(again.result.recorded).toBe(false)
      expect(await stockOf(product.id)).toBe(3)
    })

    it('writes the order and flags it when stock ran out mid-payment', async () => {
      const product = await item(1)
      const { result } = await payOnline(product, 2)

      expect(result.recorded).toBe(true)
      const order = (await payload.findByID({
        collection: 'orders',
        depth: 0,
        id: result.order!.id,
        overrideAccess: true,
      })) as Order
      expect(order.paymentState).toBe('paid')
      expect(order.stockShort).toBe(true)
      expect(order.stockShortNote).toBe(`${product.title} ×2`)
      expect(await stockOf(product.id)).toBe(1)
    })
  })

  describe('cash', () => {
    it('lowers stock with the order', async () => {
      const product = await item(5)
      const result = await payCash(product, 2)

      expect(result.recorded).toBe(true)
      expect(result.order.paymentState).toBe('cashDue')
      expect(result.order.stockTakenItems).toEqual([{ productId: product.id, qty: 2, sizeLabel: null }])
      expect(await stockOf(product.id)).toBe(3)
    })

    it('writes nothing and takes nothing when stock is short', async () => {
      const product = await item(1)
      const cashKey = randomUUID()

      await expect(recordCashOrder(payload, checkoutFor(product, 2), cashKey)).rejects.toBeInstanceOf(
        StockShortError,
      )
      expect(await ordersWithKey(cashKey)).toHaveLength(0)
      expect(await stockOf(product.id)).toBe(1)
    })

    it('lowers stock once when two submits share a key', async () => {
      const product = await item(5)
      const cashKey = randomUUID()
      const [a, b] = await Promise.all([payCash(product, 2, cashKey), payCash(product, 2, cashKey)])

      expect(b.order.id).toBe(a.order.id)
      expect([a.recorded, b.recorded].filter(Boolean)).toHaveLength(1)
      expect(await ordersWithKey(cashKey)).toHaveLength(1)
      expect(await stockOf(product.id)).toBe(3)
    })

    it('answers the same-key loser with the winner even when the winner took the last ones', async () => {
      const product = await item(3)
      const cashKey = randomUUID()
      const [a, b] = await Promise.all([payCash(product, 2, cashKey), payCash(product, 2, cashKey)])

      expect(b.order.id).toBe(a.order.id)
      expect([a.recorded, b.recorded].filter(Boolean)).toHaveLength(1)
      expect(await ordersWithKey(cashKey)).toHaveLength(1)
      expect(await stockOf(product.id)).toBe(1)
    })

    it('puts nothing back for a cash order that took no stock', async () => {
      const product = await item(5)
      const order = (await payload.create({
        collection: 'orders',
        data: {
          cashKey: randomUUID(),
          customer: customer.id,
          delivery,
          items: [
            { days: 0, durationLabel: ONE_TIME_DURATION, product: product.id, productTitle: product.title, qty: 2, unitPrice: PRICE },
          ],
          paymentState: 'cashDue',
          paymentType: 'cash',
          subtotal: PRICE * 2,
          total: PRICE * 2,
        },
        depth: 0,
        overrideAccess: true,
      })) as Order
      orderIDs.push(order.id)

      expect((await transitionCashOrder(payload, order.id, 'cancelled', staffId)).ok).toBe(true)
      expect(await stockOf(product.id)).toBe(5)
    })

    it('puts stock back when the order is cancelled', async () => {
      const product = await item(5)
      const { order } = await payCash(product, 2)
      expect(await stockOf(product.id)).toBe(3)

      expect((await transitionCashOrder(payload, order.id, 'cancelled', staffId)).ok).toBe(true)
      expect(await stockOf(product.id)).toBe(5)
    })

    it('puts stock back once when cancelled twice', async () => {
      const product = await item(5)
      const { order } = await payCash(product, 2)

      const results = await Promise.all([
        transitionCashOrder(payload, order.id, 'cancelled', staffId),
        transitionCashOrder(payload, order.id, 'cancelled', staffId),
      ])

      expect(results.filter((result) => result.ok)).toHaveLength(1)
      expect(await stockOf(product.id)).toBe(5)
    })

    it('does not put stock back for a collected order', async () => {
      const product = await item(5)
      const { order } = await payCash(product, 2)

      await transitionCashOrder(payload, order.id, 'collected', staffId)
      expect(await transitionCashOrder(payload, order.id, 'cancelled', staffId)).toEqual({ ok: false, status: 409 })
      expect(await stockOf(product.id)).toBe(3)
    })
  })
})
