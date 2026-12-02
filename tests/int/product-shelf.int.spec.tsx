import { cleanup, render, screen, within } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ProductShelf } from '@/components/Store/ProductShelf'
import { ProductShelfControls } from '@/components/Store/ProductShelfControls'
import type { Product } from '@/payload-types'
import {
  EMPTY_SHELF,
  fetchProductShelf,
  hasShelfFilters,
  parseShelfState,
  shelfHref,
  shelfWhere,
  type ShelfState,
} from '@/utilities/productShelf'

const payloadFind = vi.hoisted(() => vi.fn())
const searchSite = vi.hoisted(() => vi.fn())

vi.mock('@/search/siteIndex', () => ({ searchSite }))

vi.mock('payload', async (importOriginal) => {
  const actual = await importOriginal<typeof import('payload')>()

  return {
    ...actual,
    getPayload: vi.fn().mockResolvedValue({ find: payloadFind }),
  }
})

// Next's image optimizer needs the Next runtime; a card only cares that an image
// element renders, so it is a plain img here, exactly as the card test does.
vi.mock('next/image', () => ({
  default: ({
    fill,
    priority,
    ...rest
  }: React.ComponentProps<'img'> & { fill?: boolean; priority?: boolean }) =>
    React.createElement('img', rest),
}))

/**
 * The shelf's controls and its state (design.md §6.19).
 *
 * Search, filters, sort and paging all travel in the address, so the rules are
 * held here: what the address is allowed to mean, what an address is written
 * back as, what the database is asked for, and what the controls render. The
 * filters are selects inside one plain `GET` form, which is why the controls
 * can be rendered and read without a browser.
 */

afterEach(() => {
  cleanup()
  payloadFind.mockReset()
  searchSite.mockReset()
})

const renderControls = (
  state: Partial<ShelfState> = {},
  props: Partial<React.ComponentProps<typeof ProductShelfControls>> = {},
) =>
  render(
    <ProductShelfControls
      audiences={[
        { label: 'Kids', value: 'kids' },
        { label: 'Adults', value: 'adults' },
      ]}
      basePath="/products"
      state={{ ...EMPTY_SHELF, ...state }}
      {...props}
    />,
  )

describe('reading the address', () => {
  it('asks nothing of a bare shelf: everything, newest first, page one', () => {
    expect(parseShelfState({})).toEqual(EMPTY_SHELF)
  })

  it('believes a real filter, a real sort and a real page', () => {
    expect(
      parseShelfState({
        audience: 'kids',
        category: 'ready-to-cook',
        from: '50',
        kind: 'combo',
        page: '3',
        q: '  dal  ',
        sort: 'price-asc',
        subcategory: 'tiffin',
        to: '150',
      }),
    ).toEqual({
      audience: 'kids',
      category: 'ready-to-cook',
      from: 50,
      kind: 'combo',
      page: 3,
      q: 'dal',
      sort: 'price-asc',
      subcategory: 'tiffin',
      to: 150,
    })
  })

  it('drops anything it cannot believe rather than failing the page', () => {
    expect(
      parseShelfState({
        audience: 'Not a slug!',
        category: 'lunch-plan',
        from: 'cheap',
        page: '0',
        sort: 'cheapest',
        to: '-5',
      }),
    ).toEqual(EMPTY_SHELF)
  })

  it('reads audience=all as no filter, because All shows every product', () => {
    expect(parseShelfState({ audience: 'all' }).audience).toBeNull()
  })

  it('takes the last of a parameter an address repeats', () => {
    expect(parseShelfState({ audience: ['kids', 'adults'] }).audience).toBe('adults')
  })

  it('trims a subcategory slug and treats a blank one as no filter', () => {
    expect(parseShelfState({ subcategory: '  tiffin  ' }).subcategory).toBe('tiffin')
    expect(parseShelfState({ subcategory: ' ' }).subcategory).toBeNull()
  })

  it('accepts zero as a real low end and keeps a page of one or more', () => {
    expect(parseShelfState({ from: '0' }).from).toBe(0)
    expect(parseShelfState({ page: '1' }).page).toBe(1)
  })

  it('trims a search to the length the field accepts', () => {
    expect(parseShelfState({ q: 'x'.repeat(200) }).q).toHaveLength(80)
  })
})

describe('writing the address', () => {
  it('is the bare shelf when nothing is asked', () => {
    expect(shelfHref('/products', EMPTY_SHELF)).toBe('/products')
  })

  it('writes what is asked and nothing else', () => {
    const state: ShelfState = {
      ...EMPTY_SHELF,
      audience: 'kids',
      page: 2,
      q: 'dal',
      sort: 'price-asc',
    }

    expect(shelfHref('/products', state)).toBe(
      '/products?q=dal&audience=kids&sort=price-asc&page=2',
    )
  })

  it('starts a new filter over at page one', () => {
    expect(shelfHref('/products', { ...EMPTY_SHELF, page: 4 }, { audience: 'kids' })).toBe(
      '/products?audience=kids',
    )
  })

  it('keeps the page when the page is the change', () => {
    expect(shelfHref('/products', { ...EMPTY_SHELF, audience: 'kids' }, { page: 3 })).toBe(
      '/products?audience=kids&page=3',
    )
  })

  it('keeps the page it names when asked for the view as it stands', () => {
    expect(shelfHref('/products', { ...EMPTY_SHELF, page: 3, q: 'dal' })).toBe(
      '/products?q=dal&page=3',
    )
  })

  it('clears one facet without clearing the others', () => {
    expect(
      shelfHref('/products', { ...EMPTY_SHELF, audience: 'kids', q: 'dal' }, { audience: null }),
    ).toBe('/products?q=dal')
  })

  it('keeps a category page inside itself', () => {
    expect(shelfHref('/products/ready-to-cook', { ...EMPTY_SHELF, audience: 'kids' })).toBe(
      '/products/ready-to-cook?audience=kids',
    )
  })

  it('writes and preserves a subcategory slug', () => {
    expect(shelfHref('/products', { ...EMPTY_SHELF, subcategory: 'tiffin', page: 2 })).toBe(
      '/products?subcategory=tiffin&page=2',
    )
  })
})

describe('what counts as filtered', () => {
  it('is false for a bare shelf, category pages included', () => {
    expect(hasShelfFilters(EMPTY_SHELF)).toBe(false)
    expect(hasShelfFilters(EMPTY_SHELF, 'ready-to-cook')).toBe(false)
  })

  it('is true once anything is asked', () => {
    expect(hasShelfFilters({ ...EMPTY_SHELF, q: 'dal' })).toBe(true)
    expect(hasShelfFilters({ ...EMPTY_SHELF, from: 0 })).toBe(true)
    expect(hasShelfFilters({ ...EMPTY_SHELF, subcategory: 'tiffin' })).toBe(true)
  })

  it('counts a category only where the page is not already that category', () => {
    expect(hasShelfFilters({ ...EMPTY_SHELF, category: 'ready-to-cook' }, 'ready-to-cook')).toBe(
      false,
    )
    expect(hasShelfFilters({ ...EMPTY_SHELF, category: 'ready-to-eat' }, 'ready-to-cook')).toBe(
      true,
    )
  })
})

describe('the query the shelf reads by', () => {
  it('narrows to one kind of product', () => {
    expect(shelfWhere({ ...EMPTY_SHELF, kind: 'combo' })).toEqual({
      and: [{ available: { equals: true } }, { type: { equals: 'combo' } }],
    })
  })

  it('ignores a kind it does not know', () => {
    expect(parseShelfState({ kind: 'bundle' }).kind).toBeNull()
  })

  it('asks for nothing at all when nothing is asked', () => {
    expect(shelfWhere(EMPTY_SHELF)).toEqual({ and: [{ available: { equals: true } }] })
  })

  it('pins a category page to its own category, whatever the address says', () => {
    expect(shelfWhere({ ...EMPTY_SHELF, category: 'ready-to-eat' }, 'ready-to-cook')).toEqual({
      and: [{ available: { equals: true } }, { category: { equals: 'ready-to-cook' } }],
    })
  })

  it('filters by the resolved subcategory document ID', () => {
    expect(shelfWhere({ ...EMPTY_SHELF, subcategory: 'tiffin' }, undefined, 7)).toEqual({
      and: [{ available: { equals: true } }, { subcategory: { equals: 7 } }],
    })
  })

  it('reads a price range in rupees as paise, inclusive at both ends', () => {
    expect(shelfWhere({ ...EMPTY_SHELF, from: 50, to: 150 })).toEqual({
      and: [
        { available: { equals: true } },
        { fromPrice: { greater_than_equal: 5000 } },
        { fromPrice: { less_than_equal: 15000 } },
      ],
    })
  })

  it('searches by the ids the site index matched, not by a like clause', () => {
    expect(shelfWhere({ ...EMPTY_SHELF, q: 'dal' }, undefined, undefined, [3, 1])).toEqual({
      and: [{ available: { equals: true } }, { id: { in: [3, 1] } }],
    })
  })

  it('matches nothing when the index matched nothing', () => {
    expect(shelfWhere({ ...EMPTY_SHELF, q: 'dal' }, undefined, undefined, [])).toEqual({
      and: [{ available: { equals: true } }, { id: { in: [] } }],
    })
  })

  it('reads several facets at once', () => {
    expect(shelfWhere({ ...EMPTY_SHELF, audience: 'kids', from: 50, to: 150 })).toEqual({
      and: [
        { available: { equals: true } },
        { 'audience.slug': { equals: 'kids' } },
        { fromPrice: { greater_than_equal: 5000 } },
        { fromPrice: { less_than_equal: 15000 } },
      ],
    })
  })
})

describe('fetching a subcategory shelf', () => {
  it('resolves a slug to its relation ID before querying products', async () => {
    payloadFind
      .mockResolvedValueOnce({ docs: [{ id: 7 }] })
      .mockResolvedValueOnce({ docs: [], page: 1, totalDocs: 0, totalPages: 0 })

    await fetchProductShelf({ ...EMPTY_SHELF, subcategory: 'tiffin' })

    expect(payloadFind).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({
        collection: 'subcategories',
        where: { slug: { equals: 'tiffin' } },
      }),
    )
    expect(payloadFind).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        collection: 'products',
        where: { and: [{ available: { equals: true } }, { subcategory: { equals: 7 } }] },
      }),
    )
  })

  it('does not widen the shelf when a subcategory slug is unknown', async () => {
    payloadFind.mockResolvedValueOnce({ docs: [] })

    await expect(fetchProductShelf({ ...EMPTY_SHELF, subcategory: 'missing' })).resolves.toEqual({
      docs: [],
      page: 1,
      totalDocs: 0,
      totalPages: 0,
    })
    expect(payloadFind).toHaveBeenCalledTimes(1)
  })

  it('keeps a subcategory shelf inside a mismatched fixed category', async () => {
    payloadFind
      .mockResolvedValueOnce({ docs: [{ id: 7, category: 'ready-to-eat' }] })
      .mockResolvedValueOnce({ docs: [], page: 1, totalDocs: 0, totalPages: 0 })

    await fetchProductShelf({ ...EMPTY_SHELF, subcategory: 'tiffin' }, 'ready-to-cook')

    expect(payloadFind).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        where: {
          and: [
            { available: { equals: true } },
            { category: { equals: 'ready-to-cook' } },
            { subcategory: { equals: 7 } },
          ],
        },
      }),
    )
  })
})

describe('searching the shelf through the index', () => {
  const hit = (dbId: number) => ({ dbId, kind: 'product' })

  it('searches through the index', async () => {
    searchSite.mockResolvedValue([hit(3), hit(1)])
    payloadFind.mockResolvedValue({ docs: [] })

    await fetchProductShelf({ ...EMPTY_SHELF, q: 'podii' })

    expect(searchSite).toHaveBeenCalledWith('podii', { kinds: ['product'], limit: 200 })
    const { where } = payloadFind.mock.calls[0][0]
    expect(where.and).toContainEqual({ id: { in: [3, 1] } })
    expect(JSON.stringify(where)).not.toContain('like')
  })

  it('orders by relevance on the default sort', async () => {
    searchSite.mockResolvedValue([hit(3), hit(1)])
    payloadFind.mockResolvedValue({ docs: [{ id: 1 }, { id: 3 }] })

    const result = await fetchProductShelf({ ...EMPTY_SHELF, q: 'podi' })

    expect(result.docs.map((doc) => doc.id)).toEqual([3, 1])
    expect(result).toMatchObject({ page: 1, totalDocs: 2, totalPages: 1 })
    expect(payloadFind.mock.calls[0][0].pagination).toBe(false)
  })

  it('pages the ranked list itself and steps back from a page past the end', async () => {
    const ids = Array.from({ length: 14 }, (_, i) => i + 1)

    searchSite.mockResolvedValue(ids.map(hit))
    payloadFind.mockResolvedValue({ docs: [...ids].reverse().map((id) => ({ id })) })

    const result = await fetchProductShelf({ ...EMPTY_SHELF, page: 9, q: 'podi' })

    expect(result.page).toBe(2)
    expect(result.totalPages).toBe(2)
    expect(result.docs.map((doc) => doc.id)).toEqual([13, 14])
  })

  it('keeps an explicit sort', async () => {
    searchSite.mockResolvedValue([hit(3), hit(1)])
    payloadFind.mockResolvedValue({ docs: [], page: 1, totalDocs: 0, totalPages: 0 })

    await fetchProductShelf({ ...EMPTY_SHELF, page: 2, q: 'podi', sort: 'price-asc' })

    expect(payloadFind).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2, sort: ['fromPrice', '-createdAt'] }),
    )
  })

  it('keeps filters with q', async () => {
    searchSite.mockResolvedValue([hit(3)])
    payloadFind.mockResolvedValue({ docs: [] })

    await fetchProductShelf({ ...EMPTY_SHELF, category: 'ready-to-eat', q: 'podi' })

    expect(payloadFind.mock.calls[0][0].where.and).toEqual(
      expect.arrayContaining([
        { category: { equals: 'ready-to-eat' } },
        { id: { in: [3] } },
      ]),
    )
  })

  it('returns an empty shelf without a query when the index matches nothing', async () => {
    searchSite.mockResolvedValue([])

    await expect(fetchProductShelf({ ...EMPTY_SHELF, q: 'zzzz' })).resolves.toEqual({
      docs: [],
      page: 1,
      totalDocs: 0,
      totalPages: 0,
    })
    expect(payloadFind).not.toHaveBeenCalled()
  })
})

describe('the shelf controls', () => {
  it('offers every facet as a select that starts on All', () => {
    renderControls()

    for (const name of ['Category', 'Audience']) {
      const select = screen.getByRole('combobox', { name }) as HTMLSelectElement

      expect(select.value).toBe('')
      expect(within(select).getByRole('option', { name: 'All' })).toBeTruthy()
    }

    expect(
      within(screen.getByRole('combobox', { name: 'Category' })).getByRole('option', {
        name: 'Ready to eat',
      }),
    ).toBeTruthy()
  })

  it('drops the category select on a category page, where the page is the category', () => {
    renderControls({}, { basePath: '/products/ready-to-cook', fixedCategory: 'ready-to-cook' })

    expect(screen.queryByRole('combobox', { name: 'Category' })).toBeNull()
    expect(screen.getByRole('combobox', { name: 'Audience' })).toBeTruthy()
  })

  it('starts each select on the choice the address holds', () => {
    renderControls({ audience: 'kids', category: 'ready-to-eat' })

    expect((screen.getByRole('combobox', { name: 'Category' }) as HTMLSelectElement).value).toBe(
      'ready-to-eat',
    )
    expect((screen.getByRole('combobox', { name: 'Audience' }) as HTMLSelectElement).value).toBe(
      'kids',
    )
  })

  it('sends the whole bar as one plain GET to the shelf', () => {
    const { container } = renderControls({ audience: 'kids' })

    const form = container.querySelector('form')
    expect(form?.getAttribute('method')).toBe('get')
    expect(form?.getAttribute('action')).toBe('/products')

    /* Every control is a field of this one form, so there is no hidden copy of a
       facet to fall out of step with the visible choice. */
    expect(container.querySelectorAll('input[type="hidden"]')).toHaveLength(0)

    const names = [...container.querySelectorAll('select, input[name]')].map((field) =>
      field.getAttribute('name'),
    )
    expect(names.sort()).toEqual(['audience', 'category', 'from', 'kind', 'q', 'sort', 'to'])
  })

  it('keeps the subcategory slug when applying other shelf controls', () => {
    const { container } = renderControls({ subcategory: 'tiffin' })

    expect(
      container.querySelector('input[type="hidden"][name="subcategory"]')?.getAttribute('value'),
    ).toBe('tiffin')
  })

  it('shows the words, the range and the sort that are already in force', () => {
    renderControls({ from: 50, q: 'dal', sort: 'price-asc', to: 150 })

    expect((screen.getByLabelText('Search the shelf') as HTMLInputElement).value).toBe('dal')
    expect((screen.getByLabelText('From') as HTMLInputElement).value).toBe('50')
    expect((screen.getByLabelText('To') as HTMLInputElement).value).toBe('150')
    expect((screen.getByLabelText('Sort by') as HTMLSelectElement).value).toBe('price-asc')

    expect(within(screen.getByLabelText('Sort by')).getAllByRole('option')).toHaveLength(4)
  })

  it('sends Clear all back to the bare shelf', () => {
    renderControls({ audience: 'kids', q: 'dal' })

    expect(screen.getByRole('link', { name: 'Clear all' }).getAttribute('href')).toBe('/products')
  })
})

describe('the shelf', () => {
  const product = {
    available: true,
    audience: 'kids',
    category: 'ready-to-cook',
    durations: [{ days: 7, id: 'd1', label: 'One week', price: 49900 }],
    fromPrice: 7100,
    id: 1,
    slug: 'lunch-plan',
    title: 'Lunch plan',
  } as unknown as Product

  const shelf = (
    overrides: Partial<React.ComponentProps<typeof ProductShelf>> = {},
  ): React.ReactElement => (
    <ProductShelf
      basePath="/products"
      result={{ docs: [product], page: 1, totalDocs: 30, totalPages: 3 }}
      state={EMPTY_SHELF}
      whatsapp={null}
      {...overrides}
    />
  )

  it('says where in the shelf the page sits', () => {
    render(shelf())

    expect(screen.getByText('Showing 1–12 of 30 products')).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Lunch plan' })).toBeTruthy()
  })

  it('pages on links that keep the filters', () => {
    render(shelf({ state: { ...EMPTY_SHELF, q: 'dal' } }))

    expect(screen.getByRole('link', { name: 'Next page' }).getAttribute('href')).toBe(
      '/products?q=dal&page=2',
    )
  })

  it('offers the way back to the whole shelf when the filters matched nothing', () => {
    render(
      shelf({
        result: { docs: [], page: 1, totalDocs: 0, totalPages: 0 },
        state: { ...EMPTY_SHELF, q: 'nothing' },
      }),
    )

    expect(screen.getByText('Nothing matches those filters')).toBeTruthy()

    const clears = screen.getAllByRole('link', { name: 'Clear all' })
    expect(clears.some((link) => link.getAttribute('href') === '/products')).toBe(true)
  })

  it('says the shelf is empty, not the filters, when there is nothing to show', () => {
    render(shelf({ result: { docs: [], page: 1, totalDocs: 0, totalPages: 0 } }))

    expect(screen.getByText('No products are open right now')).toBeTruthy()
    expect(screen.queryByText('Nothing matches those filters')).toBeNull()
  })
})
