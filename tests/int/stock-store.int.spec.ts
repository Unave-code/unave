/**
 * @vitest-environment node
 */
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

import {
  checkStock,
  returnStock,
  StockShortError,
  takeAllOrNothing,
  takeStock,
  txExecutor,
} from '../../src/collections/Products/stockStore'
import config from '@/payload.config'
import type { Product } from '@/payload-types'
import type { StockNeed } from '@/utilities/stock'
import { testAudienceId } from '../helpers/audience'
import { createTestSubcategory, deleteQuietly } from '../helpers/orderFixtures'

vi.setConfig({ hookTimeout: 120_000, testTimeout: 60_000 })

/**
 * The stock store against a real database (spec 2026-12-02 product
 * inventory): conditional UPDATEs that never oversell, sizes by label, and
 * untracked items left alone. Needs TEST_DATABASE_URL; without it the suite
 * is skipped so it can never touch the .env database.
 */

const run = `it-stock-store-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

describe.skipIf(!process.env.TEST_DATABASE_URL)('stock store', () => {
  let payload: Payload
  let audienceId: number
  let subcategoryId: number
  const productIDs: number[] = []
  let n = 0

  beforeAll(async () => {
    payload = await getPayload({ config })
    audienceId = await testAudienceId(payload)
    subcategoryId = await createTestSubcategory(payload, run)
  })

  afterAll(async () => {
    await deleteQuietly(payload, 'products', productIDs)
    await deleteQuietly(payload, 'subcategories', [subcategoryId])
  })

  const item = async (data: Partial<Product>) => {
    const product = (await payload.create({
      collection: 'products',
      context: { disableRevalidate: true },
      data: {
        audience: audienceId,
        available: true,
        category: 'ready-to-eat',
        price: 4900,
        slug: `${run}-${(n += 1)}`,
        subcategory: subcategoryId,
        title: 'Ragi laddu',
        type: 'one-time',
        ...data,
      } as never,
      depth: 0,
      overrideAccess: true,
    })) as Product
    productIDs.push(product.id)
    return product
  }

  const read = async (id: number) =>
    (await payload.findByID({ collection: 'products', depth: 0, id, overrideAccess: true })) as Product

  const need = (productId: number, qty: number, sizeLabel: null | string = null): StockNeed => ({
    productId,
    qty,
    sizeLabel,
    title: 'Ragi laddu',
  })

  it('takes from a counted item', async () => {
    const product = await item({ stock: 3, trackStock: true })

    expect(await takeStock(payload, [need(product.id, 2)])).toMatchObject({ short: [] })
    expect((await read(product.id)).stock).toBe(1)
  })

  it('refuses to take more than is left and leaves the count alone', async () => {
    const product = await item({ stock: 1, trackStock: true })
    const short = need(product.id, 5)

    expect(await takeStock(payload, [short])).toEqual({ short: [short], taken: [] })
    expect((await read(product.id)).stock).toBe(1)
  })

  it('takes from one size by its label and leaves the others', async () => {
    const product = await item({
      sizes: [
        { label: '250 g', price: 2900, stock: 6 },
        { label: '500 g', price: 4900, stock: 4 },
      ],
      trackStock: true,
    })

    expect(await takeStock(payload, [need(product.id, 1, '500 G ')])).toMatchObject({ short: [] })
    const after = await read(product.id)
    expect(after.sizes?.map((size) => size.stock)).toEqual([6, 3])
  })

  it('leaves an untracked item alone without calling it short', async () => {
    const product = await item({ stock: 2, trackStock: false })

    expect(await takeStock(payload, [need(product.id, 5)])).toMatchObject({ short: [] })
    expect((await read(product.id)).stock).toBe(2)
  })

  it('sells the last one once when two orders race', async () => {
    const product = await item({ stock: 1, trackStock: true })

    const results = await Promise.all([
      takeStock(payload, [need(product.id, 1)]),
      takeStock(payload, [need(product.id, 1)]),
    ])

    expect(results.filter((result) => result.short.length === 1)).toHaveLength(1)
    expect((await read(product.id)).stock).toBe(0)
  })

  it('puts stock back', async () => {
    const product = await item({ stock: 1, trackStock: true })

    await returnStock(payload, [need(product.id, 2)])
    expect((await read(product.id)).stock).toBe(3)
  })

  it('reports needs that ask for more than is left', async () => {
    const product = await item({ stock: 2, trackStock: true })
    const untracked = await item({ stock: 0, trackStock: false })
    const tooMany = need(product.id, 3)

    expect(await checkStock(payload, [tooMany, need(product.id, 2), need(untracked.id, 9)])).toEqual([
      { left: 2, need: tooMany },
    ])
  })

  it('takes all or nothing inside a transaction', async () => {
    const plenty = await item({ stock: 5, trackStock: true })
    const scarce = await item({ stock: 1, trackStock: true })

    const transactionID = await payload.db.beginTransaction()
    const db = await txExecutor(payload, transactionID)
    expect(db).not.toBeNull()

    const error = await takeAllOrNothing(payload, [need(plenty.id, 2), need(scarce.id, 3)], db!).catch(
      (e: unknown) => e,
    )
    await payload.db.rollbackTransaction(transactionID!)

    expect(error).toBeInstanceOf(StockShortError)
    expect((error as StockShortError).short.map((short) => short.productId)).toEqual([scarce.id])
    expect((await read(plenty.id)).stock).toBe(5)
    expect((await read(scarce.id)).stock).toBe(1)
  })
})
