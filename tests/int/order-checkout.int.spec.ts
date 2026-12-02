/**
 * @vitest-environment node
 */
import { getPayload, type Payload } from 'payload'

import type { Product } from '@/payload-types'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import { prepareCheckout } from '../../src/collections/Orders/checkout'
import config from '@/payload.config'
import { testAudienceId } from '../helpers/audience'
import {
  checkoutDelivery,
  createTestCustomer,
  createTestProduct,
  createTestSubcategory,
  deleteQuietly,
  endpointRequest,
  stubGlobals,
} from '../helpers/orderFixtures'
import { sweepRun } from '../helpers/sweepRun'

vi.setConfig({ hookTimeout: 120_000, testTimeout: 60_000 })

/** The checks both order endpoints run before anything is written. */

let payload: Payload
let refs: { audienceId: number; subcategoryId: number }

const run = `it-checkout-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
const customerIDs: number[] = []

beforeAll(async () => {
  payload = await getPayload({ config })
  refs = {
    audienceId: await testAudienceId(payload),
    subcategoryId: await createTestSubcategory(payload, run),
  }
})

afterAll(async () => {
  await deleteQuietly(payload, 'customers', customerIDs)
  await sweepRun(payload, run)
})

const signedIn = async () => {
  const customer = await createTestCustomer(payload, run)
  customerIDs.push(customer.id)
  return customer
}

describe('prepareCheckout', () => {
  it('refuses a signed-out request with 401', async () => {
    const product = await createTestProduct(payload, run, refs)
    const result = await prepareCheckout(
      endpointRequest(payload, { delivery: checkoutDelivery }, { cart: [product] }),
    )

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.response.status).toBe(401)
  })

  it('refuses an unserved pincode with reason pincode-not-served', async () => {
    const customer = await signedIn()
    const product = await createTestProduct(payload, run, refs)
    const spy = stubGlobals(payload, { deliveryAreas: { enforce: true, pincodes: '411005' } })

    try {
      const result = await prepareCheckout(
        endpointRequest(payload, { delivery: checkoutDelivery }, { cart: [product], token: customer.token }),
      )

      expect(result.ok).toBe(false)
      if (!result.ok) {
        expect(result.response.status).toBe(422)
        expect(((await result.response.json()) as { reason?: string }).reason).toBe('pincode-not-served')
      }
    } finally {
      spy.mockRestore()
    }
  })

  it('prices lines from the cookie', async () => {
    const customer = await signedIn()
    const product = await createTestProduct(payload, run, refs)
    const result = await prepareCheckout(
      endpointRequest(
        payload,
        // A price in the body is ignored: only the cookie and the live product count.
        { delivery: checkoutDelivery, note: 'Gate code 4', total: 1 },
        { cart: [product], token: customer.token },
      ),
    )

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.checkout.total).toBe(150000)
      expect(result.checkout.customer.id).toBe(customer.id)
      expect(result.checkout.items).toHaveLength(1)
      expect(result.checkout.delivery.addressLine1).toBe('12 Test Road')
      expect(result.checkout.delivery.note).toBe('Gate code 4')
    }
  })

  it('refuses a line that asks for more than is left with reason stock-short', async () => {
    const customer = await signedIn()
    const product = (await payload.create({
      collection: 'products',
      context: { disableRevalidate: true },
      data: {
        audience: refs.audienceId,
        available: true,
        category: 'ready-to-eat',
        price: 5000,
        slug: `${run}-stock-${Math.random().toString(36).slice(2, 8)}`,
        stock: 2,
        subcategory: refs.subcategoryId,
        title: 'Counted box',
        trackStock: true,
        type: 'one-time' as const,
      },
      depth: 0,
      overrideAccess: true,
    })) as Product
    const request = endpointRequest(
      payload,
      { delivery: checkoutDelivery },
      { cart: [product], qty: 3, token: customer.token },
    )
    const result = await prepareCheckout(request)

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.response.status).toBe(422)
      const body = (await result.response.json()) as { message: string; reason?: string }
      expect(body.reason).toBe('stock-short')
      expect(body.message).toBe('Only 2 of Counted box left. Lower the quantity to continue.')
    }
  })

  it('names a sold-out item with reason stock-short rather than saying the cart changed', async () => {
    const customer = await signedIn()
    const product = (await payload.create({
      collection: 'products',
      context: { disableRevalidate: true },
      data: {
        audience: refs.audienceId,
        available: true,
        category: 'ready-to-eat',
        price: 5000,
        slug: `${run}-sold-${Math.random().toString(36).slice(2, 8)}`,
        stock: 0,
        subcategory: refs.subcategoryId,
        title: 'Sold box',
        trackStock: true,
        type: 'one-time' as const,
      },
      depth: 0,
      overrideAccess: true,
    })) as Product
    const request = endpointRequest(
      payload,
      { delivery: checkoutDelivery },
      { cart: [product], qty: 1, token: customer.token },
    )
    const result = await prepareCheckout(request)

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.response.status).toBe(422)
      const body = (await result.response.json()) as { message: string; reason?: string }
      expect(body.reason).toBe('stock-short')
      expect(body.message).toBe('Sold box is out of stock. Remove it to continue.')
    }
  })
})
