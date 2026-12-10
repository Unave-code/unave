import type { Metadata } from 'next'
import React from 'react'

import { JsonLd } from '@/components/JsonLd'
import { BestSellers } from '@/components/home/BestSellers'
import { Faq } from '@/components/home/Faq'
import { Gallery } from '@/components/home/Gallery'
import { Hero } from '@/components/home/Hero'
import { Testimonials } from '@/components/home/Testimonials'
import {
  FAQ,
  HOME_DESCRIPTION,
  HOME_SHARE_DESCRIPTION,
  HOME_SHARE_IMAGE_ALT,
  HOME_TITLE,
  HOME_TWITTER_DESCRIPTION,
  HOME_TWITTER_IMAGE_ALT,
} from '@/utilities/homeCopy'
import { pageMetadata } from '@/utilities/pageMetadata'
import { faqJsonLd, homePageJsonLd } from '@/utilities/structuredData'

export const metadata: Metadata = {
  ...pageMetadata({
    description: HOME_DESCRIPTION,
    imageAlt: HOME_SHARE_IMAGE_ALT,
    path: '/',
    shareDescription: HOME_SHARE_DESCRIPTION,
    title: HOME_TITLE,
    twitterDescription: HOME_TWITTER_DESCRIPTION,
    twitterImageAlt: HOME_TWITTER_IMAGE_ALT,
  }),
  // Search Console ownership check; Next renders it as
  // <meta name="google-site-verification" content="…" /> in the head.
  verification: {
    google: 'ldkRgy4yStGtLEe52dkQdclTjoU_EP5a6PeIJTenmtg',
  },
}

export default function HomePage() {
  return (
    <main>
      {/* This page and its questions (design.md §13); the organisation, site and
          kitchen are in the root layout's head. */}
      <JsonLd data={[homePageJsonLd(HOME_TITLE, HOME_DESCRIPTION), faqJsonLd(FAQ)]} />

      <Hero />
      <Gallery />
      <BestSellers />
      <Testimonials />
      <Faq />
    </main>
  )
}
