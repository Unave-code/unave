import configPromise from '@payload-config'
import { getPayload } from 'payload'
import type { Where } from 'payload'

import type { Product } from '@/payload-types'
import { searchSite } from '@/search/siteIndex'
import { PRODUCT_KIND_ORDER, type ProductKindValue } from '@/utilities/productsCopy'
import { isProductCategory, type ProductCategoryValue } from '@/utilities/productsCategoryCopy'

/**
 * The shelf: one set of search, filter, sort and page rules (design.md §6.19).
 *
 * `/products` and the three category pages are the same shelf reading the same
 * collection, so every rule about what a customer can ask for lives here once.
 * The state travels in the address, for example
 * `?q=&category=&kind=&audience=&subcategory=&from=&to=&sort=&page=2`, so a filtered
 * view can be linked, bookmarked, reloaded and stepped through with the back
 * button, and the whole thing works with JavaScript off.
 *
 * The queries themselves are plain Payload `find` calls, so a page is a real
 * database query with a limit, not a filtered list of everything.
 */

/** How many products one page of the shelf holds: four rows of three on a wide screen. */
export const SHELF_PER_PAGE = 12

/* ------------------------------------------------------------------ search */

/** The longest search a customer can make. Anything longer is trimmed, not refused. */
import { SEARCH_MAX_LENGTH } from '@/search/limits'

export { SEARCH_MAX_LENGTH }

/* -------------------------------------------------------------------- sort */

export type ShelfSortKey = 'name' | 'newest' | 'price-asc' | 'price-desc'

export const SHELF_SORT_ORDER: ShelfSortKey[] = ['newest', 'price-asc', 'price-desc', 'name']

export const SHELF_SORT_LABEL: Record<ShelfSortKey, string> = {
  name: 'Name A–Z',
  newest: 'Newest first',
  'price-asc': 'Price, low to high',
  'price-desc': 'Price, high to low',
}

/** What each sort asks the database for. */
const SHELF_SORT_QUERY: Record<ShelfSortKey, string[]> = {
  name: ['title'],
  newest: ['-createdAt'],
  'price-asc': ['fromPrice', '-createdAt'],
  'price-desc': ['-fromPrice', '-createdAt'],
}

/* ------------------------------------------------------------------- state */

export interface ShelfState {
  /** An audience's slug, as staff named it in the admin. */
  audience: null | string
  category: null | ProductCategoryValue
  /** Meal plans, single items or combos. */
  kind: null | ProductKindValue
  /** The low end of the price range, in whole rupees. */
  from: null | number
  page: number
  q: string
  sort: ShelfSortKey
  subcategory: null | string
  /** The high end of the price range, in whole rupees. */
  to: null | number
}

/** The shelf with nothing asked of it: the whole catalogue, newest first, page one. */
export const EMPTY_SHELF: ShelfState = {
  audience: null,
  category: null,
  kind: null,
  from: null,
  page: 1,
  q: '',
  sort: 'newest',
  subcategory: null,
  to: null,
}

/** The address map Next hands a page, before anything is believed. */
export type ShelfSearchParams = Record<string, string | string[] | undefined>

/**
 * The last of a repeated parameter wins. Nothing this site writes repeats one,
 * but a hand typed address can, and the last is the one a person meant.
 */
const firstValue = (value: string | string[] | undefined): undefined | string => {
  if (Array.isArray(value)) return value[value.length - 1]

  return value
}

/** The shape of every slug the site writes: lowercase words joined by dashes. */
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/** A whole number of rupees, or nothing. `0` is a real low end; "abc" is not. */
const wholeRupees = (raw: undefined | string): null | number => {
  if (raw === undefined || raw.trim() === '') return null

  const value = Number(raw)

  return Number.isInteger(value) && value >= 0 ? value : null
}

const wholePage = (raw: undefined | string): number => {
  const value = Number(raw)

  return Number.isInteger(value) && value >= 1 ? value : 1
}

/**
 * Reading the address into a shelf. Everything is validated and anything
 * unrecognised is dropped, so a mangled URL shows the whole shelf rather than
 * an error page.
 */
export const parseShelfState = (raw: ShelfSearchParams = {}): ShelfState => {
  const audienceRaw = firstValue(raw.audience)
  const categoryRaw = firstValue(raw.category)
  const kindRaw = firstValue(raw.kind)
  const sortRaw = firstValue(raw.sort)
  const subcategoryRaw = firstValue(raw.subcategory)

  return {
    audience:
      audienceRaw && audienceRaw !== 'all' && SLUG_PATTERN.test(audienceRaw) ? audienceRaw : null,
    category: categoryRaw && isProductCategory(categoryRaw) ? categoryRaw : null,
    kind:
      kindRaw && (PRODUCT_KIND_ORDER as readonly string[]).includes(kindRaw)
        ? (kindRaw as ProductKindValue)
        : null,
    from: wholeRupees(firstValue(raw.from)),
    page: wholePage(firstValue(raw.page)),
    q: (firstValue(raw.q) ?? '').trim().slice(0, SEARCH_MAX_LENGTH),
    sort:
      sortRaw && (SHELF_SORT_ORDER as string[]).includes(sortRaw)
        ? (sortRaw as ShelfSortKey)
        : 'newest',
    subcategory: subcategoryRaw?.trim() || null,
    to: wholeRupees(firstValue(raw.to)),
  }
}

/* ------------------------------------------------------------------ writing */

/**
 * The address of a shelf view. Any change starts over at page one unless the
 * change is the page itself, so a filter can never leave a customer on a page
 * that no longer exists.
 */
export const shelfHref = (
  basePath: string,
  state: ShelfState,
  overrides: Partial<ShelfState> = {},
): string => {
  const next: ShelfState = { ...state, ...overrides }
  const changed = Object.keys(overrides).length > 0

  /* Changing anything but the page starts the shelf over at its first page, so
     a filter can never leave a customer on a page that no longer exists. Asking
     for the state as it stands (a return address) keeps the page it names. */
  if (changed && overrides.page === undefined) next.page = 1

  const params = new URLSearchParams()

  if (next.q) params.set('q', next.q)
  if (next.category) params.set('category', next.category)
  if (next.kind) params.set('kind', next.kind)
  if (next.audience) params.set('audience', next.audience)
  if (next.subcategory) params.set('subcategory', next.subcategory)
  if (next.from !== null) params.set('from', String(next.from))
  if (next.to !== null) params.set('to', String(next.to))
  if (next.sort !== 'newest') params.set('sort', next.sort)
  if (next.page > 1) params.set('page', String(next.page))

  const query = params.toString()

  return query ? `${basePath}?${query}` : basePath
}

/** Whether the customer has asked for anything at all. */
export const hasShelfFilters = (state: ShelfState, fixedCategory?: ProductCategoryValue): boolean =>
  Boolean(
    state.q ||
    state.audience ||
    state.kind ||
    state.subcategory ||
    state.from !== null ||
    state.to !== null ||
    (state.category && state.category !== fixedCategory),
  )

/* ------------------------------------------------------------------- query */

/**
 * The `where` the shelf reads by. A category page pins its own category, so the
 * one in the address is ignored there: the address can never widen a shelf past
 * the page it is on.
 */
export const shelfWhere = (
  state: ShelfState,
  fixedCategory?: ProductCategoryValue,
  subcategoryId?: number,
  matchedIds?: number[],
): Where => {
  /* A paused product (Available off) is left off the site altogether. */
  const and: Where[] = [{ available: { equals: true } }]
  const category = fixedCategory ?? state.category

  if (category) and.push({ category: { equals: category } })
  if (subcategoryId !== undefined) and.push({ subcategory: { equals: subcategoryId } })
  if (state.kind) and.push({ type: { equals: state.kind } })
  if (state.audience) and.push({ 'audience.slug': { equals: state.audience } })
  if (state.from !== null) and.push({ fromPrice: { greater_than_equal: state.from * 100 } })
  if (state.to !== null) and.push({ fromPrice: { less_than_equal: state.to * 100 } })

  /* The words are not matched by the database. The site search index finds the
     products (forgiving of typos, reading the name, points, description,
     category and audience) and hands their ids here, so the database only
     applies the rest of the filters to those ids. An empty list matches
     nothing. */
  if (state.q) and.push({ id: { in: matchedIds ?? [] } })

  return { and }
}

export interface ShelfResult {
  docs: Product[]
  page: number
  totalDocs: number
  totalPages: number
}

/** One page of the shelf, read live so a price the kitchen saves is here at once. */
export const fetchProductShelf = async (
  state: ShelfState,
  fixedCategory?: ProductCategoryValue,
): Promise<ShelfResult> => {
  const payload = await getPayload({ config: configPromise })
  let subcategoryId: number | undefined

  if (state.subcategory) {
    const subcategory = await payload.find({
      collection: 'subcategories',
      depth: 0,
      limit: 1,
      where: { slug: { equals: state.subcategory } },
    })
    const match = subcategory.docs[0]

    if (!match) return { docs: [], page: 1, totalDocs: 0, totalPages: 0 }

    subcategoryId = match.id
  }

  /* A search asks the index which products it means, best match first. */
  let rank: number[] | undefined

  if (state.q) {
    const hits = await searchSite(state.q, { kinds: ['product'], limit: 200 })

    rank = hits.map((hit) => hit.dbId)

    if (rank.length === 0) return { docs: [], page: 1, totalDocs: 0, totalPages: 0 }
  }

  const where = shelfWhere(state, fixedCategory, subcategoryId, rank)

  /* With no sort chosen, a search reads best match first, which only the index
     knows. So the database returns every product that passed the filters (the
     index caps a search at 200) and the shelf orders and pages them itself. An
     explicit sort is the customer's choice and uses the normal paged query. */
  if (rank && state.sort === 'newest') {
    const all = await payload.find({
      collection: 'products',
      depth: 1,
      pagination: false,
      where,
    })
    const position = new Map(rank.map((id, index) => [id, index]))
    const ordered = (all.docs as Product[]).sort(
      (a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0),
    )
    const totalDocs = ordered.length
    const totalPages = Math.ceil(totalDocs / SHELF_PER_PAGE)
    /* A page past the end steps back to the last real one, as below. */
    const page = Math.max(1, Math.min(state.page, totalPages))

    return {
      docs: ordered.slice((page - 1) * SHELF_PER_PAGE, page * SHELF_PER_PAGE),
      page,
      totalDocs,
      totalPages,
    }
  }

  const query = {
    collection: 'products' as const,
    depth: 1 as const,
    limit: SHELF_PER_PAGE,
    sort: SHELF_SORT_QUERY[state.sort],
    where,
  }

  let result = await payload.find({ ...query, page: state.page })

  /* A page past the end — a stale link, a hand typed address — steps back to
     the last real one rather than showing an empty shelf that is not empty. */
  if (result.totalDocs > 0 && state.page > result.totalPages) {
    result = await payload.find({ ...query, page: result.totalPages })
  }

  return {
    docs: result.docs as Product[],
    page: result.page ?? state.page,
    totalDocs: result.totalDocs,
    totalPages: result.totalPages,
  }
}
