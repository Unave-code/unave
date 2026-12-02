import type { Payload } from 'payload'

import type { Product } from '@/payload-types'
import { relationId } from '@/utilities/relationId'
import { type StockNeed, stockNeeds } from '@/utilities/stock'

/**
 * What an order takes off the shelf (spec 2026-12-02 product inventory).
 *
 * Order lines snapshot a product link, a title, a quantity and a
 * `durationLabel`, but not the line's kind, so the kind is read from the live
 * product: a single item, a combo (its items read through its own component
 * rows), or a plan, which never counts stock. A sized single item names its
 * size in `durationLabel`; for anything else that label is ignored.
 */

/**
 * The fields read from a line. Narrow on purpose, so a stored order row
 * (`Order['items']`), a checkout intent (`OrderIntent['items']`) and the raw
 * snapshot (`productRef` / `productId`) all fit.
 */
export type StockLine = {
  durationLabel?: null | string
  product?: unknown
  productId?: unknown
  productRef?: unknown
  productTitle?: null | string
  qty?: null | number
}

const lineProductId = (line: StockLine): null | number => {
  const id = relationId(line.product ?? line.productRef ?? line.productId ?? null)
  const number = typeof id === 'number' ? id : Number(id)
  return id !== null && Number.isSafeInteger(number) && number > 0 ? number : null
}

const hasSizes = (product: Product): boolean =>
  (product.sizes ?? []).some((row) => String(row?.label ?? '').trim() !== '')

/**
 * The stock needs of an order's lines, summed per item and size. Loads each
 * line's product at depth 1 so a combo's items come populated; a product that
 * no longer exists takes nothing.
 */
export const orderStockNeeds = async (
  payload: Payload,
  items: null | readonly StockLine[] | undefined,
): Promise<StockNeed[]> => {
  const lines = (items ?? []).map((line) => ({ id: lineProductId(line), line }))
  const ids = [...new Set(lines.map(({ id }) => id).filter((id): id is number => id !== null))]
  if (ids.length === 0) return []

  const found = await payload.find({
    collection: 'products',
    depth: 1,
    limit: ids.length,
    overrideAccess: true,
    pagination: false,
    where: { id: { in: ids } },
  })

  const products = new Map<number, Product>()
  for (const product of found.docs as Product[]) {
    products.set(product.id, product)
    for (const row of product.components ?? []) {
      if (row.product && typeof row.product === 'object' && !products.has(row.product.id)) {
        products.set(row.product.id, row.product)
      }
    }
  }

  const needLines = lines.flatMap(({ id, line }) => {
    const product = id === null ? undefined : products.get(id)
    if (!product || id === null) return []

    const size =
      product.type === 'one-time' && hasSizes(product) ? String(line.durationLabel ?? '').trim() || null : null

    return [
      {
        productId: id,
        productTitle: String(line.productTitle ?? product.title ?? ''),
        qty: Number(line.qty ?? 1),
        size,
        type: product.type,
      },
    ]
  })

  return stockNeeds(needLines, products)
}

/** One row of `orders.stockTakenItems`: exactly what an order lowered. */
export type StockTakenItem = { productId: number; qty: number; sizeLabel: null | string }

/** What to store on an order for the needs it took. */
export const stockTakenItems = (taken: readonly StockNeed[]): StockTakenItem[] =>
  taken.map(({ productId, qty, sizeLabel }) => ({ productId, qty, sizeLabel }))

/**
 * The needs to put back for an order, read from its stored `stockTakenItems`.
 * Anything malformed is skipped; an order that took nothing (or was placed
 * before stock was counted) gives none.
 */
export const readStockTakenItems = (value: unknown): StockNeed[] => {
  if (!Array.isArray(value)) return []

  return value.flatMap((row): StockNeed[] => {
    if (!row || typeof row !== 'object') return []
    const { productId, qty, sizeLabel } = row as Record<string, unknown>
    const id = Number(productId)
    const amount = Number(qty)
    if (!Number.isSafeInteger(id) || id <= 0 || !Number.isSafeInteger(amount) || amount <= 0) return []
    const label = typeof sizeLabel === 'string' && sizeLabel.trim() !== '' ? sizeLabel.trim() : null
    return [{ productId: id, qty: amount, sizeLabel: label, title: '' }]
  })
}

/** The note on a paid order that stock could not cover: one line per short item, size in brackets. */
export const stockShortNote = (short: StockNeed[]): string =>
  short.map((need) => `${need.title} ×${need.qty}${need.sizeLabel ? ` (${need.sizeLabel})` : ''}`).join('\n')

/** Sorted by product then size, so two orders lock the same rows in the same order. */
export const lockOrder = (needs: StockNeed[]): StockNeed[] =>
  [...needs].sort(
    (a, b) =>
      a.productId - b.productId ||
      (a.sizeLabel ?? '').trim().toLowerCase().localeCompare((b.sizeLabel ?? '').trim().toLowerCase()),
  )
