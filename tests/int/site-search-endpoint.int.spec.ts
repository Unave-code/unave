/**
 * @vitest-environment node
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const searchSite = vi.hoisted(() => vi.fn())

vi.mock('@/search/siteIndex', () => ({ searchSite }))

import { GET } from '@/app/(frontend)/api/site-search/route'
import { groupHits } from '@/search/groupHits'
import type { SiteSearchHit } from '@/search/siteIndex'

const hit = (kind: SiteSearchHit['kind'], n: number): SiteSearchHit => ({
  audience: '',
  category: '',
  dbId: n,
  description: 'secret description',
  id: `${kind}:${n}`,
  image: null,
  kind,
  points: '',
  priceLead: kind === 'product' ? '₹249' : null,
  score: 10 - n,
  title: `${kind} ${n}`,
  url: `/${kind}/${n}`,
})

const call = (qs: string) => GET(new Request(`http://localhost/api/site-search${qs}`))

beforeEach(() => {
  searchSite.mockReset()
  searchSite.mockResolvedValue([])
})

describe('site search endpoint', () => {
  it.each(['?q=', '?q=%20', '?q=p'])('returns empty groups for a blank or one-letter q (%s)', async (qs) => {
    const res = await call(qs)
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(body.total).toBe(0)
    expect(body.groups).toEqual({ articles: [], mealPlans: [], products: [] })
    expect(searchSite).not.toHaveBeenCalled()
  })

  it('caps q at 80 chars', async () => {
    await call(`?q=${'a'.repeat(200)}`)

    expect(searchSite).toHaveBeenCalledTimes(1)
    expect(searchSite.mock.calls[0][0]).toBe('a'.repeat(80))
  })

  it('clamps limit', async () => {
    searchSite.mockResolvedValue(Array.from({ length: 30 }, (_, i) => hit('product', i)))

    expect((await (await call('?q=ragi&limit=99')).json()).total).toBe(10)
    expect((await (await call('?q=ragi&limit=abc')).json()).total).toBe(6)
    expect((await (await call('?q=ragi&limit=0')).json()).total).toBe(1)
  })

  it('groups hits, trims them and sets the cache header', async () => {
    searchSite.mockResolvedValue([hit('post', 1), hit('page', 2), hit('mealPlan', 3), hit('product', 4)])
    const res = await call('?q=ragi')
    const body = await res.json()

    expect(res.headers.get('Cache-Control')).toBe('public, max-age=30')
    expect(body.q).toBe('ragi')
    expect(body.groups.articles.map((h: { kind: string }) => h.kind)).toEqual(['post', 'page'])
    expect(body.groups.mealPlans).toHaveLength(1)
    expect(body.groups.products[0]).toEqual({
      id: 'product:4',
      image: null,
      kind: 'product',
      priceLead: '₹249',
      title: 'product 4',
      url: '/product/4',
    })
  })
})

describe('groupHits', () => {
  it('fills products first within the budget', () => {
    const hits = [hit('post', 1), hit('mealPlan', 2), ...[3, 4, 5].map((n) => hit('product', n))]
    const groups = groupHits(hits, 4)

    expect(groups.products).toHaveLength(3)
    expect(groups.mealPlans).toHaveLength(1)
    expect(groups.articles).toHaveLength(0)
  })
})
