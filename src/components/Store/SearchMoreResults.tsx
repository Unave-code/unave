import Link from 'next/link'
import React from 'react'

import type { SiteSearchGroups } from '@/search/groupHits'
import type { SiteSearchHit } from '@/search/siteIndex'
import {
  SEARCH_ARTICLES_HEADING,
  SEARCH_KIND_LABEL,
  SEARCH_MEAL_PLANS_HEADING,
} from '@/utilities/productsCopy'

/**
 * What else a search found besides products: meal plans, then blog posts and
 * pages. Each group is a quiet list of links under the grid, every row at
 * least 44px tall, with no button, so the page's one primary action stays the
 * one in its opening band. Renders nothing when neither group has a match.
 */
type Props = { groups: Pick<SiteSearchGroups, 'articles' | 'mealPlans'> }

const Group = ({ heading, hits }: { heading: string; hits: SiteSearchHit[] }) => {
  if (hits.length === 0) return null

  return (
    <section aria-label={heading} className="mt-10">
      <h2 className="text-h3 text-ink-900 font-display">{heading}</h2>
      <ul className="border-line divide-line mt-3 divide-y border-t border-b">
        {hits.map((hit) => (
          <li key={`${hit.kind}:${hit.dbId}`}>
            <Link
              className="text-ink-900 flex min-h-11 flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 hover:text-green-700 focus-visible:ring-[3px] focus-visible:ring-green-500 focus-visible:outline-none motion-reduce:transition-none"
              href={hit.url}
            >
              <span className="font-bold underline-offset-2 hover:underline">{hit.title}</span>
              <span className="text-ink-600 text-sm">
                {SEARCH_KIND_LABEL[hit.kind as keyof typeof SEARCH_KIND_LABEL] ?? ''}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

export const SearchMoreResults = ({ groups }: Props) => {
  if (groups.mealPlans.length === 0 && groups.articles.length === 0) return null

  return (
    <div>
      <Group heading={SEARCH_MEAL_PLANS_HEADING} hits={groups.mealPlans} />
      <Group heading={SEARCH_ARTICLES_HEADING} hits={groups.articles} />
    </div>
  )
}
