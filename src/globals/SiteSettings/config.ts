import type { GlobalConfig } from 'payload'

import { isStaff } from '@/access/isStaff'
import { revalidateSiteSettings } from './hooks/revalidateSiteSettings'

/**
 * The kitchen's own details, kept in one place. The contact page, the footer,
 * the WhatsApp buttons, checkout, the account page, the site's structured data
 * and the kitchen's notification emails all read them from here, so a new phone
 * number or inbox is one admin edit.
 */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  access: {
    read: () => true,
    // Without this Payload lets any signed in user, customers included, edit it.
    update: isStaff,
  },
  admin: {
    description:
      'The kitchen\'s phone, email, WhatsApp, address and social media profiles. Shown on the contact page, in the footer and wherever customers are offered a way to reach you.',
    group: 'Website',
  },
  fields: [
    {
      name: 'contact',
      type: 'group',
      label: 'Contact details',
      admin: {
        description:
          'Only the details you fill in are shown. The email is also where order and enquiry notices are sent.',
      },
      fields: [
        {
          name: 'phone',
          type: 'text',
          label: 'Phone',
          admin: { description: 'As customers should dial it, for example +91 98408 21526.' },
        },
        {
          name: 'email',
          type: 'email',
          label: 'Email',
          admin: {
            description:
              'Shown to customers, and the inbox that receives new orders, enquiries and payment alerts.',
          },
        },
        {
          name: 'whatsapp',
          type: 'text',
          label: 'WhatsApp number',
          admin: {
            description: 'Digits only, with the country code. For example: 919840821526',
          },
        },
        {
          name: 'address',
          type: 'textarea',
          label: 'Address',
          admin: {
            description:
              'Shown on the contact page and in the footer. Also places the kitchen on the /delivery-areas map unless a pin is set there.',
          },
        },
      ],
    },
    {
      name: 'social',
      type: 'group',
      label: 'Social media',
      admin: {
        description:
          'Full profile addresses starting with https://. Each one you fill in shows as an icon in the footer; leave a box empty to hide that icon.',
      },
      fields: (
        [
          ['instagram', 'Instagram', 'https://www.instagram.com/unave'],
          ['facebook', 'Facebook', 'https://www.facebook.com/unave'],
          ['youtube', 'YouTube', 'https://www.youtube.com/@unave'],
          ['x', 'X (Twitter)', 'https://x.com/unave'],
          ['linkedin', 'LinkedIn', 'https://www.linkedin.com/company/unave'],
        ] as const
      ).map(([name, label, example]) => ({
        name,
        type: 'text' as const,
        label,
        validate: (value: null | string | undefined) =>
          !value || /^https:\/\/\S+$/.test(value) || 'Use a full web address starting with https://',
        admin: { description: `For example ${example}` },
      })),
    },
  ],
  hooks: {
    afterChange: [revalidateSiteSettings],
  },
}
