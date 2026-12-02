import type { CollectionAfterChangeHook, CollectionAfterDeleteHook } from 'payload'

import { revalidatePath, revalidateTag } from 'next/cache'

import { refreshSiteSearch } from '@/search/siteSearchTag'
import { collectionHref } from '@/utilities/collectionPath'
import type { Post } from '../../../payload-types'

export const revalidatePost: CollectionAfterChangeHook<Post> = ({
  doc,
  previousDoc,
  req: { payload, context },
}) => {
  if (!context.disableRevalidate) {
    /* Autosave writes drafts constantly, and a draft is never searchable. */
    if (doc._status === 'published' || previousDoc?._status === 'published') {
      refreshSiteSearch(payload)
    }

    if (doc._status === 'published') {
      const path = collectionHref('posts', doc.slug)

      payload.logger.info(`Revalidating post at path: ${path}`)

      revalidatePath(path)
      revalidateTag('posts-sitemap', 'max')
    }

    // If the post was previously published, we need to revalidate the old path
    if (previousDoc._status === 'published' && doc._status !== 'published') {
      const oldPath = collectionHref('posts', previousDoc.slug)

      payload.logger.info(`Revalidating old post at path: ${oldPath}`)

      revalidatePath(oldPath)
      revalidateTag('posts-sitemap', 'max')
    }
  }
  return doc
}

export const revalidateDelete: CollectionAfterDeleteHook<Post> = ({ doc, req: { context, payload } }) => {
  if (!context.disableRevalidate) {
    refreshSiteSearch(payload)

    const path = collectionHref('posts', doc?.slug ?? '')

    revalidatePath(path)
    revalidateTag('posts-sitemap', 'max')
  }

  return doc
}
