import type { CollectionAfterReadHook, CollectionBeforeChangeHook } from 'payload'

import type { Product } from '@/payload-types'

/**
 * Saves never overwrite sales.
 *
 * Orders lower stock with raw SQL while an editor may have the product open.
 * When they save, the form sends back the count it loaded, which is now stale.
 * So every read stamps the count onto a hidden `stockBaseline` beside it. The
 * form submits both: if they still match, the editor never touched the count
 * and the stored number (which orders may have lowered) is kept. If they
 * differ, the editor typed a new count and it wins.
 *
 * The admin form does submit `admin.hidden` fields (only `hidden` or
 * `admin.disabled` on the field itself drop out of form state).
 */
export const stockBaselineAfterRead: CollectionAfterReadHook<Product> = ({ doc }) => {
  if (!doc) return doc
  doc.stockBaseline = doc.stock
  if (Array.isArray(doc.sizes)) {
    for (const row of doc.sizes) {
      if (row) row.stockBaseline = row.stock
    }
  }
  return doc
}

const untouched = (stock: unknown, baseline: unknown): boolean =>
  typeof stock === 'number' && typeof baseline === 'number' && stock === baseline

export const preserveStockBeforeChange: CollectionBeforeChangeHook<Product> = ({
  data,
  operation,
  originalDoc,
}) => {
  if (operation !== 'update' || !originalDoc) return data

  // `originalDoc` was read a few milliseconds before this write lands. An
  // order that lowers stock inside that window is overwritten by the count read
  // here; the window is tiny and accepted (spec 2026-12-02 product inventory).

  // A partial update that leaves stock out leaves it alone.
  if (untouched(data.stock, data.stockBaseline) && typeof originalDoc.stock === 'number') {
    data.stock = originalDoc.stock
  }

  if (Array.isArray(data.sizes) && Array.isArray(originalDoc.sizes)) {
    data.sizes = data.sizes.map((row) => {
      if (!row?.id) return row
      const original = originalDoc.sizes?.find((o) => o?.id === row.id)
      if (original && untouched(row.stock, row.stockBaseline) && typeof original.stock === 'number') {
        return { ...row, stock: original.stock }
      }
      return row
    })
  }

  return data
}
