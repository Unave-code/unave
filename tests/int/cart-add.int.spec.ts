/**
 * @vitest-environment node
 */
import { afterEach, describe, expect, it, vi } from 'vitest'

const payloadFind = vi.hoisted(() => vi.fn())

vi.mock('@payload-config', () => ({ default: Promise.resolve({}) }))
vi.mock('payload', async (importOriginal) => {
  const actual = await importOriginal<typeof import('payload')>()

  return {
    ...actual,
    getPayload: vi.fn().mockResolvedValue({ find: payloadFind }),
  }
})

import { POST } from '@/app/(frontend)/api/cart/add/route'
import { ONE_TIME_DURATION } from '@/utilities/cart'

const weeklyPlan = {
  available: true,
  durations: [{ days: 7, id: 'week', label: 'One week', price: 35000 }],
  slug: 'weekly-plan',
  type: 'plan',
}

const oneTimeProduct = {
  available: true,
  price: 5000,
  slug: 'rice-box',
  type: 'one-time',
}

const post = (
  fields: Record<string, string>,
  lines: Array<{ duration: string; product: string; qty: number }> = [],
): Promise<Response> => {
  const headers = new Headers({
    'content-type': 'application/x-www-form-urlencoded',
    'sec-fetch-site': 'same-origin',
  })

  if (lines.length > 0) {
    headers.set('cookie', `unave-cart=${encodeURIComponent(JSON.stringify(lines))}`)
  }

  return POST(
    new Request('http://localhost:3000/api/cart/add', {
      body: new URLSearchParams(fields),
      headers,
      method: 'POST',
    }),
  )
}

afterEach(() => {
  payloadFind.mockReset()
})

describe('Buy now from the featured-product card', () => {
  it('adds a product and redirects to checkout', async () => {
    payloadFind.mockResolvedValue({ docs: [weeklyPlan] })

    const response = await post({
      buyNow: 'true',
      duration: 'One week',
      product: 'weekly-plan',
      return: '/checkout',
    })

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('/checkout')
    const cookie = response.headers
      .getSetCookie()
      .find((value) => value.startsWith('unave-cart='))
      ?.split(';')[0]
      ?.slice('unave-cart='.length)
    expect(JSON.parse(decodeURIComponent(cookie ?? ''))).toEqual([
      { duration: 'One week', product: 'weekly-plan', qty: 1 },
    ])
  })

  it('continues to checkout when the plan is already in the cart', async () => {
    payloadFind.mockResolvedValue({ docs: [weeklyPlan] })

    const response = await post(
      {
        buyNow: 'true',
        duration: 'One week',
        product: 'weekly-plan',
        return: '/checkout',
      },
      [{ duration: 'One week', product: 'weekly-plan', qty: 1 }],
    )

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('/checkout')
    expect(response.headers.getSetCookie()).toHaveLength(0)
  })

  it('continues to checkout when a one-time product is already at its quantity cap', async () => {
    payloadFind.mockResolvedValue({ docs: [oneTimeProduct] })

    const response = await post(
      {
        buyNow: 'true',
        duration: ONE_TIME_DURATION,
        product: 'rice-box',
        return: '/checkout',
      },
      [{ duration: ONE_TIME_DURATION, product: 'rice-box', qty: 10 }],
    )

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('/checkout')
    expect(response.headers.getSetCookie()).toHaveLength(0)
  })

  it('keeps duplicate Add to cart submissions on the cart notice', async () => {
    payloadFind.mockResolvedValue({ docs: [weeklyPlan] })

    const response = await post({ duration: 'One week', product: 'weekly-plan', return: '/' }, [
      { duration: 'One week', product: 'weekly-plan', qty: 1 },
    ])

    expect(response.status).toBe(303)
    expect(response.headers.get('location')).toBe('/cart?notice=duplicate')
  })
})

describe('Counted stock', () => {
  const cookieLines = (response: Response) => {
    const value = response.headers
      .getSetCookie()
      .find((entry) => entry.startsWith('unave-cart='))
      ?.split(';')[0]
      ?.slice('unave-cart='.length)
    return value ? JSON.parse(decodeURIComponent(value)) : null
  }

  const counted = { ...oneTimeProduct, stock: 2, trackStock: true }

  it('caps the quantity to what is left and shows the stock notice', async () => {
    payloadFind.mockResolvedValue({ docs: [counted] })

    const response = await post({ duration: ONE_TIME_DURATION, product: 'rice-box', qty: '3' })

    expect(response.headers.get('location')).toBe('/cart?notice=stock')
    expect(cookieLines(response)).toEqual([{ duration: ONE_TIME_DURATION, product: 'rice-box', qty: 2 }])
  })

  it('counts what is already in the cart for the same line', async () => {
    payloadFind.mockResolvedValue({ docs: [counted] })

    const response = await post({ duration: ONE_TIME_DURATION, product: 'rice-box', qty: '2' }, [
      { duration: ONE_TIME_DURATION, product: 'rice-box', qty: 1 },
    ])

    expect(response.headers.get('location')).toBe('/cart?notice=stock')
    expect(cookieLines(response)).toEqual([{ duration: ONE_TIME_DURATION, product: 'rice-box', qty: 2 }])
  })

  it('adds nothing when none are left', async () => {
    // One size sold out while another still has stock, so the product stays on sale.
    payloadFind.mockResolvedValue({
      docs: [
        {
          ...counted,
          sizes: [
            { label: 'Small', price: 4000, stock: 0 },
            { label: 'Large', price: 5000, stock: 3 },
          ],
          stock: undefined,
        },
      ],
    })

    const response = await post({ duration: 'Small', product: 'rice-box' })

    expect(response.headers.get('location')).toBe('/cart?notice=stock')
    expect(response.headers.getSetCookie()).toHaveLength(0)
  })

  it('calls a sold-out product out of stock, never paused', async () => {
    payloadFind.mockResolvedValue({ docs: [{ ...counted, stock: 0 }] })

    const response = await post({ duration: ONE_TIME_DURATION, product: 'rice-box' })

    expect(response.headers.get('location')).toBe('/cart?notice=stock')
    expect(response.headers.getSetCookie()).toHaveLength(0)
  })

  it('still calls an unavailable product paused', async () => {
    payloadFind.mockResolvedValue({ docs: [{ ...counted, available: false, stock: 0 }] })

    const response = await post({ duration: ONE_TIME_DURATION, product: 'rice-box' })

    expect(response.headers.get('location')).toBe('/cart?notice=paused')
  })

  it('caps a sized product by the size chosen', async () => {
    payloadFind.mockResolvedValue({
      docs: [{ ...counted, sizes: [{ label: 'Large', price: 5000, stock: 1 }], stock: undefined }],
    })

    const response = await post({ duration: 'large', product: 'rice-box', qty: '4' })

    expect(response.headers.get('location')).toBe('/cart?notice=stock')
    expect(cookieLines(response)).toEqual([{ duration: 'Large', product: 'rice-box', qty: 1 }])
  })

  it('leaves an untracked product alone', async () => {
    payloadFind.mockResolvedValue({ docs: [{ ...oneTimeProduct, stock: 1 }] })

    const response = await post({ duration: ONE_TIME_DURATION, product: 'rice-box', qty: '3', return: '/products' })

    expect(response.headers.get('location')).toBe('/products')
    expect(cookieLines(response)).toEqual([{ duration: ONE_TIME_DURATION, product: 'rice-box', qty: 3 }])
  })
})
