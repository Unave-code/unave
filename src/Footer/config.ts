import { isStaff } from '@/access/isStaff'
import type { GlobalConfig } from 'payload'

import { link } from '@/fields/link'
import { revalidateFooter } from './hooks/revalidateFooter'

/**
 * The footer (design.md §6.15): a short tagline, the Explore and Policies columns,
 * the disclaimer and the copyright line. The contact column is built from the
 * kitchen's details in Website → Site settings, not edited here.
 */
export const Footer: GlobalConfig = {
  slug: 'footer',
  access: {
    read: () => true,
    // Without this Payload lets any signed in user, customers included, edit it.
    update: isStaff,
  },
  admin: {
    description: 'The closing band on every page: tagline, link columns, licences, disclaimer. Contact details live in Site settings.',
    group: 'Website',
  },
  fields: [
    {
      name: 'tagline',
      type: 'text',
      label: 'Tagline',
      defaultValue:
        'Healthy, nutrition-conscious and diabetes-conscious meals, cooked in our kitchen and delivered on schedule.',
    },
    {
      name: 'columns',
      type: 'array',
      label: 'Link columns',
      maxRows: 4,
      admin: {
        description:
          'Two to three columns works best. The contact column is built from Website → Site settings.',
        initCollapsed: true,
        components: {
          RowLabel: '@/Footer/RowLabel#RowLabel',
        },
      },
      defaultValue: [
        {
          title: 'Explore',
          links: [
            { link: { type: 'custom', url: '/about', label: 'About us' } },
            { link: { type: 'custom', url: '/#how-it-works', label: 'How it works' } },
            { link: { type: 'custom', url: '/#faq', label: 'FAQ' } },
          ],
        },
        {
          title: 'Policies',
          links: [
            { link: { type: 'custom', url: '/delivery', label: 'Delivery' } },
            { link: { type: 'custom', url: '/refunds', label: 'Refunds' } },
            { link: { type: 'custom', url: '/cancellation', label: 'Cancellation' } },
            { link: { type: 'custom', url: '/terms', label: 'Terms' } },
            { link: { type: 'custom', url: '/privacy', label: 'Privacy' } },
          ],
        },
      ],
      fields: [
        {
          name: 'title',
          type: 'text',
          label: 'Column title',
          required: true,
        },
        {
          name: 'links',
          type: 'array',
          label: 'Links',
          minRows: 1,
          fields: [
            link({
              appearances: false,
            }),
          ],
        },
      ],
    },
    {
      name: 'fssaiNumber',
      type: 'text',
      label: 'FSSAI licence number',
      // A placeholder until the real licence number is entered here.
      defaultValue: '00000000000000',
      validate: (value: null | string | undefined) =>
        !value || /^\d{14}$/.test(value) || 'An FSSAI licence number is exactly 14 digits.',
      admin: {
        description:
          'Shown in the footer beside the FSSAI logo. 14 digits. Leave empty to hide both.',
      },
    },
    {
      name: 'gstNumber',
      type: 'text',
      label: 'GSTIN',
      // No placeholder: a made-up GSTIN would be a false tax claim, so it stays
      // hidden until the real one is entered.
      validate: (value: null | string | undefined) =>
        !value ||
        /^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/.test(value) ||
        'A GSTIN is 15 characters, like 33ABCDE1234F1Z5 (capital letters).',
      admin: {
        description: 'Shown in the footer under the FSSAI licence. The 15-character GSTIN, for example 33ABCDE1234F1Z5. Leave empty to hide it.',
      },
    },
    {
      name: 'notice',
      type: 'textarea',
      label: 'Disclaimer',
      defaultValue:
        'Our meals are food options and are not a substitute for medical or nutritional advice.',
      admin: {
        description: 'The small line at the very bottom of the footer (design.md §6.15).',
      },
    },
    {
      name: 'copyright',
      type: 'text',
      label: 'Copyright line',
      defaultValue: '© UNAVE',
    },
    {
      name: 'credit',
      type: 'text',
      label: 'Credit line',
      defaultValue: 'Powered by AYN Tech Media',
      admin: {
        description: 'The small line under the copyright naming who built the site. Leave empty to hide it.',
      },
    },
    {
      name: 'creditUrl',
      type: 'text',
      label: 'Credit link',
      defaultValue: 'https://www.ayntechmedia.com/',
      validate: (value: null | string | undefined) =>
        !value || /^https:\/\/\S+$/.test(value) || 'Use a full web address starting with https://',
      admin: {
        description: 'Optional. A web address starting with https:// makes the credit line a link. It opens in a new tab.',
      },
    },
  ],
  hooks: {
    afterChange: [revalidateFooter],
  },
}
