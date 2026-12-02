import { describe, expect, it } from 'vitest'

import {
  preserveStockBeforeChange,
  stockBaselineAfterRead,
} from '@/collections/Products/hooks/preserveStock'

// Database-free: the hooks are called with the few arguments they read.
const before = (args: Record<string, unknown>) =>
  (preserveStockBeforeChange as unknown as (a: Record<string, unknown>) => Record<string, unknown>)(args)
const after = (doc: Record<string, unknown>) =>
  (stockBaselineAfterRead as unknown as (a: Record<string, unknown>) => Record<string, unknown>)({ doc })

describe('preserveStockBeforeChange', () => {
  it('keeps the stored count when the editor did not touch it', () => {
    const out = before({
      data: { stock: 10, stockBaseline: 10 },
      operation: 'update',
      originalDoc: { stock: 7 },
    })
    expect(out.stock).toBe(7)
  })

  it('takes the typed count when it differs from the baseline', () => {
    const out = before({
      data: { stock: 15, stockBaseline: 10 },
      operation: 'update',
      originalDoc: { stock: 7 },
    })
    expect(out.stock).toBe(15)
  })

  it('treats a missing baseline as an edit', () => {
    const out = before({ data: { stock: 15 }, operation: 'update', originalDoc: { stock: 7 } })
    expect(out.stock).toBe(15)
  })

  it('leaves stock alone on a partial update', () => {
    const out = before({ data: { name: 'x' }, operation: 'update', originalDoc: { stock: 7 } })
    expect('stock' in out).toBe(false)
  })

  it('keeps the incoming count on create', () => {
    const out = before({ data: { stock: 10, stockBaseline: 10 }, operation: 'create' })
    expect(out.stock).toBe(10)
  })

  it('restores an untouched size row by id and keeps edited or new rows', () => {
    const out = before({
      data: {
        sizes: [
          { id: 'a', stock: 5, stockBaseline: 5 },
          { id: 'b', stock: 9, stockBaseline: 4 },
          { id: 'c', stock: 3, stockBaseline: 3 },
          { stock: 6, stockBaseline: 6 },
        ],
      },
      operation: 'update',
      originalDoc: { sizes: [{ id: 'a', stock: 2 }, { id: 'b', stock: 1 }] },
    }) as { sizes: { stock: number }[] }
    expect(out.sizes.map((s) => s.stock)).toEqual([2, 9, 3, 6])
  })
})

describe('stockBaselineAfterRead', () => {
  it('copies stock and size stock into the baselines', () => {
    const out = after({ stock: 4, sizes: [{ id: 'a', stock: 2 }] }) as {
      stockBaseline: number
      sizes: { stockBaseline: number }[]
    }
    expect(out.stockBaseline).toBe(4)
    expect(out.sizes[0].stockBaseline).toBe(2)
  })

  it('tolerates docs without sizes', () => {
    expect(() => after({ stock: 1 })).not.toThrow()
  })
})
