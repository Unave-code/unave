import 'dotenv/config'

import { getPayload } from 'payload'

import config from '../payload.config'
import type { Product } from '../payload-types'

/**
 * E2E seed: the products the Playwright specs name (Lunch plan, Kids plan and
 * Sambar Podi), with the subcategories and audiences they point at, so the
 * store and search specs pass on an empty local database such as the one in
 * docker-compose.test.yml.
 *
 * Idempotent: every product is matched by slug and skipped when it exists.
 * Refuses to run against a non-local database. Prices are in paise.
 */

const host = (() => {
  try {
    return new URL(process.env.DATABASE_URL ?? '').hostname
  } catch {
    return ''
  }
})()
const LOCAL = ['localhost', '127.0.0.1', '::1', 'postgres', 'db', 'host.docker.internal']
if (!LOCAL.includes(host)) {
  console.error(`Refusing to seed e2e fixtures: DATABASE_URL host "${host}" is not local.`)
  process.exit(1)
}

const payload = await getPayload({ config })
const context = { disableRevalidate: true }

const audienceId = async (slug: string, title: string): Promise<number> => {
  const found = await payload.find({
    collection: 'audiences',
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where: { slug: { equals: slug } },
  })
  if (found.docs[0]) return found.docs[0].id
  return (await payload.create({ collection: 'audiences', data: { slug, title }, overrideAccess: true })).id
}

const subcategoryId = async (category: Product['category'], title: string): Promise<number> => {
  const found = await payload.find({
    collection: 'subcategories',
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where: { and: [{ category: { equals: category } }, { title: { equals: title } }] },
  })
  if (found.docs[0]) return found.docs[0].id
  return (
    await payload.create({
      collection: 'subcategories',
      context,
      data: { category, slug: '', title },
      overrideAccess: true,
    })
  ).id
}

const adults = await audienceId('adults', 'Adults')
const kids = await audienceId('kids', 'Kids')
const lunch = await subcategoryId('ready-to-eat', 'Lunch')
const tiffin = await subcategoryId('ready-to-cook', 'Tiffin')

const products = [
  {
    slug: 'e2e-lunch-plan',
    title: 'Lunch plan',
    type: 'plan',
    mealPlan: true,
    category: 'ready-to-eat',
    subcategory: lunch,
    audience: adults,
    durations: [
      { label: 'One week', days: 6, price: 149900 },
      { label: 'One month', days: 22, price: 499900 },
    ],
  },
  {
    slug: 'e2e-kids-plan',
    title: 'Kids plan',
    type: 'plan',
    mealPlan: true,
    category: 'ready-to-eat',
    subcategory: lunch,
    audience: kids,
    durations: [
      { label: 'One week', days: 6, price: 99900 },
      { label: 'One month', days: 22, price: 349900 },
    ],
  },
  {
    slug: 'e2e-sambar-podi',
    title: 'Sambar Podi',
    type: 'one-time',
    category: 'ready-to-cook',
    subcategory: tiffin,
    audience: adults,
    price: 14900,
  },
] as const

let created = 0
for (const product of products) {
  const found = await payload.find({
    collection: 'products',
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where: { slug: { equals: product.slug } },
  })
  if (found.docs[0]) continue
  await payload.create({
    collection: 'products',
    context,
    data: { ...product, available: true } as unknown as Product,
    overrideAccess: true,
  })
  created++
}

payload.logger.info(`Seeded e2e fixtures on ${host}: ${created} created, ${products.length - created} already there.`)
process.exit(0)
