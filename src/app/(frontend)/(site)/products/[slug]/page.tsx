import { hasComboItems } from '@/utilities/productKind'
import type { Metadata } from 'next'
import configPromise from '@payload-config'
import { notFound } from 'next/navigation'
import { getPayload } from 'payload'
import { SiteJsonLd } from '@/components/SiteJsonLd'
import React from 'react'

import { slugifyTitle } from '@/collections/Products/hooks/autoProductSlug'
import { ProductCategoryView } from '@/components/Store/ProductCategoryView'
import { JsonLd } from '@/components/JsonLd'
import { ProductDetail } from '@/components/Store/ProductDetail'
import type { Product } from '@/payload-types'
import { isProductSellable } from '@/utilities/combos'
import { getSiteContact } from '@/utilities/siteContact'
import { getLowStockAt } from '@/utilities/lowStockAt'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { INDEXED, pageMetadata } from '@/utilities/pageMetadata'
import { PRODUCT_BACK_LABEL, productPageDescription } from '@/utilities/productPageCopy'
import { productPhotos } from '@/utilities/productPhotos'
import { hasShelfFilters, parseShelfState } from '@/utilities/productShelf'
import { fetchRelatedProducts } from '@/utilities/products'
import { breadcrumbJsonLd, productJsonLd } from '@/utilities/structuredData'
import {
  CATEGORY_LABEL,
  isProductCategory,
  PRODUCT_CATEGORY_COPY,
  productCategoryHref,
  productHref,
} from '@/utilities/productsCategoryCopy'

/**
 * The one route under /products: a category page or a product page.
 *
 * /products/<category> is a category page and /products/<slug> is a product's
 * own page, both served here. They cannot clash because a product slug can never
 * be one of the three category values (spec 0008, AC-7), so the slug is read as
 * a category first and, failing that, as a product. Anything that is neither
 * lands on the not found page.
 *
 * Live data on every request: a price, a duration or a pause the kitchen edits
 * is here the moment it saves.
 */
export const dynamic = 'force-dynamic'

/**
 * The product read by the slug in the address.
 *
 * The slug is put through the same address rule the collection's hook uses
 * before it is looked up, so a link that carries a stray space or an odd
 * capital — one shared before the slug was normalised, say — still finds its
 * product instead of reading as not found. Every stored slug is already clean,
 * so this is a no-op for the links the site writes itself.
 */
const findProduct = async (slug: string): Promise<null | Product> => {
  const payload = await getPayload({ config: configPromise })

  const found = await payload.find({
    collection: 'products',
    depth: 1,
    limit: 1,
    /* A paused product (Available off) is not on the site, so its page is not found. */
    where: {
      and: [{ available: { equals: true } }, { slug: { equals: slugifyTitle(slug) } }],
    },
  })

  return found.docs[0] ?? null
}

export async function generateMetadata({
  params,
  searchParams,
}: PageProps<'/products/[slug]'>): Promise<Metadata> {
  const { slug } = await params
  const state = parseShelfState(await searchParams)

  if (isProductCategory(slug)) {
    const copy = PRODUCT_CATEGORY_COPY[slug]

    return {
      ...pageMetadata({
        description: copy.metaDescription,
        imageAlt: copy.shareImageAlt,
        path: productCategoryHref(slug),
        shareDescription: copy.shareDescription,
        title: copy.metaTitle,
        twitterDescription: copy.twitterDescription,
        twitterImageAlt: copy.twitterImageAlt,
      }),
      /* A filtered shelf is a view of one page, not a page of its own: the
         canonical stays on the shelf and a filtered view stays out of the
         index (design.md §6.19). Paging is left alone. */
      robots: hasShelfFilters(state, slug) ? { follow: true, index: false } : INDEXED,
    }
  }

  const product = await findProduct(slug)

  if (!product) return {}

  /* Trimmed: a title saved with a stray space would print "Name  | UNAVE". */
  const title = product.title.trim()
  const description = productPageDescription(title)

  return {
    alternates: { canonical: productHref(product.slug) },
    description,
    openGraph: mergeOpenGraph({
      description,
      title,
      url: productHref(product.slug),
    }),
    title,
  }
}

export default async function ProductsSegmentPage(props: PageProps<'/products/[slug]'>) {
  const { slug } = await props.params

  if (isProductCategory(slug)) {
    return <ProductCategoryView category={slug} searchParams={await props.searchParams} />
  }

  const found = await findProduct(slug)

  if (!found) notFound()

  /* A combo shows a photo of each thing inside it, and those photos sit one
     level deeper than the product read above, so a combo is read again with
     its items' images populated. Every other product keeps the lighter read. */
  const product =
    hasComboItems(found)
      ? await (await getPayload({ config: configPromise })).findByID({
          collection: 'products',
          depth: 2,
          id: found.id,
        })
      : found

  const whatsapp = (await getSiteContact())?.whatsapp ?? null
  const [related, lowStockAt] = await Promise.all([fetchRelatedProducts(product), getLowStockAt()])

  /* A meal plan's "How your plan works" falls back to the shared text, so
     only a plan reads the Product page global. */
  const planHowItWorks =
    product.type === 'plan'
      ? ((
          await (await getPayload({ config: configPromise }))
            .findGlobal({ depth: 0, slug: 'product-page' })
            .catch(() => null)
        )?.planHowItWorks ?? null)
      : null

  const category = product.category ? CATEGORY_LABEL[product.category] : undefined

  return (
    <>
      {/* The product with its price and stock (so search can show them), and the
          same trail the visible breadcrumbs show. */}
      <SiteJsonLd />
      <JsonLd
        data={[
          productJsonLd(product, {
            available: isProductSellable(product),
            category,
            description: productPageDescription(product.title.trim()),
            images: productPhotos(product),
          }),
          breadcrumbJsonLd([
            { href: '/products', label: PRODUCT_BACK_LABEL },
            ...(product.category && category
              ? [{ href: productCategoryHref(product.category), label: category }]
              : []),
            { href: productHref(product.slug), label: product.title.trim() },
          ]),
        ]}
      />
      <ProductDetail
        lowStockAt={lowStockAt}
        planHowItWorks={planHowItWorks}
        product={product}
        related={related}
        whatsapp={whatsapp}
      />
    </>
  )
}
