import { HeaderClient } from './Component.client'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { getSiteContact } from '@/utilities/siteContact'
import React from 'react'

export async function Header() {
  // The fallback number is the kitchen's WhatsApp from Website → Site settings.
  const [headerData, contact] = await Promise.all([getCachedGlobal('header', 1)(), getSiteContact()])

  // No environment read and no cookie read here, so the layout stays statically
  // renderable. The session itself is resolved by the client links after hydration.
  return <HeaderClient data={headerData} fallbackWhatsapp={contact?.whatsapp ?? null} />
}
