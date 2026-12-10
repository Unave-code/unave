import configPromise from '@payload-config'
import { unstable_cache } from 'next/cache'
import { getPayload } from 'payload'
import type { Payload } from 'payload'

import type { MealPlan, Product, Subcategory } from '@/payload-types'

/**
 * Available, featured products for the homepage Best sellers section.
 */

/** Best sellers fit three rows of five on a wide screen. */
export const HOME_BEST_SELLER_COUNT = 15

const findFeaturedHomeProducts = async (payload: Payload, limit: number): Promise<Product[]> => {
  const result = await payload.find({
    collection: 'products',
    depth: 1,
    limit,
    sort: '-createdAt',
    where: {
      and: [{ available: { equals: true } }, { featured: { equals: true } }],
    },
  })

  return result.docs
}

export const getFeaturedHomeProducts = (limit = HOME_BEST_SELLER_COUNT) =>
  unstable_cache(
    async () => {
      const payload = await getPayload({ config: configPromise })
      return findFeaturedHomeProducts(payload, limit)
    },
    ['featured-home-products', String(limit)],
    {
      tags: ['products'],
    },
  )

/**
 * A category's subcategories for its page, read live like the rest of that
 * page so a tile the kitchen adds is there the moment it saves.
 */
export const fetchCategorySubcategories = async (
  category: Subcategory['category'],
): Promise<Subcategory[]> => {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'subcategories',
    depth: 1,
    limit: 100,
    sort: 'title',
    where: { category: { equals: category } },
  })

  return result.docs
}

/**
 * The meal plans that belong on a category page: those in the category, and in
 * the chosen subcategory when one is picked. In the admin's order.
 */
export const fetchCategoryMealPlans = async (
  category: Subcategory['category'],
  subcategory: null | string = null,
): Promise<MealPlan[]> => {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'meal-plans',
    depth: 1,
    limit: 100,
    sort: 'position',
    where: subcategory
      ? { and: [{ category: { equals: category } }, { 'subcategory.slug': { equals: subcategory } }] }
      : { category: { equals: category } },
  })

  return result.docs
}

/** How many related products a product page offers under its points. */
export const RELATED_PRODUCT_COUNT = 3

/**
 * The products shown under a product's points (design.md §6.15): the rest of
 * the same shelf — the same category, this one left out — newest first. A paused
 * product is left out, as it is everywhere on the site. The query runs on every
 * request like the product's own, so a price the kitchen edits is on the page
 * the moment it saves.
 */
export const fetchRelatedProducts = async (
  product: Product,
  limit = RELATED_PRODUCT_COUNT,
): Promise<Product[]> => {
  if (!product.category) return []

  const payload = await getPayload({ config: configPromise })

  const related = await payload.find({
    collection: 'products',
    depth: 1,
    limit,
    sort: '-createdAt',
    where: {
      and: [
        { available: { equals: true } },
        { category: { equals: product.category } },
        { id: { not_equals: product.id } },
      ],
    },
  })

  return related.docs
}

/** Every product on a category's shelf, only as far as pricing it needs. */
export const fetchCategoryPricing = async (category: Product['category']): Promise<Product[]> => {
  const payload = await getPayload({ config: configPromise })
  const result = await payload.find({
    collection: 'products',
    depth: 0,
    pagination: false,
    select: { durations: true, price: true, sizes: true, title: true, type: true },
    where: { and: [{ available: { equals: true } }, { category: { equals: category } }] },
  })

  return result.docs as Product[]
}
