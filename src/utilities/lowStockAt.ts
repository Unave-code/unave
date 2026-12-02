import { getCachedGlobal } from '@/utilities/getGlobals'
import { DEFAULT_LOW_STOCK_AT } from '@/utilities/stock'

/** The shop's "Only N left" level from the Product page global, or the default. */
export const getLowStockAt = async (): Promise<number> => {
  const page = await getCachedGlobal('product-page')().catch(() => null)
  const value = page?.lowStockAt

  return typeof value === 'number' && Number.isFinite(value) && value >= 1
    ? Math.floor(value)
    : DEFAULT_LOW_STOCK_AT
}
