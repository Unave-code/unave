import { getCachedGlobal } from '@/utilities/getGlobals'
import { getSiteContact, getSiteSocial } from '@/utilities/siteContact'
import React from 'react'

import { FooterView } from './View'

export async function Footer() {
  const [footerData, contact, social] = await Promise.all([
    getCachedGlobal('footer', 1)(),
    getSiteContact(),
    getSiteSocial(),
  ])

  return <FooterView contact={contact} data={footerData} social={social} />
}
