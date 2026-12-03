import type { Payload } from 'payload'

import type { SiteSetting } from '@/payload-types'

import { getCachedGlobal } from './getGlobals'

/** The kitchen's phone, email, WhatsApp and address (Website → Site settings). */
export type SiteContact = NonNullable<SiteSetting['contact']>

/** For pages: the cached read, refreshed whenever the settings are saved. */
export const getSiteContact = async (): Promise<SiteContact | null> => {
  const settings = (await getCachedGlobal('site-settings')()) as SiteSetting | null
  return settings?.contact ?? null
}

/** The kitchen's social media profile addresses (Website → Site settings). */
export type SiteSocial = NonNullable<SiteSetting['social']>

/** For pages: the cached read, refreshed whenever the settings are saved. */
export const getSiteSocial = async (): Promise<SiteSocial | null> => {
  const settings = (await getCachedGlobal('site-settings')()) as SiteSetting | null
  return settings?.social ?? null
}

/** For hooks and mail: a fresh read through the given Payload. Never throws. */
export const findSiteContact = async (payload: Payload): Promise<SiteContact | null> => {
  const settings = (await payload
    .findGlobal({ slug: 'site-settings', depth: 0 })
    .catch(() => null)) as SiteSetting | null
  return settings?.contact ?? null
}
