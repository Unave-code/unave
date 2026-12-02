import type { Product } from '@/payload-types'

/** With fewer than this many left (and at least one), the site says "Only N left" unless the shop sets its own. */
export const DEFAULT_LOW_STOCK_AT = 5

type Stocked = Pick<Product, 'components' | 'sizes' | 'stock' | 'trackStock' | 'type'>

const count = (value: unknown): null | number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : null

const sizeRows = (product: Pick<Product, 'sizes'>) =>
  (product.sizes ?? []).filter((row) => String(row?.label ?? '').trim() !== '')

/** Only a single item counts stock; a plan or combo never does, whatever its fields say. */
const isTracked = (product: Stocked): boolean =>
  product.trackStock === true && product.type === 'one-time'

/**
 * How many of an item are left, or `null` when it is not counted: tracking off,
 * a plan or combo, or a sized product asked without a (known) size. A sized
 * product reads only its size rows; an unsized one ignores sizes.
 */
export const itemStockLeft = (product: Stocked, sizeLabel?: null | string): null | number => {
  if (!isTracked(product)) return null

  const rows = sizeRows(product)
  if (rows.length === 0) return count(product.stock)

  const wanted = String(sizeLabel ?? '').trim().toLowerCase()
  if (!wanted) return null

  const row = rows.find((size) => String(size.label).trim().toLowerCase() === wanted)
  return row ? count(row.stock) : null
}

/** True when a counted, sized product has every size at 0. */
export const allSizesOut = (product: Stocked): boolean => {
  if (!isTracked(product)) return false

  const rows = sizeRows(product)
  return rows.length > 0 && rows.every((size) => count(size.stock) === 0)
}

/** True when a single item cannot be bought at all for lack of stock. */
export const isOutOfStock = (product: Stocked): boolean => {
  if (product.type === 'combo') return comboStockLeft(product) === 0
  if (!isTracked(product)) return false

  return sizeRows(product).length > 0 ? allSizesOut(product) : itemStockLeft(product) === 0
}

export const isLowStock = (left: null | number, lowAt: number): boolean =>
  left !== null && left > 0 && left < lowAt

/** What the card and the product page say about stock, or `null` to say nothing. */
export const stockMessage = (left: null | number, lowAt: number): null | string => {
  if (left === null) return null
  if (left <= 0) return 'Out of stock'
  if (left < lowAt) return `Only ${left} left`
  return `${left} in stock`
}

const itemOf = (row: { product?: unknown }): null | Product =>
  row.product && typeof row.product === 'object' ? (row.product as Product) : null

/**
 * The fewest any counted item leaves for a combo, or `null` when none is
 * counted. Items must be populated (depth 1). A sized item whose row names no
 * valid size counts as not counted.
 */
export const comboStockLeft = (combo: Stocked): null | number => {
  if (combo.type !== 'combo') return null

  let min: null | number = null

  for (const row of combo.components ?? []) {
    const item = itemOf(row)
    if (!item) continue

    const left = itemStockLeft(item, row.size)
    if (left !== null && (min === null || left < min)) min = left
  }

  return min
}

export type StockNeed = { productId: number; qty: number; sizeLabel: null | string; title: string }

type NeedLine = {
  productId: null | number
  productTitle: string
  qty: number
  size?: null | string
  type: 'combo' | 'one-time' | 'plan'
}

/**
 * What an order takes off the shelf: one need per counted item and size, a
 * combo line read through its items in `products`, the same item and size
 * summed across lines. Plans and uncounted items are left out.
 */
export const stockNeeds = (lines: NeedLine[], products: Map<number, Product>): StockNeed[] => {
  const needs = new Map<string, StockNeed>()

  const add = (item: Product, sizeLabel: null | string, qty: number, title: string) => {
    if (itemStockLeft(item, sizeLabel) === null) return

    const label = sizeLabel ? String(sizeLabel).trim() : null
    const key = `${item.id}|${(label ?? '').toLowerCase()}`
    const known = needs.get(key)

    if (known) known.qty += qty
    else needs.set(key, { productId: item.id, qty, sizeLabel: label, title })
  }

  for (const line of lines) {
    if (line.productId === null || line.type === 'plan') continue

    const product = products.get(line.productId)
    if (!product) continue

    if (line.type === 'one-time') {
      add(product, line.size ?? null, line.qty, line.productTitle)
      continue
    }

    if (product.type !== 'combo') continue

    for (const row of product.components ?? []) {
      const embedded = itemOf(row)
      const id = embedded ? embedded.id : typeof row.product === 'number' ? row.product : null
      const item = id === null ? null : (products.get(id) ?? embedded)
      if (item) add(item, row.size ?? null, line.qty, item.title)
    }
  }

  return [...needs.values()]
}
