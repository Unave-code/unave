import { describe, expect, it, vi } from 'vitest'

import type { MealPlan, Page, Post, Product } from '@/payload-types'
import { searchDocs, siteIndexBuilds, toSearchDocs } from '@/search/siteIndex'
import { collectionHref } from '@/utilities/collectionPath'

// The index is pure once it is handed documents, but the module also holds the
// cached loader, which imports Payload; a stub keeps the config from loading.
vi.mock('payload', async (importOriginal) => {
  const actual = await importOriginal<typeof import('payload')>()

  return { ...actual, getPayload: vi.fn().mockResolvedValue({ find: vi.fn() }) }
})

/**
 * The site search index: what is indexed, how a query is read, and where a
 * hit links to. Everything runs on plain fixtures, with no database.
 */

const lexical = (text: string) => ({
  root: {
    type: 'root',
    children: [
      {
        type: 'paragraph',
        children: [{ type: 'text', detail: 0, format: 0, mode: 'normal', style: '', text, version: 1 }],
        direction: 'ltr' as const,
        format: '' as const,
        indent: 0,
        version: 1,
      },
    ],
    direction: 'ltr' as const,
    format: '' as const,
    indent: 0,
    version: 1,
  },
})

let nextId = 1
const product = (over: Partial<Product>): Product =>
  ({
    available: true,
    category: 'ready-to-cook',
    createdAt: '',
    fromPrice: 24900,
    id: nextId++,
    slug: 'x',
    title: 'X',
    type: 'one-time',
    updatedAt: '',
    ...over,
  }) as Product

const post = (over: Partial<Post>): Post =>
  ({ content: lexical(''), createdAt: '', id: nextId++, slug: 'p', title: 'P', updatedAt: '', ...over }) as Post

const mealPlan = (over: Partial<MealPlan>): MealPlan =>
  ({ createdAt: '', id: nextId++, meals: 'any', slug: 'm', title: 'M', updatedAt: '', ...over }) as MealPlan

const docs = toSearchDocs({
  mealPlans: [
    mealPlan({
      description: 'A weekly home menu',
      prices: [{ days: 6, length: 'One week', lunchPrice: 1000 }],
      slug: 'everyday',
      thisWeek: { mon: { lunchMain: 'Ragi dosa' } },
      title: 'Everyday plan',
    }),
  ],
  pages: [{ id: nextId++, slug: 'about', title: 'About us' } as unknown as Page],
  posts: [post({ content: lexical('Why millets matter'), slug: 'millets', title: 'Millet guide' })],
  products: [
    product({ slug: 'idli-podi', title: 'Idli Podi' }),
    product({
      description: lexical('Made with sugar free jaggery-less dates'),
      slug: 'date-bar',
      title: 'Date bar',
    }),
    product({ category: 'ready-to-eat', slug: 'poha-mix', title: 'Poha Mix' }),
    product({ slug: 'ragi-malt', title: 'Ragi Malt' }),
    product({ description: lexical('Soft laddus with ragi flour'), slug: 'laddu', title: 'Laddu' }),
    product({ available: false, slug: 'hidden-podi', title: 'Hidden Podi' }),
  ],
})

const titles = (q: string, opts?: Parameters<typeof searchDocs>[2]) =>
  searchDocs(docs, q, opts).map((hit) => hit.title)

describe('site search documents', () => {
  it('cuts a long description at 3000 characters on a word boundary', () => {
    const long = Array.from({ length: 2000 }, (_, i) => `word${i}`).join(' ')
    const [doc] = toSearchDocs({
      mealPlans: [],
      pages: [],
      posts: [post({ content: lexical(long), slug: 'long', title: 'Long' })],
      products: [],
    })

    expect(doc.description.length).toBeLessThanOrEqual(3000)
    expect(doc.description.length).toBeGreaterThan(2900)
    expect(long.startsWith(doc.description)).toBe(true)
    expect(long[doc.description.length]).toBe(' ')
  })

  it('indexes the home page at /', () => {
    const [home, about] = toSearchDocs({
      mealPlans: [],
      pages: [
        { id: nextId++, slug: 'home', title: 'Home' } as unknown as Page,
        { id: nextId++, slug: 'about', title: 'About' } as unknown as Page,
      ],
      posts: [],
      products: [],
    })

    expect(home.url).toBe('/')
    expect(about.url).toBe(collectionHref('pages', 'about'))
  })
})

describe('site search index', () => {
  it('finds a product with a typo', () => {
    expect(titles('podii')[0]).toBe('Idli Podi')
  })

  it('matches a prefix', () => {
    expect(titles('pod')).toContain('Idli Podi')
  })

  it('matches the description and category', () => {
    expect(titles('sugar free')).toContain('Date bar')
    expect(titles('ready to eat')).toContain('Poha Mix')
  })

  it('ranks a title match above a description-only match', () => {
    const found = titles('ragi')

    expect(found.indexOf('Ragi Malt')).toBeGreaterThanOrEqual(0)
    expect(found.indexOf('Ragi Malt')).toBeLessThan(found.indexOf('Laddu'))
  })

  it('finds a meal plan by a dish on its menu', () => {
    expect(titles('ragi dosa')).toContain('Everyday plan')
  })

  it('skips unavailable products', () => {
    expect(titles('hidden')).toEqual([])
    expect(titles('podi')).not.toContain('Hidden Podi')
  })

  it('filters by kind', () => {
    const hits = searchDocs(docs, 'millet', { kinds: ['product'] })

    expect(hits).toEqual([])
    expect(searchDocs(docs, 'millet').map((hit) => hit.kind)).toContain('post')
  })

  it('ignores punctuation and too-short queries', () => {
    expect(titles('Podi!')[0]).toBe('Idli Podi')
    expect(titles('idli/podi')[0]).toBe('Idli Podi')
    expect(titles('   ')).toEqual([])
    expect(titles('p')).toEqual([])
  })

  it('builds urls per kind and formats the price', () => {
    const byTitle = (title: string) => searchDocs(docs, title)[0]

    expect(byTitle('Idli Podi').url).toBe('/products/idli-podi')
    expect(byTitle('Idli Podi').priceLead).toBe('₹249')
    expect(byTitle('Everyday plan').url).toBe('/meal-subscription/everyday')
    expect(byTitle('Everyday plan').priceLead).toBeNull()
    expect(byTitle('Millet guide').url).toBe(collectionHref('posts', 'millets'))
    expect(byTitle('About us').url).toBe(collectionHref('pages', 'about'))
  })

  it('reuses the index for an equal copy of the documents and rebuilds for changed ones', () => {
    searchDocs(docs, 'ragi')
    const before = siteIndexBuilds()

    searchDocs(structuredClone(docs), 'podi')
    expect(siteIndexBuilds()).toBe(before)

    const changed = structuredClone(docs)
    changed[0].title = 'Idli Gunpowder'
    expect(searchDocs(changed, 'gunpowder')[0]?.title).toBe('Idli Gunpowder')
    expect(siteIndexBuilds()).toBe(before + 1)
  })

  it('caps a long query at 80 characters', () => {
    // Words past the 80th character are dropped, so they cannot spoil an AND match.
    expect(titles(`idli podi${' '.repeat(80)}zzzz`)).toContain('Idli Podi')
  })

  it('does not index a meal plan with no sellable length', () => {
    const none = toSearchDocs({
      mealPlans: [mealPlan({ slug: 'empty', title: 'Empty plan' })],
      pages: [],
      posts: [],
      products: [],
    })

    expect(none).toEqual([])
  })

  it('respects the limit', () => {
    expect(searchDocs(docs, 'ragi', { limit: 1 })).toHaveLength(1)
  })
})
