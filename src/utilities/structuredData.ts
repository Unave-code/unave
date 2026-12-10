import type { Media, Product } from '@/payload-types'

import { getServerSideURL } from './getURL'
import type { SiteContact } from './siteContact'
import { whatsappHref } from './whatsapp'

/**
 * Schema.org JSON-LD for the public pages (design.md §13).
 *
 * One builder per kind of node, so the kitchen's name, city and contact details
 * are described the same way on every page that mentions them. Contact facts come
 * from Website → Site settings, the same source the contact page and the footer read,
 * so a phone number edited in the admin changes the markup too. A field the
 * kitchen has not filled in is left out rather than guessed.
 */

export const BRAND_NAME = 'UNAVE'
export const BRAND_CITY = 'Chennai'

/** The one sentence that says what UNAVE is, wherever a page needs it. */
export const BRAND_DESCRIPTION =
  'UNAVE is a cloud kitchen in Chennai that cooks ready-to-eat home-style meals, prepares ready-to-cook food and packs fresh produce in its own kitchen, then delivers it to your door.'

const KITCHEN_DESCRIPTION =
  'UNAVE offers healthy food delivery in Chennai: nutrition-conscious and diabetes-conscious ready-to-eat meals, ready-to-cook vegetables and fresh produce, cooked in our own kitchen and delivered on schedule.'

type Contact = SiteContact | null | undefined

/** The business's registrations and profiles, as staff keep them for the footer. */
export type KitchenRecords = {
  fssaiNumber?: null | string
  gstNumber?: null | string
  profiles?: (null | string | undefined)[]
}

const LANGUAGES = ['English', 'Tamil']

const siteUrl = (): string => getServerSideURL().replace(/\/$/, '')

const kitchenId = (): string => `${siteUrl()}/#kitchen`
const websiteId = (): string => `${siteUrl()}/#website`
const organizationId = (): string => `${siteUrl()}/#organization`

/** The three shelves, as the category pages name them. */
const CATALOGUE = [
  { name: 'Ready to Eat', path: '/products/ready-to-eat' },
  { name: 'Ready to Cook', path: '/products/ready-to-cook' },
  { name: 'Fresh from Produce', path: '/products/fresh-from-produce' },
] as const

const absolute = (path: string): string => (path.startsWith('http') ? path : `${siteUrl()}${path}`)

/** The kitchen as a business: who it is, where it cooks and how to reach it. */
/**
 * The kitchen node. `areaNames` are the delivery areas staff keep in the admin;
 * with none listed the kitchen says it serves the city.
 */
export const kitchenJsonLd = (
  contact?: Contact,
  areaNames: string[] = [],
  records: KitchenRecords = {},
) => {
  const phone = contact?.phone?.trim()
  const email = contact?.email?.trim()
  const address = contact?.address?.trim()
  const whatsapp = contact?.whatsapp?.trim()
  const gst = records.gstNumber?.trim()
  // All zeros is the footer field's placeholder, not a licence.
  const fssai = records.fssaiNumber?.trim().replace(/^0+$/, '')
  const profiles = (records.profiles ?? []).map((url) => url?.trim()).filter(Boolean)

  return {
    '@context': 'https://schema.org',
    '@type': 'FoodEstablishment',
    '@id': kitchenId(),
    name: BRAND_NAME,
    alternateName: 'UNAVE cloud kitchen',
    description: KITCHEN_DESCRIPTION,
    url: `${siteUrl()}/`,
    logo: absolute('/favicon-192.png'),
    image: absolute('/og.jpg'),
    servesCuisine: ['Indian', 'Healthy', 'Homestyle'],
    areaServed:
      areaNames.length > 0
        ? areaNames.map((name) => ({
            '@type': 'Place',
            name: `${name}, ${BRAND_CITY}`,
            containedInPlace: { '@type': 'City', name: BRAND_CITY },
          }))
        : { '@type': 'City', name: BRAND_CITY },
    parentOrganization: { '@id': organizationId() },
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'UNAVE products',
      itemListElement: CATALOGUE.map((shelf) => ({
        '@type': 'OfferCatalog',
        name: shelf.name,
        url: absolute(shelf.path),
      })),
    },
    potentialAction: {
      '@type': 'OrderAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: absolute('/products'),
        actionPlatform: ['https://schema.org/DesktopWebPlatform', 'https://schema.org/MobileWebPlatform'],
      },
    },
    ...(address
      ? {
          address: {
            '@type': 'PostalAddress',
            streetAddress: address,
            addressLocality: BRAND_CITY,
            addressRegion: 'Tamil Nadu',
            addressCountry: 'IN',
          },
        }
      : {}),
    ...(phone ? { telephone: phone } : {}),
    ...(email ? { email } : {}),
    ...(phone || email
      ? {
          contactPoint: [
            {
              '@type': 'ContactPoint',
              contactType: 'customer service',
              areaServed: 'IN',
              availableLanguage: LANGUAGES,
              ...(phone ? { telephone: phone } : {}),
              ...(email ? { email } : {}),
              ...(whatsapp ? { url: whatsappHref(whatsapp) } : {}),
            },
            ...(phone
              ? [
                  {
                    '@type': 'ContactPoint',
                    contactType: 'sales',
                    areaServed: BRAND_CITY,
                    availableLanguage: LANGUAGES,
                    telephone: phone,
                  },
                ]
              : []),
          ],
        }
      : {}),
    ...(gst ? { taxID: gst } : {}),
    ...(fssai
      ? { identifier: { '@type': 'PropertyValue', propertyID: 'FSSAI License No.', value: fssai } }
      : {}),
    ...(profiles.length ? { sameAs: profiles } : {}),
  }
}

/** The company behind the kitchen; the website's publisher. */
export const organizationJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': organizationId(),
  name: BRAND_NAME,
  url: `${siteUrl()}/`,
  logo: absolute('/favicon-192.png'),
  description: BRAND_DESCRIPTION,
})

export const websiteJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': websiteId(),
  name: BRAND_NAME,
  url: `${siteUrl()}/`,
  publisher: { '@id': organizationId() },
  inLanguage: 'en-IN',
})

/** The share image as a page's primary image, with its size. */
const SHARE_IMAGE = { '@type': 'ImageObject', height: 630, width: 1200 }

/** The homepage itself: part of the website, about the kitchen. */
export const homePageJsonLd = (name: string, description: string) => ({
  '@context': 'https://schema.org',
  '@type': 'WebPage',
  '@id': `${siteUrl()}/#webpage`,
  url: `${siteUrl()}/`,
  name,
  description,
  inLanguage: 'en-IN',
  isPartOf: { '@id': websiteId() },
  about: { '@id': kitchenId() },
  primaryImageOfPage: { ...SHARE_IMAGE, url: absolute('/og.jpg') },
})

/** A page about the kitchen itself (about, contact) or a shelf, tied to the business node. */
export const webPageJsonLd = (
  type: 'AboutPage' | 'CollectionPage' | 'ContactPage' | 'WebPage',
  path: string,
  name: string,
  description: string,
  options: {
    breadcrumb?: boolean
    image?: string
    /** 'kitchen' for a page about the business; otherwise the id of the node it lists. */
    mainEntity?: string
  } = {},
) => ({
  '@context': 'https://schema.org',
  '@type': type,
  '@id': `${absolute(path)}#webpage`,
  name,
  description,
  url: absolute(path),
  inLanguage: 'en-IN',
  isPartOf: { '@id': websiteId() },
  about: { '@id': kitchenId() },
  ...(options.mainEntity
    ? { mainEntity: { '@id': options.mainEntity === 'kitchen' ? kitchenId() : absolute(options.mainEntity) } }
    : {}),
  ...(options.breadcrumb ? { breadcrumb: { '@id': `${absolute(path)}#breadcrumb` } } : {}),
  primaryImageOfPage: options.image
    ? { '@type': 'ImageObject', url: absolute(options.image) }
    : { ...SHARE_IMAGE, url: absolute('/og.jpg') },
})

export type BreadcrumbStep = { href: string; label: string }

/**
 * The same trail the visible breadcrumbs show; every step carries its address.
 * The list takes the last step's address plus #breadcrumb as its id, so a
 * page node can point at it.
 */
export const breadcrumbJsonLd = (steps: BreadcrumbStep[]) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  ...(steps.length ? { '@id': `${absolute(steps[steps.length - 1].href)}#breadcrumb` } : {}),
  itemListElement: steps.map((step, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: step.label,
    item: absolute(step.href),
  })),
})

export const faqJsonLd = (items: readonly { answer: string; question: string }[]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: items.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: { '@type': 'Answer', text: item.answer },
  })),
})

export const itemListJsonLd = (
  name: string,
  items: { href: string; name: string }[],
  options: { path?: string; total?: number } = {},
) => ({
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  ...(options.path ? { '@id': absolute(options.path) } : {}),
  name,
  ...(options.total ? { numberOfItems: options.total } : {}),
  itemListElement: items.map((item, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: item.name,
    url: absolute(item.href),
  })),
})

/**
 * A category page's range with its price span. Each entry of `prices` holds one
 * product's or plan's prices in rupees. With nothing priced there is no node.
 * No rating: the site collects no reviews, so there is none to report.
 */
export const rangeJsonLd = (
  path: string,
  range: { category: string; description: string; name: string },
  prices: number[][],
  image?: string,
) => {
  const priced = prices.filter((item) => item.length > 0)
  if (priced.length === 0) return null
  const all = priced.flat()

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${absolute(path)}#range`,
    ...range,
    url: absolute(path),
    image: absolute(image ?? '/og.jpg'),
    brand: { '@type': 'Brand', name: BRAND_NAME },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'INR',
      lowPrice: Math.min(...all).toFixed(2),
      highPrice: Math.max(...all).toFixed(2),
      offerCount: priced.length,
      url: absolute(path),
      seller: { '@id': organizationId() },
    },
  }
}

/** Paise to the decimal rupee string schema.org expects for a price ("499.00"). */
const rupees = (paise: number): string => (paise / 100).toFixed(2)

const validPaise = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 1

/**
 * One product's own page as a schema.org Product, so search can show its price
 * and whether it can be ordered. Every price comes from the product record (in
 * paise, as the database keeps it); a product sold in sizes or by duration gets
 * one offer per size or duration, named the way the page names it. A product
 * with no price it can be bought at gets no offers rather than an invented one,
 * and nothing here claims a rating or a review the kitchen does not have.
 */
export const productJsonLd = (
  product: Pick<
    Product,
    'compareAtPrice' | 'durations' | 'packSize' | 'price' | 'sizes' | 'slug' | 'title' | 'type'
  >,
  options: {
    available: boolean
    category?: string
    description: string
    images: Pick<Media, 'updatedAt' | 'url'>[]
  },
) => {
  const url = absolute(`/products/${product.slug}`)
  const availability = options.available
    ? 'https://schema.org/InStock'
    : 'https://schema.org/OutOfStock'

  const offer = (paise: number, name?: string) => ({
    '@type': 'Offer',
    ...(name ? { name } : {}),
    price: rupees(paise),
    priceCurrency: 'INR',
    availability,
    url,
    seller: { '@id': organizationId() },
  })

  const sized = (product.sizes ?? []).filter((size) => size?.label?.trim() && validPaise(size.price))
  const durations = (product.durations ?? []).filter(
    (duration) => duration?.label?.trim() && validPaise(duration.price),
  )

  const offers =
    product.type === 'plan'
      ? durations.map((duration) => offer(duration.price, duration.label.trim()))
      : sized.length > 0
        ? sized.map((size) => offer(size.price, size.label.trim()))
        : validPaise(product.price)
          ? [offer(product.price)]
          : []

  const images = options.images
    .map((image) => image.url)
    .filter((src): src is string => typeof src === 'string' && src.length > 0)
    .map((src) => absolute(src))

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.title.trim(),
    description: options.description,
    url,
    ...(images.length ? { image: images } : {}),
    brand: { '@type': 'Brand', name: BRAND_NAME },
    ...(options.category ? { category: options.category } : {}),
    ...(product.packSize?.trim() ? { size: product.packSize.trim() } : {}),
    ...(offers.length === 1 ? { offers: offers[0] } : offers.length > 1 ? { offers } : {}),
  }
}

/** The prices a product can be bought at, in rupees. */
export const productPrices = (product: Parameters<typeof productJsonLd>[0]): number[] =>
  [productJsonLd(product, { available: true, description: '', images: [] })]
    .flatMap((node) => ('offers' in node ? [node.offers].flat() : []))
    .map((offer) => Number(offer?.price))

/** Serialises JSON-LD for a script tag; the less-than sign is escaped so content cannot close it. */
export const jsonLdHtml = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c')
