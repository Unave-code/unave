import { fetchAudiences } from '@/utilities/audiences'
import type { Metadata } from 'next'
import React from 'react'

import { Breadcrumbs } from '@/components/Breadcrumbs'
import { CategoryTiles, type CategoryTile } from '@/components/CategoryTiles'
import { Cta } from '@/components/Cta'
import { JsonLd } from '@/components/JsonLd'
import { Faq } from '@/components/home/Faq'
import { Section } from '@/components/home/Section'
import { ProductShelf } from '@/components/Store/ProductShelf'
import type { Footer } from '@/payload-types'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { getLowStockAt } from '@/utilities/lowStockAt'
import {
  CATEGORY_LABEL,
  PRODUCT_CATEGORY_VALUES,
  productCategoryHref,
} from '@/utilities/productsCategoryCopy'
import { breadcrumbJsonLd, faqJsonLd, webPageJsonLd } from '@/utilities/structuredData'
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
} from '@/utilities/productsCopy'

/**
 * The products shelf (spec 0007, AC-1 and AC-2; design.md §6.19), laid out like
 * the category pages: a photograph band, the range tiles, the shelf, then the
 * questions. Anyone can look, no account asked for.
 *
 * The shelf reads live product rows and its search, filters, sort and page all
 * live in the address. The header search lands here, so the filter bar appears
 * whenever a search or filter is active, and clearing it brings the tiles back
 * on their own.
 */
export const dynamic = 'force-dynamic'

const HEADER_IMAGE = '/images/hero-table.jpg'
const FAQ_IMAGE = { alt: 'A home-style meal cooked in the UNAVE kitchen', src: '/images/category-healthy.jpg' }

export const metadata: Metadata = {
  description: PRODUCTS_PAGE_DESCRIPTION,
  openGraph: mergeOpenGraph({
    description: PRODUCTS_PAGE_DESCRIPTION,
    title: PRODUCTS_PAGE_TITLE,
    url: '/products',
  }),
  /* Hidden from search engines, in every view. Links are still followed, so
     the product pages stay discoverable. Leave it crawlable in robots.txt: a
     blocked page's noindex is never read. */
  robots: { follow: true, index: false },
  title: PRODUCTS_PAGE_TITLE,
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<ShelfSearchParams>
}) {
  const state = parseShelfState(await searchParams)

  const [result, audiences, lowStockAt] = await Promise.all([
    fetchProductShelf(state),
    fetchAudiences(),
    getLowStockAt(),
  ])

  const footer = (await getCachedGlobal('footer', 1)()) as Footer | null
  const whatsapp = footer?.contact?.whatsapp ?? null

  const filtered = hasShelfFilters(state)
  const crumbs = [
    { href: '/', label: 'Home' },
    { href: '/products', label: 'Products' },
  ]
  const tiles: CategoryTile[] = [
    { current: !filtered, href: '/products', key: 'all', title: 'All' },
    ...PRODUCT_CATEGORY_VALUES.map((category) => ({
      category,
      href: productCategoryHref(category),
      key: category,
      title: CATEGORY_LABEL[category],
    })),
  ]

  return (
    <main>
      <JsonLd
        data={[
          webPageJsonLd('CollectionPage', '/products', PRODUCTS_PAGE_TITLE, PRODUCTS_PAGE_DESCRIPTION),
          breadcrumbJsonLd(crumbs),
          faqJsonLd(PRODUCTS_FAQ),
        ]}
      />

      <Section
        className="opening-band relative overflow-hidden bg-green-900 md:py-32"
        image={{ priority: true, src: HEADER_IMAGE }}
        tone="green"
      >
        <div className="relative max-w-[46rem]">
          <Breadcrumbs
            className="mb-4"
            items={[crumbs[0], { label: crumbs[1].label }]}
            tone="onDark"
          />

          {/* The eyebrow sits inside the h1 so the heading names the page's query. */}
          <h1 className="text-display text-balance">
            <span className="text-eyebrow text-gold-400 mb-4 block uppercase">{PRODUCTS_HERO_EYEBROW}</span>
            {PRODUCTS_HERO_HEADLINE}{' '}
            <span className="text-gold-400 whitespace-nowrap italic">
              {PRODUCTS_HERO_HEADLINE_ACCENT}
            </span>
          </h1>

          <p className="text-lead text-cream/85 mt-6 max-w-[52ch]">{PRODUCTS_HERO_SUB}</p>

          <div className="mt-8">
            <Cta href="#products" variant="onDark">
              {PRODUCTS_CTA_BROWSE}
            </Cta>
          </div>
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
          showControls={filtered}
          state={state}
          whatsapp={whatsapp}
        />
      </Section>

      <Faq heading={PRODUCTS_FAQ_HEADING} image={FAQ_IMAGE} items={PRODUCTS_FAQ} />
    </main>
  )
}
