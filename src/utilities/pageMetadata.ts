import type { Metadata } from 'next'

import { getServerSideURL } from './getURL'
import { DEFAULT_OG_IMAGE, mergeOpenGraph } from './mergeOpenGraph'

type PageMetadata = {
  description: string
  imageAlt: string
  path: string
  shareDescription: string
  /** The whole title, brand included: the layout adds no suffix. */
  title: string
  twitterDescription: string
  twitterImageAlt: string
}

/** Index and follow, with full-size image previews and unlimited snippets.
   Set on a page outright: a page that returns `robots: undefined` from
   generateMetadata loses the layout's tag instead of inheriting it. */
export const INDEXED: NonNullable<Metadata['robots']> = {
  follow: true,
  index: true,
  'max-image-preview': 'large',
  'max-snippet': -1,
  'max-video-preview': -1,
}

/** The head of a public page: canonical, hreflang, link preview and X card. */
export const pageMetadata = (page: PageMetadata): Metadata => ({
  alternates: {
    canonical: page.path,
    languages: { 'en-IN': page.path, 'x-default': page.path },
  },
  description: page.description,
  openGraph: mergeOpenGraph({
    description: page.shareDescription,
    images: [
      {
        ...DEFAULT_OG_IMAGE,
        alt: page.imageAlt,
        secureUrl: `${getServerSideURL()}/og.jpg`,
        url: '/og.jpg',
      },
    ],
    title: page.title,
    url: page.path,
  }),
  title: { absolute: page.title },
  twitter: {
    card: 'summary_large_image',
    description: page.twitterDescription,
    images: [{ alt: page.twitterImageAlt, url: '/og.jpg' }],
    title: page.title,
  },
})
