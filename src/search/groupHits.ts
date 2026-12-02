import type { SiteSearchHit } from './siteIndex'

export interface SiteSearchGroups {
  articles: SiteSearchHit[]
  mealPlans: SiteSearchHit[]
  products: SiteSearchHit[]
}

/**
 * Splits ranked hits into the three groups the suggestions list shows.
 * `budget` is the total number of rows: products take rows first, then meal
 * plans, then articles (posts and pages). Each group keeps its ranking.
 */
export const groupHits = (hits: SiteSearchHit[], budget: number): SiteSearchGroups => {
  let left = Math.max(0, Math.floor(budget))
  const take = (list: SiteSearchHit[]): SiteSearchHit[] => {
    const rows = list.slice(0, left)
    left -= rows.length

    return rows
  }

  const products = take(hits.filter((hit) => hit.kind === 'product'))
  const mealPlans = take(hits.filter((hit) => hit.kind === 'mealPlan'))
  const articles = take(hits.filter((hit) => hit.kind === 'post' || hit.kind === 'page'))

  return { articles, mealPlans, products }
}
