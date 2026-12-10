/**
 * The structured data for the six pages whose `<head>` the owner wrote: home,
 * about, contact and the three category pages, plus the /products shelf. Each prints one `@graph` and
 * nothing else; every other page uses utilities/structuredData.
 *
 * The business facts are the owner's wording, not read from the admin, so a
 * change of phone, address or licence number has to be made here too.
 *
 * No star ratings: the site collects no reviews, so there are none to report.
 */

import { getServerSideURL } from './getURL'

const url = (path: string): string =>
  path.startsWith('http') ? path : `${getServerSideURL().replace(/\/$/, '')}${path}`

const ref = (path: string) => ({ '@id': url(path) })

const PHONE = '+91-8122770406'
const EMAIL = 'customercare@unave.in'
const LANGUAGES = ['English', 'Tamil']

const DESCRIPTION =
  'UNAVE offers healthy food delivery in Chennai: nutrition-conscious and diabetes-conscious ready-to-eat meals, ready-to-cook vegetables and fresh produce, cooked in our own kitchen and delivered on schedule.'
const ABOUT_DESCRIPTION =
  'UNAVE is a home-style kitchen in Chennai serving healthy, nutrition-conscious and diabetes-conscious ready-to-eat meals, ready-to-cook vegetables and fresh produce, cooked in our own kitchen and delivered on schedule.'

const graph = (...nodes: unknown[]) => ({
  '@context': 'https://schema.org',
  '@graph': nodes.filter(Boolean),
})

const website = () => ({
  '@type': 'WebSite',
  '@id': url('/#website'),
  url: url('/'),
  name: 'UNAVE',
  inLanguage: 'en-IN',
  publisher: ref('/#business'),
})

const business = (extra: Record<string, unknown> = {}, description = DESCRIPTION) => ({
  '@type': 'FoodEstablishment',
  '@id': url('/#business'),
  name: 'UNAVE',
  description,
  url: url('/'),
  image: url('/og.jpg'),
  logo: url('/og.jpg'),
  telephone: PHONE,
  email: EMAIL,
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Perumbakkam',
    addressRegion: 'Tamil Nadu',
    addressCountry: 'IN',
  },
  areaServed: { '@type': 'City', name: 'Chennai' },
  servesCuisine: ['Indian', 'Healthy', 'Homestyle'],
  taxID: '33EDAPS4237L1ZC',
  identifier: { '@type': 'PropertyValue', propertyID: 'FSSAI License No.', value: '22426076003603' },
  sameAs: [
    'https://www.instagram.com/unave_chennai/',
    'https://www.facebook.com/profile.php?id=61595408926259',
  ],
  ...extra,
})

const customerService = {
  '@type': 'ContactPoint',
  contactType: 'customer service',
  telephone: PHONE,
  email: EMAIL,
  areaServed: 'IN',
  availableLanguage: LANGUAGES,
}

const offerCatalog = (name: string) => ({
  '@type': 'OfferCatalog',
  name,
  itemListElement: [
    { '@type': 'OfferCatalog', name: 'Ready to Eat', url: url('/products/ready-to-eat') },
    { '@type': 'OfferCatalog', name: 'Ready to Cook', url: url('/products/ready-to-cook') },
    { '@type': 'OfferCatalog', name: 'Fresh From Produce', url: url('/products/fresh-from-produce') },
  ],
})

const shareImage = () => ({
  '@type': 'ImageObject',
  url: url('/og.jpg'),
  width: 1200,
  height: 630,
})

const page = (
  type: string,
  path: string,
  name: string,
  description: string,
  extra: Record<string, unknown>,
) => ({
  '@type': type,
  '@id': url(`${path}#webpage`),
  url: url(path),
  name,
  description,
  inLanguage: 'en-IN',
  isPartOf: ref('/#website'),
  ...extra,
})

const breadcrumbs = (path: string, steps: { href: string; label: string }[]) => ({
  '@type': 'BreadcrumbList',
  '@id': url(`${path}#breadcrumb`),
  itemListElement: steps.map((step, index) => ({
    '@type': 'ListItem',
    position: index + 1,
    name: step.label,
    item: url(step.href),
  })),
})

export const homeSchema = (
  name: string,
  description: string,
  faq: readonly { answer: string; question: string }[],
) =>
  graph(
    website(),
    page('WebPage', '/', name, description, {
      about: ref('/#business'),
      primaryImageOfPage: shareImage(),
    }),
    business({
      contactPoint: customerService,
      hasOfferCatalog: offerCatalog('UNAVE healthy food delivery in Chennai'),
    }),
    {
      '@type': 'FAQPage',
      '@id': url('/#faq'),
      mainEntity: faq.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    },
  )

export const aboutSchema = (name: string, description: string) =>
  graph(
    website(),
    page('AboutPage', '/about', name, description, {
      about: ref('/#business'),
      mainEntity: ref('/#business'),
      breadcrumb: ref('/about#breadcrumb'),
      primaryImageOfPage: shareImage(),
    }),
    breadcrumbs('/about', [
      { href: '/', label: 'Home' },
      { href: '/about', label: 'About us' },
    ]),
    business(
      { contactPoint: customerService, hasOfferCatalog: offerCatalog('UNAVE products') },
      ABOUT_DESCRIPTION,
    ),
  )

export const contactSchema = (name: string, description: string) =>
  graph(
    website(),
    page('ContactPage', '/contact', name, description, {
      about: ref('/#business'),
      mainEntity: ref('/#business'),
      primaryImageOfPage: shareImage(),
    }),
    business({
      contactPoint: [
        { ...customerService, url: 'https://wa.me/918122770406' },
        {
          '@type': 'ContactPoint',
          contactType: 'sales',
          telephone: PHONE,
          areaServed: 'Chennai',
          availableLanguage: LANGUAGES,
        },
      ],
    }),
  )

type Shelf = {
  crumbs: { href: string; label: string }[]
  description: string
  image?: null | string
  /** The products or plans on the shelf's first page; empty on a narrowed or later page. */
  items: { href: string; name: string }[]
  /** The page's questions, printed as an FAQPage node. */
  faq?: readonly { answer: string; question: string }[]
  /** The fragment naming the list, "products" or "plans". */
  listId: string
  listName: string
  name: string
  path: string
  /** Omitted for a range sold as a subscription, which has no single price span. */
  range?: {
    category: string
    description: string
    id: string
    name: string
    /** One entry per product, holding its prices in rupees. */
    prices: number[][]
  }
  total: number
}

const rangeNode = (shelf: Shelf, image: string) => {
  if (!shelf.range) return null
  const { id, prices, ...range } = shelf.range
  const priced = prices.filter((item) => item.length > 0)
  if (priced.length === 0) return null
  const all = priced.flat()

  return {
    '@type': 'Product',
    '@id': url(`${shelf.path}#${id}`),
    ...range,
    image,
    url: url(shelf.path),
    brand: { '@type': 'Brand', name: 'UNAVE' },
    offers: {
      '@type': 'AggregateOffer',
      priceCurrency: 'INR',
      lowPrice: String(Math.min(...all)),
      highPrice: String(Math.max(...all)),
      offerCount: String(priced.length),
      url: url(shelf.path),
      seller: ref('/#business'),
    },
  }
}

export const shelfSchema = (shelf: Shelf) => {
  const image = url(shelf.image ?? '/og.jpg')
  const listed = shelf.items.length > 0
  const list = `${shelf.path}#${shelf.listId}`

  return graph(
    website(),
    page('CollectionPage', shelf.path, shelf.name, shelf.description, {
      breadcrumb: ref(`${shelf.path}#breadcrumb`),
      primaryImageOfPage: { '@type': 'ImageObject', url: image },
      ...(listed ? { mainEntity: ref(list) } : {}),
    }),
    breadcrumbs(shelf.path, shelf.crumbs),
    listed && {
      '@type': 'ItemList',
      '@id': url(list),
      name: shelf.listName,
      itemListOrder: 'https://schema.org/ItemListUnordered',
      numberOfItems: shelf.total,
      itemListElement: shelf.items.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        url: url(item.href),
      })),
    },
    rangeNode(shelf, image),
    business(),
    shelf.faq?.length && {
      '@type': 'FAQPage',
      '@id': url(`${shelf.path}#faq`),
      mainEntity: shelf.faq.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: { '@type': 'Answer', text: item.answer },
      })),
    },
  )
}
