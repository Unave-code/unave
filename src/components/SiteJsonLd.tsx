import React from 'react'

import { JsonLd } from '@/components/JsonLd'
import { readDeliveryAreas } from '@/utilities/deliveryArea'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { getSiteContact, getSiteSocial } from '@/utilities/siteContact'
import { kitchenJsonLd, organizationJsonLd, websiteJsonLd } from '@/utilities/structuredData'

/**
 * Who runs the site, the site and the kitchen, for the pages without a schema of
 * their own from the owner (see utilities/ownerSchema). A failed read only drops
 * those facts from the markup, never the page.
 */
export const SiteJsonLd = async () => {
  const [contact, deliveryAreas, footer, social] = await Promise.all([
    getSiteContact().catch(() => null),
    getCachedGlobal('delivery-areas')().catch(() => null),
    getCachedGlobal('footer')().catch(() => null),
    getSiteSocial().catch(() => null),
  ])
  const areaNames = readDeliveryAreas(deliveryAreas).map((area) => area.name)

  return (
    <JsonLd
      data={[
        organizationJsonLd(),
        websiteJsonLd(),
        kitchenJsonLd(contact, areaNames, {
          fssaiNumber: footer?.fssaiNumber,
          gstNumber: footer?.gstNumber,
          profiles: [social?.instagram, social?.facebook, social?.youtube, social?.x],
        }),
      ]}
    />
  )
}
