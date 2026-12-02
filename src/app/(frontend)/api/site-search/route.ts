import { groupHits } from '@/search/groupHits'
import type { SiteSearchGroups } from '@/search/groupHits'
import { searchSite } from '@/search/siteIndex'
import type { SiteSearchHit } from '@/search/siteIndex'
import type { SiteSearchResponse, SiteSearchSuggestion } from '@/search/suggestion'
import { SEARCH_MAX_LENGTH } from '@/utilities/productShelf'

/**
 * The search suggestions under the header box: GET /api/site-search?q=&limit=.
 * The query is trimmed and capped; under two characters answers nothing. The
 * limit is the total row budget (1 to 10, default 6), products first.
 */

export const dynamic = 'force-dynamic'

const DEFAULT_LIMIT = 6
const MAX_LIMIT = 10

const trimHit = (hit: SiteSearchHit): SiteSearchSuggestion => ({
  id: hit.id,
  image: hit.image,
  kind: hit.kind,
  priceLead: hit.priceLead,
  title: hit.title,
  url: hit.url,
})

const respond = (q: string, groups: SiteSearchGroups): Response => {
  const body: SiteSearchResponse = {
    groups: {
      articles: groups.articles.map(trimHit),
      mealPlans: groups.mealPlans.map(trimHit),
      products: groups.products.map(trimHit),
    },
    q,
    total: groups.articles.length + groups.mealPlans.length + groups.products.length,
  }

  return Response.json(body, { headers: { 'Cache-Control': 'public, max-age=30' } })
}

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams
  const q = (params.get('q') ?? '').trim().slice(0, SEARCH_MAX_LENGTH).trim()
  const asked = Number.parseInt(params.get('limit') ?? '', 10)
  const limit = Number.isFinite(asked) ? Math.min(MAX_LIMIT, Math.max(1, asked)) : DEFAULT_LIMIT

  if (q.length < 2) return respond(q, { articles: [], mealPlans: [], products: [] })

  const hits = await searchSite(q)

  return respond(q, groupHits(hits, limit))
}
