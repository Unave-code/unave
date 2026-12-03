import type { Payload } from 'payload'

import { findSiteContact } from '@/utilities/siteContact'

/**
 * The inbox the kitchen reads.
 *
 * Every notice that knocks on the kitchen's shoulder goes to the contact email
 * kept in Website > Site settings, so changing the inbox
 * is one admin edit and never a code change. When none is set, the notice is
 * skipped: the row in the admin is the record, and the admin is the backup
 * inbox.
 */
export const kitchenInbox = async (payload: Payload): Promise<string> => {
  return (await findSiteContact(payload))?.email?.trim() ?? ''
}
