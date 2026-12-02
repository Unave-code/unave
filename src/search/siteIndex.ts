import configPromise from '@payload-config'
import { convertLexicalToPlaintext } from '@payloadcms/richtext-lexical/plaintext'
import MiniSearch from 'minisearch'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'

import type { Media, MealPlan, Page, Post, Product } from '@/payload-types'
import { collectionHref } from '@/utilities/collectionPath'
import { formatPaise } from '@/utilities/money'
import { mealPlanPath, normalizeMealPlan } from '@/utilities/planBuilder'
import { CATEGORY_LABEL, productHref } from '@/utilities/productsCategoryCopy'

import { SEARCH_MAX_LENGTH } from './limits'
import { SITE_SEARCH_TAG } from './siteSearchTag'

/**
 * The site search index: one small in-memory index over everything a customer
 * might look for, namely products, meal plans, blog posts and pages.
 *
 * The documents are read from Payload once and kept in Next's data cache under
 * `SITE_SEARCH_TAG` (and `products`, so a product save refreshes them). Each
 * set of documents gets its own MiniSearch instance, built the first time it
 * is searched and remembered until the documents are replaced. Typing a word
 * wrong, or only the start of it, still finds the right thing.
 */

export type SiteSearchKind = 'product' | 'mealPlan' | 'post' | 'page'

export interface SiteSearchDoc {
  /** `${kind}:${dbId}`, so ids never clash across collections. */
  id: string
  dbId: number
  kind: SiteSearchKind
  title: string
  /** The short bullet lines, joined with ' · '. */
  points: string
  /** Plain text, with no markup. */
  description: string
  /** The human category label, or ''. */
  category: string
  /** The audience's title, or ''. */
  audience: string
  url: string
  image: null | string
  /** A product's "from" price such as ₹249; a meal plan has none. */
  priceLead: null | string
}

export interface SiteSearchHit extends SiteSearchDoc {
  score: number
}

export interface SiteSearchOptions {
  kinds?: SiteSearchKind[]
  limit?: number
}

export { SITE_SEARCH_TAG }

/** How many hits a search returns when the caller does not say. */
const DEFAULT_LIMIT = 20

/** A search needs this many characters, so one stray letter matches nothing. */
const MIN_QUERY_LENGTH = 2

/* --------------------------------------------------------------- documents */

type RichText = Parameters<typeof convertLexicalToPlaintext>[0]['data']

const plain = (data: unknown): string => {
  if (!data || typeof data !== 'object') return ''

  try {
    return convertLexicalToPlaintext({ data: data as RichText }).replace(/\s+/g, ' ').trim()
  } catch {
    return ''
  }
}

const mediaUrl = (media: unknown): null | string => {
  if (!media || typeof media !== 'object') return null
  const url = (media as Media).url

  return typeof url === 'string' && url ? url : null
}

const relationTitle = (relation: unknown): string => {
  if (!relation || typeof relation !== 'object') return ''
  const title = (relation as { title?: unknown }).title

  return typeof title === 'string' ? title : ''
}

/**
 * Next's data cache silently skips an entry over 2 MB, so no one document may
 * be large: a description is cut at this many characters, on a word boundary.
 */
const DESCRIPTION_MAX = 3000

const clip = (text: string): string => {
  if (text.length <= DESCRIPTION_MAX) return text
  const cut = text.slice(0, DESCRIPTION_MAX)
  if (text[DESCRIPTION_MAX] === ' ') return cut
  const space = cut.lastIndexOf(' ')

  return space > 0 ? cut.slice(0, space) : cut
}

const join = (parts: (null | string | undefined)[]): string =>
  parts
    .map((part) => (part ?? '').trim())
    .filter(Boolean)
    .join(' ')

/** The dishes named in a meal plan's week, so "ragi dosa" finds the plan. */
const weekDishes = (plan: MealPlan): string =>
  Object.values(plan.thisWeek ?? {})
    .flatMap((day) =>
      day && typeof day === 'object'
        ? [day.breakfastMain, day.lunchMain, day.dinnerMain]
        : [],
    )
    .filter((dish): dish is string => typeof dish === 'string' && dish.trim() !== '')
    .join(' ')

const productDoc = (product: Product): SiteSearchDoc => ({
  audience: relationTitle(product.audience),
  category: CATEGORY_LABEL[product.category] ?? '',
  dbId: product.id,
  description: clip(plain(product.description)),
  id: `product:${product.id}`,
  image: mediaUrl(product.image),
  kind: 'product',
  points: (product.points ?? [])
    .map((row) => row.point)
    .filter(Boolean)
    .join(' · '),
  priceLead:
    typeof product.fromPrice === 'number' && product.fromPrice > 0 ? formatPaise(product.fromPrice) : null,
  title: product.title,
  url: productHref(product.slug),
})

const mealPlanDoc = (plan: MealPlan): SiteSearchDoc => ({
  audience: relationTitle(plan.audience),
  category: plan.category ? (CATEGORY_LABEL[plan.category] ?? '') : '',
  dbId: plan.id,
  description: clip(join([plan.description, weekDishes(plan)])),
  id: `mealPlan:${plan.id}`,
  image: mediaUrl(plan.image),
  kind: 'mealPlan',
  points: '',
  priceLead: null,
  title: plan.title,
  url: mealPlanPath(plan.slug),
})

const postDoc = (post: Post): SiteSearchDoc => ({
  audience: '',
  category: '',
  dbId: post.id,
  description: clip(join([post.meta?.description, plain(post.content)])),
  id: `post:${post.id}`,
  image: mediaUrl(post.heroImage) ?? mediaUrl(post.meta?.image),
  kind: 'post',
  points: '',
  priceLead: null,
  title: post.title,
  url: collectionHref('posts', post.slug),
})

const pageDoc = (page: Page): SiteSearchDoc => ({
  audience: '',
  category: '',
  dbId: page.id,
  description: clip(join([page.meta?.description, plain(page.hero?.richText)])),
  id: `page:${page.id}`,
  image: mediaUrl(page.hero?.media) ?? mediaUrl(page.meta?.image),
  kind: 'page',
  points: '',
  priceLead: null,
  title: page.title,
  url: page.slug === 'home' ? '/' : collectionHref('pages', page.slug),
})

/**
 * Turns the raw collections into search documents. A product that is switched
 * off is never indexed, and a meal plan with no sellable length is left out,
 * exactly as the meal plans page leaves it out.
 */
export const toSearchDocs = (raw: {
  mealPlans: MealPlan[]
  pages: Page[]
  posts: Post[]
  products: Product[]
}): SiteSearchDoc[] => [
  ...raw.products.filter((product) => product.available !== false).map(productDoc),
  ...raw.mealPlans.filter((plan) => normalizeMealPlan(plan).plans.length > 0).map(mealPlanDoc),
  ...raw.posts.map(postDoc),
  ...raw.pages.map(pageDoc),
]

/** Every document, read once and cached until a product or the search tag is revalidated. */
export const loadSearchDocs: () => Promise<SiteSearchDoc[]> = unstable_cache(
  async () => {
    const payload = await getPayload({ config: configPromise })
    const [products, mealPlans, posts, pages] = await Promise.all([
      payload.find({
        collection: 'products',
        depth: 1,
        pagination: false,
        where: { available: { equals: true } },
      }),
      payload.find({ collection: 'meal-plans', depth: 1, pagination: false }),
      payload.find({
        collection: 'posts',
        depth: 1,
        pagination: false,
        where: { _status: { equals: 'published' } },
      }),
      payload.find({
        collection: 'pages',
        depth: 1,
        pagination: false,
        where: { _status: { equals: 'published' } },
      }),
    ])

    return toSearchDocs({
      mealPlans: mealPlans.docs,
      pages: pages.docs,
      posts: posts.docs,
      products: products.docs,
    })
  },
  ['site-search-docs'],
  { tags: [SITE_SEARCH_TAG, 'products'] },
)

/* ------------------------------------------------------------------ search */

interface BuiltIndex {
  byId: Map<string, SiteSearchDoc>
  fingerprint: string
  index: MiniSearch<SiteSearchDoc>
}

/** The index for the latest documents; a changed set replaces it. */
let built: BuiltIndex | null = null

let builds = 0

/** How many times an index has been built. Tests use it to prove reuse. */
export const siteIndexBuilds = (): number => builds

/**
 * A cheap fingerprint of a set of documents (a 32-bit hash of their JSON plus
 * the count). Next hands back a freshly parsed array on every cache hit, so
 * the array's identity cannot tell whether the content changed; its content can.
 */
const fingerprintOf = (docs: SiteSearchDoc[]): string => {
  const json = JSON.stringify(docs)
  let hash = 5381
  for (let i = 0; i < json.length; i += 1) hash = ((hash << 5) + hash + json.charCodeAt(i)) | 0

  return `${docs.length}:${json.length}:${hash}`
}

const indexFor = (docs: SiteSearchDoc[]): BuiltIndex => {
  const fingerprint = fingerprintOf(docs)
  if (built?.fingerprint === fingerprint) return built

  const index = new MiniSearch<SiteSearchDoc>({
    fields: ['title', 'points', 'category', 'audience', 'description'],
    storeFields: [],
  })
  index.addAll(docs)
  builds += 1
  built = { byId: new Map(docs.map((doc) => [doc.id, doc])), fingerprint, index }

  return built
}

/**
 * Searches a set of documents. The query is trimmed and capped; every word
 * must match (as a word start, or within a small typo); a title counts most.
 */
export const searchDocs = (docs: SiteSearchDoc[], q: string, opts: SiteSearchOptions = {}): SiteSearchHit[] => {
  const query = q.trim().slice(0, SEARCH_MAX_LENGTH).trim()
  if (query.length < MIN_QUERY_LENGTH) return []

  const { byId, index } = indexFor(docs)
  const kinds = opts.kinds?.length ? new Set<SiteSearchKind>(opts.kinds) : null

  const results = index.search(query, {
    boost: { audience: 2, category: 2, description: 1, points: 2, title: 4 },
    combineWith: 'AND',
    filter: kinds
      ? (result) => {
          const doc = byId.get(result.id)

          return doc !== undefined && kinds.has(doc.kind)
        }
      : undefined,
    fuzzy: 0.2,
    prefix: true,
  })

  return results.slice(0, opts.limit ?? DEFAULT_LIMIT).flatMap((result) => {
    const doc = byId.get(result.id)

    return doc ? [{ ...doc, score: result.score }] : []
  })
}

/** The whole site search: the cached documents, searched. */
export const searchSite = async (q: string, opts?: SiteSearchOptions): Promise<SiteSearchHit[]> =>
  searchDocs(await loadSearchDocs(), q, opts)
