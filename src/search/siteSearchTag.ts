import type { Payload } from 'payload'

import { revalidateTag } from 'next/cache'

/** The data-cache tag the site search documents carry. */
export const SITE_SEARCH_TAG = 'site-search'

/**
 * Marks the site search documents stale so the next search reads fresh ones.
 * revalidateTag needs a Next request context; a script or console calling the
 * local API has none, and losing the refresh there must never fail the write.
 */
export const refreshSiteSearch = (payload: Payload): void => {
  try {
    revalidateTag(SITE_SEARCH_TAG, 'max')
  } catch {
    payload.logger.warn('Could not refresh the site search outside a Next request context')
  }
}
