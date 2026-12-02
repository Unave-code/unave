/**
 * @vitest-environment node
 */
import { PgDialect } from '@payloadcms/db-postgres/drizzle/pg-core'
import type { Payload } from 'payload'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const cache = vi.hoisted(() => ({ fail: false, revalidateTag: vi.fn() }))
vi.mock('next/cache', () => ({
  revalidateTag: (...args: unknown[]) => {
    cache.revalidateTag(...args)
    if (cache.fail) throw new Error('static generation store missing')
  },
}))
const revalidateTag = cache.revalidateTag

import {
  StockShortError,
  takeAllOrNothing,
  takeStock,
  txExecutor,
} from '../../src/collections/Products/stockStore'
import type { StockNeed } from '@/utilities/stock'

/**
 * The stock store's SQL without a database: each statement is captured and
 * rendered, and the stubbed driver answers with the rows a test asks for.
 */

const dialect = new PgDialect()
const flat = (query: unknown) =>
  dialect.sqlToQuery(query as never).sql.replace(/\s+/g, ' ').trim()

type Answer = (text: string) => unknown[]

const stubPayload = (answer: Answer) => {
  const statements: string[] = []
  const execute = vi.fn(async (query: unknown) => {
    const text = flat(query)
    statements.push(text)
    return { rows: answer(text) }
  })
  const payload = {
    db: { drizzle: { execute }, sessions: {} },
    logger: { error: vi.fn(), info: vi.fn(), warn: vi.fn() },
  } as unknown as Payload
  return { execute, payload, statements }
}

const loose: StockNeed = { productId: 7, qty: 2, sizeLabel: null, title: 'Ragi laddu' }
const sized: StockNeed = { productId: 8, qty: 1, sizeLabel: '500 g', title: 'Millet mix' }

beforeEach(() => {
  revalidateTag.mockReset()
  cache.fail = false
})

describe('stock store SQL', () => {
  it('lowers an unsized count only when enough is left and the item is counted', async () => {
    const { payload, statements } = stubPayload(() => [{ id: 7 }])

    expect(await takeStock(payload, [loose])).toEqual({ short: [], taken: [loose] })

    const update = statements[0]
    expect(update).toContain('UPDATE "products"')
    expect(update).toMatch(/"stock" = "stock" - \$\d/)
    expect(update).toMatch(/"stock" >= \$\d/)
    expect(update).toContain('"track_stock" = true')
    expect(update).toContain(`"type" = 'one-time'`)
    expect(update).toContain('"stock" IS NOT NULL')
    expect(revalidateTag).toHaveBeenCalledTimes(1)
    expect(revalidateTag).toHaveBeenCalledWith('products', 'max')
  })

  it('lowers a size row by its label, case-insensitively, under a counted parent', async () => {
    const { payload, statements } = stubPayload(() => [{ id: 'row' }])

    expect(await takeStock(payload, [sized])).toEqual({ short: [], taken: [sized] })

    const update = statements[0]
    expect(update).toContain('UPDATE "products_sizes"')
    expect(update).toMatch(/"stock" >= \$\d/)
    expect(update).toContain('lower(trim(s."label")) = lower(trim(')
    expect(update).toContain('"track_stock" = true')
    expect(update).toContain(`"type" = 'one-time'`)
  })

  it('calls a need short when the update returns no row', async () => {
    const { payload } = stubPayload(() => [])

    expect(await takeStock(payload, [loose, sized])).toEqual({ short: [loose, sized], taken: [] })
    expect(revalidateTag).not.toHaveBeenCalled()
  })

  it('leaves an uncounted need alone: neither taken nor short', async () => {
    const { payload } = stubPayload((text) => (text.startsWith('UPDATE') ? [] : [{ untracked: true }]))

    expect(await takeStock(payload, [loose])).toEqual({ short: [], taken: [] })
    expect(revalidateTag).not.toHaveBeenCalled()
  })

  it('keeps going when revalidation throws outside a request', async () => {
    cache.fail = true
    const { payload } = stubPayload(() => [{ id: 7 }])

    expect(await takeStock(payload, [loose])).toEqual({ short: [], taken: [loose] })
    expect(revalidateTag).toHaveBeenCalledTimes(1)
    expect(payload.logger.warn).toHaveBeenCalledTimes(1)
  })

  it('throws every short need inside a transaction, after trying them all', async () => {
    const { payload } = stubPayload(() => [])
    const tx = { execute: vi.fn(async () => ({ rows: [] as unknown[] })) }

    const error = await takeAllOrNothing(payload, [loose, sized], tx).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(StockShortError)
    expect((error as StockShortError).short).toEqual([loose, sized])
    expect(tx.execute.mock.calls.length).toBeGreaterThanOrEqual(2)
    expect((payload.db as unknown as { drizzle: { execute: ReturnType<typeof vi.fn> } }).drizzle.execute).not.toHaveBeenCalled()
  })

  it('takes everything through the transaction executor when all is there', async () => {
    const { payload } = stubPayload(() => [])
    const tx = { execute: vi.fn(async () => ({ rows: [{ id: 1 }] as unknown[] })) }

    expect(await takeAllOrNothing(payload, [loose, sized], tx)).toEqual({ ok: true, taken: [loose, sized] })
    expect(tx.execute).toHaveBeenCalledTimes(2)
  })

  it('leaves a skipped (uncounted) need out of what an all-or-nothing take reports', async () => {
    const { payload } = stubPayload(() => [])
    const tx = {
      execute: vi.fn(async (query: unknown) => {
        const text = flat(query)
        if (text.startsWith('UPDATE "products" ')) return { rows: [{ id: 7 }] as unknown[] }
        if (text.startsWith('UPDATE')) return { rows: [] as unknown[] }
        return { rows: [{ untracked: true }] as unknown[] }
      }),
    }

    expect(await takeAllOrNothing(payload, [loose, sized], tx)).toEqual({ ok: true, taken: [loose] })
  })

  it('finds the transaction executor Payload keeps for a transaction id', async () => {
    const tx = { execute: vi.fn() }
    const { payload } = stubPayload(() => [])
    ;(payload.db as unknown as { sessions: Record<string, unknown> }).sessions['abc'] = { db: tx }

    expect(await txExecutor(payload, 'abc')).toBe(tx)
    expect(await txExecutor(payload, Promise.resolve('abc'))).toBe(tx)
    expect(await txExecutor(payload, 'missing')).toBeNull()
    expect(await txExecutor(payload, undefined)).toBeNull()
  })

  it('reads the executor from payload.db.sessions[id].db and fails safe when any part is missing', async () => {
    const tx = { execute: vi.fn() }
    const at = (db: unknown) => ({ db, logger: { warn: vi.fn() } }) as unknown as Payload

    // Exactly where @payloadcms/db-postgres keeps an open transaction.
    expect(await txExecutor(at({ drizzle: {}, sessions: { 7: { db: tx } } }), 7)).toBe(tx)
    // Never the pool: no session map, no session, or a session without a handle is null.
    expect(await txExecutor(at({ drizzle: { execute: vi.fn() } }), 7)).toBeNull()
    expect(await txExecutor(at({ drizzle: {}, sessions: {} }), 7)).toBeNull()
    expect(await txExecutor(at({ drizzle: {}, sessions: { 7: {} } }), 7)).toBeNull()
    expect(await txExecutor(at({ drizzle: {}, sessions: { 7: undefined } }), 7)).toBeNull()
    expect(await txExecutor(at({ drizzle: {}, sessions: { 7: { db: tx } } }), null)).toBeNull()
  })
})
