import type { Metadata } from 'next'
import { ArrowRight, CheckCircle2, Mail, MapPin, Phone } from 'lucide-react'
import Link from 'next/link'
import React from 'react'

import { Cta } from '@/components/Cta'
import { JsonLd } from '@/components/JsonLd'
import { Section } from '@/components/home/Section'
import { Swoosh } from '@/components/Swoosh'
import { WhatsAppIcon } from '@/components/WhatsAppIcon'
import type { Footer } from '@/payload-types'
import { issueFormStamp } from '@/utilities/formGuard'
import { turnstileSiteKey } from '@/utilities/turnstile'
import { getCachedGlobal } from '@/utilities/getGlobals'
import { DEFAULT_OG_IMAGE, mergeOpenGraph } from '@/utilities/mergeOpenGraph'
import { breadcrumbJsonLd, webPageJsonLd } from '@/utilities/structuredData'
import { cn } from '@/utilities/ui'
import { whatsappHref } from '@/utilities/whatsapp'
import {
  CONTACT_FORM_HEADING,
  CONTACT_FORM_INTRO,
  CONTACT_HERO_EYEBROW,
  CONTACT_HERO_HEADLINE,
  CONTACT_HERO_HEADLINE_ACCENT,
  CONTACT_HERO_SUB,
  CONTACT_IMAGES,
  CONTACT_PAGE_DESCRIPTION,
  CONTACT_PAGE_TITLE,
  CONTACT_SENT_BODY,
  CONTACT_SENT_HEADING,
  CONTACT_SHARE_DESCRIPTION,
  CONTACT_SHARE_IMAGE_ALT,
  CONTACT_TWITTER_DESCRIPTION,
  CONTACT_WAY_CALL,
  CONTACT_WAY_CALL_NOTE,
  CONTACT_WAY_CALL_TITLE,
  CONTACT_WAY_EMAIL,
  CONTACT_WAY_EMAIL_NOTE,
  CONTACT_WAY_EMAIL_TITLE,
  CONTACT_WAY_WHATSAPP,
  CONTACT_WAY_WHATSAPP_NOTE,
  CONTACT_WAY_WHATSAPP_TITLE,
  CONTACT_WAYS_HEADING,
  CONTACT_WAYS_INTRO,
  contactError,
} from '@/utilities/contactCopy'

import { ContactForm } from './ContactForm'
import { firstParam } from '@/utilities/searchParams'
import { readDeliveryAreas } from '@/utilities/deliveryArea'
import {
  CONTACT_AREAS_HEADING,
  CONTACT_AREAS_LINK,
  DELIVERY_AREAS_PATH,
} from '@/utilities/deliveryAreaCopy'

/** The page reads the query string for the form's answer, so it is never static. */
export const dynamic = 'force-dynamic'

export const metadata: Metadata = {
  alternates: { canonical: '/contact' },
  description: CONTACT_PAGE_DESCRIPTION,
  openGraph: mergeOpenGraph({
    description: CONTACT_SHARE_DESCRIPTION,
    images: [{ ...DEFAULT_OG_IMAGE, alt: CONTACT_SHARE_IMAGE_ALT, url: '/og.png' }],
    title: CONTACT_PAGE_TITLE,
    url: '/contact',
  }),
  // The title already names UNAVE, so the layout's suffix is skipped.
  title: { absolute: CONTACT_PAGE_TITLE },
  twitter: {
    card: 'summary_large_image',
    description: CONTACT_TWITTER_DESCRIPTION,
    images: [{ alt: CONTACT_SHARE_IMAGE_ALT, url: '/og.png' }],
    title: CONTACT_PAGE_TITLE,
  },
}

type SearchParams = Record<string, string | string[] | undefined>

interface Way {
  action: string
  external?: boolean
  href: string
  icon: React.ReactNode
  note: string
  title: string
  value: string
}

/** Only the ways the kitchen has filled in on the Footer global, in this order. */
const waysFrom = (contact: Footer['contact'] | null): Way[] => {
  const ways: Way[] = []

  if (contact?.whatsapp) {
    ways.push({
      action: CONTACT_WAY_WHATSAPP,
      external: true,
      href: whatsappHref(contact.whatsapp),
      icon: <WhatsAppIcon className="size-5" />,
      note: CONTACT_WAY_WHATSAPP_NOTE,
      title: CONTACT_WAY_WHATSAPP_TITLE,
      value: contact.whatsapp,
    })
  }

  if (contact?.phone) {
    ways.push({
      action: CONTACT_WAY_CALL,
      href: `tel:${contact.phone.replace(/[^\d+]/g, '')}`,
      icon: <Phone aria-hidden="true" className="size-5" strokeWidth={2} />,
      note: CONTACT_WAY_CALL_NOTE,
      title: CONTACT_WAY_CALL_TITLE,
      value: contact.phone,
    })
  }

  if (contact?.email) {
    ways.push({
      action: CONTACT_WAY_EMAIL,
      href: `mailto:${contact.email}`,
      icon: <Mail aria-hidden="true" className="size-5" strokeWidth={2} />,
      note: CONTACT_WAY_EMAIL_NOTE,
      title: CONTACT_WAY_EMAIL_TITLE,
      value: contact.email,
    })
  }

  return ways
}

const PANEL = 'rounded-lg bg-card p-6 shadow-lg sm:p-8 lg:p-10'

/**
 * The contact page (spec 0006, design.md §6.14). The form is the page's work, so
 * it sits first, on a white panel that rises into the opening band; the other
 * ways to reach the kitchen run beside it as one list. They come from the same
 * contact group the footer manages, so the kitchen edits them once and both
 * surfaces follow. Only the ways that are configured appear; the form is always
 * there, and no account is needed to send it.
 */
export default async function ContactPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams
  const sent = firstParam(params.sent) === '1'
  const error = contactError(firstParam(params.error) || undefined)

  const footer = (await getCachedGlobal('footer', 1)()) as Footer | null
  const contact = footer?.contact ?? null
  const ways = waysFrom(contact)
  const areaNames = readDeliveryAreas(await getCachedGlobal('delivery-areas')()).map((area) => area.name)
  const hasAside = ways.length > 0 || areaNames.length > 0

  return (
    <main>
      {/* This page and its trail; the kitchen with its contact facts (from the same
          Footer global the list below reads) is in the root layout's head. */}
      <JsonLd
        data={[
          webPageJsonLd('ContactPage', '/contact', CONTACT_PAGE_TITLE, CONTACT_PAGE_DESCRIPTION, {
            breadcrumb: true,
          }),
          breadcrumbJsonLd([
            { href: '/', label: 'Home' },
            { href: '/contact', label: 'Contact' },
          ]),
        ]}
      />

      <Section
        className="opening-band overflow-hidden bg-green-900 pb-24 md:pb-32"
        image={{ priority: true, src: CONTACT_IMAGES.hero }}
        tone="green"
      >
        <Swoosh className="-top-40 -right-32 w-[42rem] text-gold-400/[0.08]" />

        <div className="relative max-w-[46rem]">
          {/* The line naming the brand and the city stays inside the h1, after the
              headline, so the heading carries both. */}
          <h1 className="text-display text-balance">
            {CONTACT_HERO_HEADLINE},{' '}
            <span className="text-gold-400 whitespace-nowrap italic">
              {CONTACT_HERO_HEADLINE_ACCENT}
            </span>{' '}
            <span className="text-caption text-cream/85 mt-2 block font-sans">
              {CONTACT_HERO_EYEBROW}
            </span>
          </h1>

          <p className="text-lead text-cream/90 mt-4 max-w-[52ch]">{CONTACT_HERO_SUB}</p>

          {contact?.whatsapp ? (
            <Cta
              className="mt-6 w-full sm:w-auto"
              href={whatsappHref(contact.whatsapp)}
              rel="noopener noreferrer"
              target="_blank"
              variant="onDark"
            >
              <WhatsAppIcon className="size-5" />
              {CONTACT_WAY_WHATSAPP}
            </Cta>
          ) : null}
        </div>
      </Section>

      <div className="bg-background pb-12 md:pb-20">
        <div
          className={cn(
            'container grid gap-12',
            hasAside
              ? 'lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start lg:gap-16'
              : 'max-w-[48rem]',
          )}
        >
          <section aria-labelledby="message-heading" className="relative z-[1] -mt-12 md:-mt-20" id="message">
            {sent ? (
              <div className={PANEL}>
                <span className="grid size-14 place-items-center rounded-full bg-[var(--success-surface)] text-success">
                  <CheckCircle2 aria-hidden="true" className="size-7" strokeWidth={2} />
                </span>
                <h2 className="text-h2 mt-6" id="message-heading">
                  {CONTACT_SENT_HEADING}
                </h2>
                <p className="text-body text-ink-600 mt-4 max-w-[52ch]">{CONTACT_SENT_BODY}</p>

                {contact?.whatsapp ? (
                  <Cta
                    className="mt-8 w-full sm:w-auto"
                    href={whatsappHref(contact.whatsapp)}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    <WhatsAppIcon className="size-5" />
                    {CONTACT_WAY_WHATSAPP}
                  </Cta>
                ) : null}
              </div>
            ) : (
              <div className={PANEL}>
                <h2 className="text-h2" id="message-heading">
                  {CONTACT_FORM_HEADING}
                </h2>
                <p className="text-body text-ink-600 mt-4 mb-6 max-w-[52ch]">{CONTACT_FORM_INTRO}</p>

                <ContactForm challenge={turnstileSiteKey()} error={error} stamp={issueFormStamp()} />
              </div>
            )}
          </section>

          {hasAside ? (
            <div className="flex flex-col gap-12 lg:pt-12">
              {ways.length > 0 ? (
                <section aria-labelledby="ways-heading">
                  <h2 className="text-h2" id="ways-heading">
                    {CONTACT_WAYS_HEADING}
                  </h2>
                  <p className="text-body text-ink-600 mt-4 max-w-[48ch]">{CONTACT_WAYS_INTRO}</p>

                  <ul className="border-line divide-line mt-6 divide-y border-y">
                    {ways.map((way) => (
                      <li className="py-2" key={way.title}>
                        <a
                          className="group -mx-3 grid grid-cols-[auto_minmax(0,1fr)] gap-4 rounded-md px-3 py-4 transition-colors hover:bg-green-100 focus-visible:ring-[3px] focus-visible:ring-green-500 focus-visible:outline-none motion-reduce:transition-none"
                          href={way.href}
                          {...(way.external
                            ? { rel: 'noopener noreferrer', target: '_blank' }
                            : {})}
                        >
                          <span className="bg-green-700 text-cream grid size-11 place-items-center rounded-full">
                            {way.icon}
                          </span>
                          <span className="flex min-w-0 flex-col">
                            <h3 className="text-lead text-ink-900 font-bold">{way.title}</h3>
                            <span className="text-body text-ink-900 font-semibold break-words tabular-nums">
                              {way.value}
                            </span>
                            <span className="text-body text-ink-600">{way.note}</span>
                            <span className="text-body mt-2 inline-flex items-center gap-2 font-bold text-green-700">
                              {way.action}
                              <ArrowRight
                                aria-hidden="true"
                                className="size-4 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 motion-reduce:transition-none"
                                strokeWidth={2}
                              />
                            </span>
                          </span>
                        </a>
                      </li>
                    ))}
                  </ul>

                  {contact?.address ? (
                    <p className="text-body text-ink-600 mt-6 flex items-start gap-3">
                      <MapPin
                        aria-hidden="true"
                        className="text-green-700 mt-1 size-4 shrink-0"
                        strokeWidth={2}
                      />
                      <span className="whitespace-pre-line">{contact.address}</span>
                    </p>
                  ) : null}
                </section>
              ) : null}

              {areaNames.length > 0 ? (
                <section aria-labelledby="areas-heading">
                  <h2 className="text-h2" id="areas-heading">
                    {CONTACT_AREAS_HEADING}
                  </h2>
                  <p className="text-body text-ink-600 mt-4 max-w-[60ch]">{areaNames.join(', ')}.</p>
                  <Link
                    className="mt-2 inline-flex min-h-11 items-center gap-2 rounded-sm font-bold text-green-700 underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-green-500 focus-visible:outline-none"
                    href={DELIVERY_AREAS_PATH}
                  >
                    {CONTACT_AREAS_LINK}
                    <ArrowRight aria-hidden="true" className="size-4" strokeWidth={2} />
                  </Link>
                </section>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </main>
  )
}
