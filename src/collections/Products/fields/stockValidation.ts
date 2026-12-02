import type { PayloadRequest } from 'payload'

/**
 * Stock rules shared by the product's own count and each size's count. When
 * the product is tracked the number is required, whole and not below zero;
 * an untracked product may leave it empty.
 */
export const validateTrackedStock = (
  value: unknown,
  { data }: { data?: { trackStock?: boolean | null } | null; siblingData?: unknown },
): string | true => {
  if (!data?.trackStock) return true

  if (value === null || value === undefined || value === '') {
    return 'Enter how many are in stock (0 or more).'
  }
  if (typeof value !== 'number' || !Number.isInteger(value)) return 'Enter a whole number.'
  if (value < 0) return 'Stock cannot be below 0.'

  return true
}

/**
 * A combo row that holds a product sold in sizes must say which size it uses.
 * Sizes are matched by label, ignoring case, the way the cart does.
 */
export const validateComboSize = async (
  value: unknown,
  { req, siblingData }: { req: PayloadRequest; siblingData: { product?: unknown } },
): Promise<string | true> => {
  const chosen = siblingData?.product
  const id =
    typeof chosen === 'object' && chosen !== null ? (chosen as { id?: unknown }).id : chosen

  if (typeof id !== 'number' && typeof id !== 'string') return true

  // A deleted product cannot be checked; do not block the save on it.
  const product = await req.payload
    .findByID({ id, collection: 'products', depth: 0, overrideAccess: true })
    .catch(() => null)
  if (!product) return true

  const labels = (product.sizes ?? []).map((size) => String(size.label ?? '').trim().toLowerCase())
  if (labels.length === 0) return true

  const size = typeof value === 'string' ? value.trim().toLowerCase() : ''
  if (!size) return 'Choose which size this combo uses.'
  if (!labels.includes(size)) return 'Choose one of this product’s sizes.'

  return true
}
