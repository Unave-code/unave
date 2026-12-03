import { Mail, MapPin, MessageCircle, Phone } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import React from 'react'

import type { Footer as FooterType } from '@/payload-types'

import { CMSLink } from '@/components/Link'
import { Logo } from '@/components/Logo/Logo'
import { Swoosh } from '@/components/Swoosh'
import type { SiteContact } from '@/utilities/siteContact'
import { cn } from '@/utilities/ui'

const COLUMN_HEADING = 'text-eyebrow text-gold-600 uppercase'

const LINK_CLASS =
  'text-green-700 hover:text-gold-600 inline-flex min-h-11 min-w-11 items-center rounded-sm transition-colors focus-visible:ring-[3px] focus-visible:ring-gold-400 focus-visible:outline-none motion-reduce:transition-none'

const CONTACT_ICON = 'text-gold-600 size-4 shrink-0'

/** The photograph behind the footer: a field at first light (design.md §6.12). */
const FOOTER_BACKGROUND = '/images/footer-field.jpg'

/** Shown only beside a licence number, which is edited in the footer global. */
const FSSAI_LOGO = '/brand/fssai.svg'

/**
 * The footer (design.md §6.12): the brand and its one-line promise on the left, then
 * Explore, Policies and Contact as equal columns on the right, then the small print.
 * The field photograph sits behind it untouched, the words set semibold in green and
 * gold-600 so they hold up on the light sky, and the swoosh rides over it at low
 * opacity, so the page closes the way it opens.
 *
 * The weight lives on the `<footer>` so every line of it inherits: the tagline, the
 * link labels and the address all read at 600 over the photograph. The column
 * headings and the small print keep the heavier weights their own type steps set.
 */
export const FooterView: React.FC<{ contact: SiteContact | null; data: FooterType }> = ({
  contact,
  data,
}) => {
  const columns = data?.columns || []
  const hasContact = Boolean(
    contact?.phone || contact?.email || contact?.whatsapp || contact?.address,
  )
  const totalColumns = columns.length + (hasContact ? 1 : 0)

  return (
    // The base colour is the light end of the photograph, so the dark green type
    // reads the same before the photo paints, on a slow phone, or if it fails.
    <footer className="bg-cream text-green-700 text-body font-semibold relative mt-auto overflow-hidden">
      <Image
        alt=""
        aria-hidden="true"
        className="object-cover object-bottom"
        fill
        quality={75}
        sizes="100vw"
        src={FOOTER_BACKGROUND}
      />

      {/* A dark band under the small print, so the cream notice and copyright
          read on the grass of the photograph and on the bare cream alike. */}
      <div
        aria-hidden="true"
        className="from-green-900/85 pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t to-transparent sm:h-36"
      />

      <Swoosh className="-right-40 -bottom-56 w-[32rem] text-gold-400/[0.035]" />

      <div className="container relative">
        <div className="grid gap-12 py-20 md:py-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
          <div className="max-w-sm">
            <Link
              aria-label="UNAVE home"
              className="text-gold-600 [--logo-height:42px] inline-flex min-h-11 items-center"
              href="/"
            >
              <Logo />
            </Link>
            {data?.tagline ? <p className="text-green-900/80 mt-6">{data.tagline}</p> : null}
            {data?.fssaiNumber ? (
              <div className="mt-6 flex items-center gap-3">
                <Image
                  alt="FSSAI"
                  className="h-auto w-24 shrink-0"
                  height={400}
                  src={FSSAI_LOGO}
                  unoptimized
                  width={560}
                />
                <p className="text-caption text-green-900">Lic. No. {data.fssaiNumber}</p>
              </div>
            ) : null}
            {data?.gstNumber ? (
              <p className={cn('text-caption text-green-900', data?.fssaiNumber ? 'mt-3' : 'mt-6')}>
                GSTIN {data.gstNumber}
              </p>
            ) : null}
          </div>

          <div
            className={cn(
              'grid grid-cols-2 gap-x-6 gap-y-10',
              totalColumns >= 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3',
            )}
          >
            {columns.map((column, index) => (
              <nav aria-labelledby={`footer-column-${index}`} key={column.id ?? index}>
                <h2 className={COLUMN_HEADING} id={`footer-column-${index}`}>
                  {column.title}
                </h2>
                <ul className="mt-3">
                  {(column.links || []).map(({ link }, linkIndex) => (
                    <li key={link?.label ?? linkIndex}>
                      <CMSLink {...link} appearance="inline" className={LINK_CLASS} />
                    </li>
                  ))}
                </ul>
              </nav>
            ))}

            {hasContact ? (
              <div className="col-span-2 lg:col-span-1">
                <h2 className={COLUMN_HEADING}>Contact</h2>
                <ul className="mt-3">
                  {contact?.phone ? (
                    <li className="flex items-center gap-3">
                      <Phone aria-hidden="true" className={CONTACT_ICON} strokeWidth={2} />
                      <a
                        className={LINK_CLASS}
                        href={`tel:${contact.phone.replace(/[^\d+]/g, '')}`}
                      >
                        {contact.phone}
                      </a>
                    </li>
                  ) : null}
                  {contact?.email ? (
                    <li className="flex items-center gap-3">
                      <Mail aria-hidden="true" className={CONTACT_ICON} strokeWidth={2} />
                      <a className={LINK_CLASS} href={`mailto:${contact.email}`}>
                        {contact.email}
                      </a>
                    </li>
                  ) : null}
                  {contact?.whatsapp ? (
                    <li className="flex items-center gap-3">
                      <MessageCircle aria-hidden="true" className={CONTACT_ICON} strokeWidth={2} />
                      <a
                        className={LINK_CLASS}
                        href={`https://wa.me/${contact.whatsapp}`}
                        rel="noopener noreferrer"
                        target="_blank"
                      >
                        WhatsApp
                      </a>
                    </li>
                  ) : null}
                  {contact?.address ? (
                    <li className="flex items-start gap-3 pt-1">
                      <MapPin
                        aria-hidden="true"
                        className={cn(CONTACT_ICON, 'mt-3')}
                        strokeWidth={2}
                      />
                      <span className="text-green-900/80">{contact.address}</span>
                    </li>
                  ) : null}
                </ul>
              </div>
            ) : null}
          </div>
        </div>

        <div className="flex flex-col gap-4 border-t border-green-900/15 py-8 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
          {data?.notice ? (
            <p className="text-caption text-cream font-bold max-w-[70ch]">{data.notice}</p>
          ) : (
            <span />
          )}
          {data?.copyright || data?.credit ? (
            <div className="text-caption text-cream flex shrink-0 flex-col gap-1 font-bold sm:items-end sm:pr-16">
              {data?.copyright ? <p>{data.copyright}</p> : null}
              {data?.credit ? (
                <p>
                  {data.creditUrl ? (
                    <a
                      className="inline-flex min-h-11 items-center rounded-sm underline-offset-4 hover:underline focus-visible:ring-[3px] focus-visible:ring-gold-400 focus-visible:outline-none"
                      href={data.creditUrl}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {data.credit}
                    </a>
                  ) : (
                    data.credit
                  )}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </footer>
  )
}
