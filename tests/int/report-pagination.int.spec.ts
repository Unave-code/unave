import { describe, expect, it } from 'vitest'

import { pageList, paginate, readReportPages, viewHref } from '@/components/Admin/Reports/ReportsBody'

/** The reports page pages its Orders table, Products card and Payment methods card. */
describe('pageList', () => {
  it('shows every page when there are few', () => {
    expect(pageList(1, 3)).toEqual([1, 2, 3])
  })

  it('keeps the first, the last and the neighbours of the current page', () => {
    expect(pageList(5, 10)).toEqual([1, 'gap', 4, 5, 6, 'gap', 10])
    expect(pageList(1, 10)).toEqual([1, 2, 'gap', 10])
    expect(pageList(10, 10)).toEqual([1, 'gap', 9, 10])
  })
})

describe('paginate', () => {
  const items = Array.from({ length: 20 }, (_, index) => index + 1)

  it('slices the requested page', () => {
    expect(paginate(items, 2, 8)).toEqual({ firstIndex: 8, page: 2, pageCount: 3, rows: [9, 10, 11, 12, 13, 14, 15, 16] })
  })

  it('clamps a page past the end, below one, or unreadable', () => {
    expect(paginate(items, 99, 8).page).toBe(3)
    expect(paginate(items, 99, 8).rows).toEqual([17, 18, 19, 20])
    expect(paginate(items, 0, 8).page).toBe(1)
    expect(paginate(items, Number.NaN, 8).page).toBe(1)
    expect(paginate(items, undefined, 8).page).toBe(1)
  })

  it('is one page for an empty list', () => {
    expect(paginate([], 3, 8)).toEqual({ firstIndex: 0, page: 1, pageCount: 1, rows: [] })
  })
})

describe('report links', () => {
  it('keeps every list on its page and lands on the one that moved', () => {
    expect(viewHref('week', '2026-W48', { methods: 2, orders: 3, products: 1 }, 'methods')).toBe(
      '/admin/reports?period=week&key=2026-W48&page=3&methods=2#methods',
    )
  })

  it('leaves page one out of the address', () => {
    expect(viewHref('month', undefined, { orders: 1, products: 1 })).toBe('/admin/reports?period=month')
  })

  it('reads each list page from its own parameter', () => {
    const query = new URLSearchParams('page=2&products=3&methods=x')
    expect(readReportPages((param) => query.get(param) ?? undefined)).toEqual({ methods: 1, orders: 2, products: 3 })
  })
})
