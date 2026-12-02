import { beforeEach, describe, expect, it, vi } from 'vitest'

const { refreshSiteSearch } = vi.hoisted(() => ({ refreshSiteSearch: vi.fn() }))

vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))
vi.mock('@/search/siteSearchTag', () => ({ refreshSiteSearch }))

import { revalidateDelete as deletePage, revalidatePage } from '@/collections/Pages/hooks/revalidatePage'
import { revalidateDelete as deletePost, revalidatePost } from '@/collections/Posts/hooks/revalidatePost'

/**
 * Autosave writes a draft every moment; a draft is never searchable, so it must
 * not throw away the cached search documents. Publishing, unpublishing and
 * deleting must.
 */

const payload = { logger: { info: vi.fn(), warn: vi.fn() } }
const req = { context: {}, payload }

const change = (hook: unknown, doc: object, previousDoc: object) =>
  (hook as (args: unknown) => unknown)({ doc, previousDoc, req })

const cases = [
  { change: revalidatePage, name: 'pages', remove: deletePage },
  { change: revalidatePost, name: 'posts', remove: deletePost },
] as const

describe.each(cases)('the $name hooks and the search cache', ({ change: hook, name, remove }) => {
  beforeEach(() => refreshSiteSearch.mockClear())

  it('refreshes when a save is published', () => {
    change(hook, { _status: 'published', slug: 'a' }, { _status: 'draft', slug: 'a' })
    expect(refreshSiteSearch).toHaveBeenCalledTimes(1)
  })

  it('refreshes when a published item is edited', () => {
    change(hook, { _status: 'published', slug: 'a' }, { _status: 'published', slug: 'a' })
    expect(refreshSiteSearch).toHaveBeenCalledTimes(1)
  })

  it('refreshes when a published item is unpublished', () => {
    change(hook, { _status: 'draft', slug: 'a' }, { _status: 'published', slug: 'a' })
    expect(refreshSiteSearch).toHaveBeenCalledTimes(1)
  })

  it('leaves the cache alone for a draft-only save', () => {
    change(hook, { _status: 'draft', slug: 'a' }, { _status: 'draft', slug: 'a' })
    expect(refreshSiteSearch).not.toHaveBeenCalled()
  })

  it(`always refreshes when ${name} are deleted`, () => {
    ;(remove as (args: unknown) => unknown)({ doc: { slug: 'a' }, req })
    expect(refreshSiteSearch).toHaveBeenCalledTimes(1)
  })
})
