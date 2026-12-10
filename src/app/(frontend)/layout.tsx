import { GoogleTagManager } from '@next/third-parties/google'
import type { Metadata, Viewport } from 'next'

import { cn } from '@/utilities/ui'
import React from 'react'

import { JsonLd } from '@/components/JsonLd'
import { ScrollToTop } from '@/components/ScrollToTop'
import { TawkChat } from '@/components/TawkChat'
import { Providers } from '@/providers'
import { InitTheme } from '@/providers/Theme/InitTheme'
import { mergeOpenGraph } from '@/utilities/mergeOpenGraph'

import './globals.css'
import { getServerSideURL } from '@/utilities/getURL'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { getSiteContact, getSiteSocial } from '@/utilities/siteContact'
import { readDeliveryAreas } from '@/utilities/deliveryArea'
import { kitchenJsonLd, organizationJsonLd, websiteJsonLd } from '@/utilities/structuredData'

import { fraunces, inter } from './fonts'

/** The site's Google Tag Manager container. Tags, GA4 and the rest are set up
    in GTM itself, not in code. Production only, so local runs never send hits. */
const GTM_ID = 'GTM-MQLB779W'

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // The kitchen's contact details for the site-wide structured data. A failed
  // read only drops the phone, email and address from it, never the page.
  const contact = await getSiteContact().catch(() => null)
  const deliveryAreas = await getCachedGlobal('delivery-areas')().catch(() => null)
  const areaNames = readDeliveryAreas(deliveryAreas).map((area) => area.name)
  // The licence numbers and social profiles the footer shows.
  const footer = await getCachedGlobal('footer')().catch(() => null)
  const social = await getSiteSocial().catch(() => null)
  const records = {
    fssaiNumber: footer?.fssaiNumber,
    gstNumber: footer?.gstNumber,
    profiles: [social?.instagram, social?.facebook, social?.youtube, social?.x],
  }

  return (
    <html
      className={cn(fraunces.variable, inter.variable)}
      data-theme="light"
      lang="en-IN"
      suppressHydrationWarning
    >
      <head>
        <InitTheme />
        <link href="/favicon-32.png" rel="icon" sizes="32x32" type="image/png" />
        <link href="/favicon-192.png" rel="icon" sizes="192x192" type="image/png" />
        <link href="/apple-touch-icon.png" rel="apple-touch-icon" sizes="180x180" />
        {/* Who runs the site, the site and the kitchen, the same on every page.
            Each page adds its own nodes (WebPage, FAQ, breadcrumb) in its body. */}
        <JsonLd data={[organizationJsonLd(), websiteJsonLd(), kitchenJsonLd(contact, areaNames, records)]} />
      </head>
      {process.env.NODE_ENV === 'production' && <GoogleTagManager gtmId={GTM_ID} />}
      <body>
        <Providers>{children}</Providers>
        <ScrollToTop />
        <TawkChat />
      </body>
    </html>
  )
}

export const metadata: Metadata = {
  metadataBase: new URL(getServerSideURL()),
  authors: [{ name: 'UNAVE' }],
  openGraph: mergeOpenGraph(),
  /* Indexable by default with full-size image previews and unlimited snippets.
     Private pages (cart, checkout, sign-in) set their own noindex, which wins. */
  robots: {
    follow: true,
    index: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
    'max-video-preview': -1,
  },
  // The kitchen serves Chennai, Tamil Nadu.
  other: {
    'geo.placename': 'Chennai',
    'geo.region': 'IN-TN',
  },
  /* Every page title ends in the brand, once. A page whose own title already
     names UNAVE sets `title: { absolute }` to skip the suffix. */
  title: {
    default: 'UNAVE | Cloud kitchen in Chennai',
    template: '%s | UNAVE',
  },
  twitter: {
    card: 'summary_large_image',
  },
}

/** The browser chrome colour on mobile: the brand's deep green (--green-700). */
export const viewport: Viewport = {
  themeColor: '#1a4b36',
}
