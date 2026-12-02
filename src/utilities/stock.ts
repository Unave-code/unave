import type { Product } from '@/payload-types'

/** At or below this many left, the site says "Only N left". */
export const LOW_STOCK_AT = 5

/**
 * How much of a product is left, as staff entered it. `null` means the product
 * does not count stock and sells as before. Orders do not change the number;
 * staff keep it current by hand.
 */
export const stockLeft = (product: Pick<Product, 'stock'>): null | number =>
  typeof product.stock === 'number' && Number.isFinite(product.stock)
    ? Math.max(0, Math.floor(product.stock))
    : null

export const isOutOfStock = (product: Pick<Product, 'stock'>): boolean => stockLeft(product) === 0

export const isLowStock = (product: Pick<Product, 'stock'>): boolean => {
  const left = stockLeft(product)
  return left !== null && left > 0 && left < LOW_STOCK_AT
}

/** What the card and the product page say about stock, or `null` to say nothing. */
export const stockMessage = (product: Pick<Product, 'stock'>): null | string => {
  const left = stockLeft(product)
  if (left === null) return null
  if (left === 0) return 'Out of stock'
  if (left < LOW_STOCK_AT) return `Only ${left} left`
  return `${left} in stock`
}
