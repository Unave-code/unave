import { fetchAudiences } from '@/utilities/audiences'
import type { Metadata } from 'next'
import { LayoutGrid } from 'lucide-react'
import Link from 'next/link'
import React from 'react'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { CategoryTiles, type CategoryTile } from '@/components/CategoryTiles'
import { Cta } from '@/components/Cta'
import { JsonLd } from '@/components/JsonLd'
import { Faq } from '@/components/home/Faq'
import { Section } from '@/components/home/Section'
import { ProductShelf } from '@/components/Store/ProductShelf'
import { SearchMoreResults } from '@/components/Store/SearchMoreResults'
import { groupHits } from '@/search/groupHits'
import { searchSite } from '@/search/siteIndex'
import { getSiteContact } from '@/utilities/siteContact'
import { getLowStockAt } from '@/utilities/lowStockAt'
import {
  CATEGORY_LABEL,
  PRODUCT_CATEGORY_VALUES,
  productCategoryHref,
  productHref,
} from '@/utilities/productsCategoryCopy'
import { shelfSchema } from '@/utilities/ownerSchema'
import { INDEXED } from '@/utilities/pageMetadata'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import {
  fetchProductShelf,
  hasShelfFilters,
  parseShelfState,
  type ShelfSearchParams,
} from '@/utilities/productShelf'
import {
  PRODUCTS_CTA_BROWSE,
  PRODUCTS_FAQ,
  PRODUCTS_FAQ_HEADING,
  PRODUCTS_GRID_HEADING,
  PRODUCTS_HERO_EYEBROW,
  PRODUCTS_HERO_HEADLINE,
  PRODUCTS_HERO_HEADLINE_ACCENT,
  PRODUCTS_HERO_SUB,
  PRODUCTS_PAGE_DESCRIPTION,
  PRODUCTS_PAGE_TITLE,
  SEARCH_CRUMB,
  SEARCH_CTA_BROWSE,
  SEARCH_HERO_EYEBROW,
  SEARCH_HERO_HEADLINE,
  SEARCH_OTHER_SHELVES,
  searchHeroSub,
  searchPageTitle,
} from '@/utilities/productsCopy'

/**
 * The products shelf (spec 0007, AC-1 and AC-2; design.md §6.19), laid out like
 * the category pages: a photograph band, the range tiles, the shelf, then the
 * questions. Anyone can look, no account asked for.
 *
 * The shelf reads live product rows and its search, filters, sort and page all
 * live in the address. The header search lands here. The page never shows the
 * filter bar, in a search or out of one: the range tiles are the way to narrow
 * the shelf.
 *
 * A search (`?q=`) opens like a category page over the same photograph: a
 * Search breadcrumb, the query as the gold headline, how many
 * products matched, and the other shelves under the grid.
 */
export const dynamic = 'force-dynamic'

const HEADER_IMAGE = '/images/products-hero.jpg'
const FAQ_IMAGE = { alt: 'A home-style meal cooked in the UNAVE kitchen', src: '/images/category-healthy.jpg' }

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<ShelfSearchParams>
}): Promise<Metadata> {
  const state = parseShelfState(await searchParams)
  const { q } = state

  return {
    alternates: { canonical: '/products' },
    description: PRODUCTS_PAGE_DESCRIPTION,
    openGraph: mergeOpenGraph({
      description: PRODUCTS_PAGE_DESCRIPTION,
      title: PRODUCTS_PAGE_TITLE,
      url: '/products',
    }),
    /* The shelf is indexed; a search or filtered view of it is not (design.md
       §6.19). Paging is left alone. */
    robots: hasShelfFilters(state) ? { follow: true, index: false } : INDEXED,
    title: q ? searchPageTitle(q) : PRODUCTS_PAGE_TITLE,
  }
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<ShelfSearchParams>
}) {
  const state = parseShelfState(await searchParams)

  const [result, audiences, lowStockAt, more] = await Promise.all([
    fetchProductShelf(state),
    fetchAudiences(),
    getLowStockAt(),
    /* A search also looks for meal plans, posts and pages, shown under the grid. */
    state.q
      ? searchSite(state.q, { kinds: ['mealPlan', 'post', 'page'], limit: 6 }).catch((error: unknown) => {
          /* The shelf is the page; a broken index only costs the extra sections. */
          console.error('Site search failed on the products page', error)
          return []
        })
      : Promise.resolve([]),
  ])
  const moreGroups = groupHits(more, 6)

  const whatsapp = (await getSiteContact())?.whatsapp ?? null

  const filtered = hasShelfFilters(state)
  const query = state.q
  const crumbs = [
    { href: '/', label: 'Home' },
    { href: '/products', label: 'Products' },
    ...(query ? [{ href: `/products?q=${encodeURIComponent(query)}`, label: SEARCH_CRUMB }] : []),
  ]
  const tiles: CategoryTile[] = [
    { current: !filtered, href: '/products', icon: LayoutGrid, key: 'all', title: 'All' },
    ...PRODUCT_CATEGORY_VALUES.map((category) => ({
      category,
      href: productCategoryHref(category),
      key: category,
      title: CATEGORY_LABEL[category],
    })),
  ]

  return (
    <main>
      {/* One @graph, like the category pages. The list names the first page of
          the whole shelf, so a search, filter or later page leaves it out. */}
      <JsonLd
        data={shelfSchema({
          crumbs,
          description: PRODUCTS_PAGE_DESCRIPTION,
          faq: PRODUCTS_FAQ,
          image: HEADER_IMAGE,
          items:
            filtered || result.page > 1
              ? []
              : result.docs.flatMap((product) =>
                  product.slug ? [{ href: productHref(product.slug), name: product.title.trim() }] : [],
                ),
          listId: 'products',
          listName: 'UNAVE products',
          name: PRODUCTS_PAGE_TITLE,
          path: '/products',
          total: result.totalDocs,
        })}
      />

      <Section
        className="opening-band relative overflow-hidden bg-green-900 md:py-20"
        /* The photograph keeps its left side empty for the words, so the crop and the
           scrim are set to leave the produce on the right in view. */
        image={{ className: 'object-[65%_bottom]', priority: true, src: HEADER_IMAGE }}
        overlay="photo-scrim-side"
        tone="green"
      >
        <div className="relative max-w-[34rem]">
          <Breadcrumbs
            className="mb-4"
            items={crumbs.map((crumb, index) =>
              index === crumbs.length - 1 ? { label: crumb.label } : crumb,
            )}
            tone="onDark"
          />

          {/* The eyebrow sits inside the h1 so the heading names the page's query. */}
          {query ? (
            <h1 className="text-display text-balance">
              <span className="text-eyebrow text-gold-400 mb-4 block uppercase">{SEARCH_HERO_EYEBROW}</span>
              {SEARCH_HERO_HEADLINE}{' '}
              <span className="text-gold-400 break-words italic">“{query}”</span>
            </h1>
          ) : (
            <h1 className="text-display text-balance">
              <span className="text-eyebrow text-gold-400 mb-4 block uppercase">{PRODUCTS_HERO_EYEBROW}</span>
              {PRODUCTS_HERO_HEADLINE}{' '}
              <span className="text-gold-400 whitespace-nowrap italic">
                {PRODUCTS_HERO_HEADLINE_ACCENT}
              </span>
            </h1>
          )}

          <p className="text-lead text-cream/85 mt-6 max-w-[52ch]">
            {query ? searchHeroSub(query, result.totalDocs) : PRODUCTS_HERO_SUB}
          </p>

          {query && result.totalDocs === 0 ? null : (
            <div className="mt-8">
              <Cta href="#products" variant="onDark">
                {query ? SEARCH_CTA_BROWSE : PRODUCTS_CTA_BROWSE}
              </Cta>
            </div>
          )}
        </div>
      </Section>

      <Section id="products" tone="tint">
        <h2 className="sr-only">{PRODUCTS_GRID_HEADING}</h2>

        <CategoryTiles className="mb-8 px-6 md:mb-10" label="Product ranges" tiles={tiles} />

        <ProductShelf
          audiences={audiences.map((audience) => ({ label: audience.title, value: audience.slug }))}
          basePath="/products"
          lowStockAt={lowStockAt}
          result={result}
          showControls={false}
          state={state}
          whatsapp={whatsapp}
        />

        {query ? <SearchMoreResults groups={moreGroups} /> : null}

        {query ? (
          <div className="border-line mt-10 border-t pt-6">
            <p className="text-body text-ink-600">
              {SEARCH_OTHER_SHELVES}{' '}
              {PRODUCT_CATEGORY_VALUES.map((value, index) => (
                <React.Fragment key={value}>
                  <Link
                    className="text-green-700 font-bold underline hover:text-green-600 focus-visible:ring-[3px] focus-visible:ring-green-500 focus-visible:outline-none"
                    href={productCategoryHref(value)}
                  >
                    {CATEGORY_LABEL[value]}
                  </Link>
                  {index < PRODUCT_CATEGORY_VALUES.length - 1 ? ' · ' : ''}
                </React.Fragment>
              ))}
            </p>
          </div>
        ) : null}
      </Section>

      <Faq heading={PRODUCTS_FAQ_HEADING} image={FAQ_IMAGE} items={PRODUCTS_FAQ} />
    </main>
  )
}
