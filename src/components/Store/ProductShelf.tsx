import React from 'react'

import { Cta } from '@/components/Cta'
import { Pagination } from '@/components/Pagination'
import { ProductCard } from '@/components/Store/ProductCard'
import { ProductShelfControls, type FacetOption } from '@/components/Store/ProductShelfControls'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import type { ProductCategoryValue } from '@/utilities/productsCategoryCopy'
import {
  SHELF_PER_PAGE,
  EMPTY_SHELF,
  hasShelfFilters,
  shelfHref,
  type ShelfResult,
  type ShelfState,
} from '@/utilities/productShelf'
import {
  PRODUCTS_CTA_MESSAGE,
  PRODUCTS_EMPTY_BODY,
  PRODUCTS_EMPTY_HEADING,
  SHELF_CLEAR,
  SHELF_EMPTY_BODY,
  SHELF_EMPTY_HEADING,
  shelfResultsLine,
} from '@/utilities/productsCopy'
import { whatsappHref } from '@/utilities/whatsapp'

/**
 * The shelf itself: controls, grid, words and pages (design.md §6.19).
 *
 * `/products` and the three category pages render through here, so a filter, a
 * sort, a page length and an empty state behave the same on all four. The
 * grid is server rendered from a real database query, and the pagination is
 * ordinary links carrying the current filters, so every page of every filtered
 * shelf has its own address.
 *
 * Two empty states, so the words never lie (spec 0008, AC-3): one when the
 * filters matched nothing — the shelf is not empty, the question was — and one
 * when the shelf genuinely has nothing to show.
 */
export const ProductShelf: React.FC<{
  /** The audience filter's choices, read from the admin's list. */
  audiences?: FacetOption[]
  basePath: string
  /** Set on a category page, where the category is the page and not a filter. */
  category?: ProductCategoryValue
  /**
   * Cards that open the grid ahead of the products (a category page's meal
   * plans), so everything on the shelf sits in the one grid. When there are
   * any, the shelf is never empty and skips its empty state.
   */
  leading?: { key: string; node: React.ReactNode }[]
  /** With fewer than this many left, a card says "Only N left". */
  lowStockAt?: number
  result: ShelfResult
  /** Category pages browse by subcategory tiles instead of the filter bar. */
  showControls?: boolean
  state: ShelfState
  whatsapp: null | string
}> = ({ audiences, basePath, category, leading = [], lowStockAt, result, showControls = true, state, whatsapp }) => {
  const filtered = hasShelfFilters(state, category)

  const first = result.totalDocs === 0 ? 0 : (result.page - 1) * SHELF_PER_PAGE + 1
  const last = Math.min(result.page * SHELF_PER_PAGE, result.totalDocs)

  return (
    <div>
      {showControls ? (
        <ProductShelfControls
          audiences={audiences}
          basePath={basePath}
          fixedCategory={category}
          state={state}
        />
      ) : null}
      {result.docs.length > 0 || leading.length > 0 ? (
        <>
          {result.docs.length > 0 ? (
            <p className="text-ink-600 mt-6 text-sm font-semibold">
              {shelfResultsLine(first, last, result.totalDocs)}
            </p>
          ) : null}

          <ul
            aria-label="Products"
            className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4"
          >
            {leading.map((item) => (
              <li className="min-w-0" key={item.key}>
                {item.node}
              </li>
            ))}
            {result.docs.map((product) => (
              <li className="min-w-0" key={product.id}>
                <ProductCard
                  lowStockAt={lowStockAt}
                  product={product}
                  returnPath={shelfHref(basePath, state)}
                  sizes="(min-width: 64rem) 25vw, (min-width: 48rem) 30vw, 45vw"
                />
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="border-line mx-auto mt-8 max-w-[52ch] rounded-2xl border p-8 text-center">
          <h3 className="text-h3">{filtered ? SHELF_EMPTY_HEADING : PRODUCTS_EMPTY_HEADING}</h3>

          <p className="text-body text-ink-600 mt-3">
            {filtered ? SHELF_EMPTY_BODY : PRODUCTS_EMPTY_BODY}
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {filtered ? (
              <Cta href={shelfHref(basePath, EMPTY_SHELF)} variant="secondary">
                {SHELF_CLEAR}
              </Cta>
            ) : null}

            {whatsapp ? (
              <Cta
                href={whatsappHref(whatsapp)}
                rel="noopener noreferrer"
                target="_blank"
                variant="primary"
              >
                <WhatsAppIcon className="size-4" />
                {PRODUCTS_CTA_MESSAGE}
              </Cta>
            ) : null}
          </div>
        </div>
      )}
      <Pagination
        hrefFor={(page) => shelfHref(basePath, state, { page })}
        page={result.page}
        totalPages={result.totalPages}
      />{' '}
    </div>
  )
}
