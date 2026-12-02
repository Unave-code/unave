/**
 * The shape of GET /api/site-search, kept apart from the index itself so the
 * header's client code can name it without pulling Payload into the browser.
 * The route builds its body against these types, so the two cannot drift.
 */

export type SiteSearchSuggestionKind = 'mealPlan' | 'page' | 'post' | 'product'

export interface SiteSearchSuggestion {
  id: string
  kind: SiteSearchSuggestionKind
  title: string
  url: string
  image: null | string
  /** A product's "from" price such as ₹249; everything else has none. */
  priceLead: null | string
}

export interface SiteSearchResponse {
  q: string
  total: number
  groups: {
    articles: SiteSearchSuggestion[]
    mealPlans: SiteSearchSuggestion[]
    products: SiteSearchSuggestion[]
  }
}
