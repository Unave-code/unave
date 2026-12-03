import { getCachedGlobal } from '@/utilities/getGlobals'
import { getSiteContact } from '@/utilities/siteContact'
import React from 'react'

import { FooterView } from './View'

export async function Footer() {
  const [footerData, contact] = await Promise.all([getCachedGlobal('footer', 1)(), getSiteContact()])

  return <FooterView contact={contact} data={footerData} />
}
