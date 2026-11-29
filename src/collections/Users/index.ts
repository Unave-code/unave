import { APIError, type CollectionConfig } from 'payload'

import { isAdmin, isAdminField } from '../../access/isAdmin'
import { hasStaffRole } from '../../access/isStaff'
import { adminOrSelf, staffOrSelf } from '../../access/staffOrSelf'
import { checkStaffLoginIpLimit, getClientIp } from '../../utilities/rateLimit'

export const Users: CollectionConfig = {
  slug: 'users',
  access: {
    admin: ({ req: { user } }) => hasStaffRole(user),
    create: isAdmin,
    delete: isAdmin,
    read: staffOrSelf('users'),
    // Staff may change only their own account; only an admin changes another's.
    update: adminOrSelf('users'),
  },
  admin: {
    group: 'Settings',
    defaultColumns: ['name', 'email', 'role'],
    useAsTitle: 'name',
  },
  // Payload's defaults, plus a cookie the browser only sends over HTTPS. Off
  // outside production so sign-in works on plain http in development.
  auth: {
    cookies: { secure: process.env.NODE_ENV === 'production' },
  },
  hooks: {
    beforeChange: [
      // New accounts are staff, but someone has to be able to manage them: the
      // account created on an empty site is always an admin.
      async ({ data, operation, req }) => {
        if (operation !== 'create') return data
        const { totalDocs } = await req.payload.count({ collection: 'users', req })
        return totalDocs === 0 ? { ...data, role: 'admin' } : data
      },
    ],
    beforeOperation: [
      // The account lock stops guessing at one account; this stops one address
      // guessing across many.
      ({ args, operation, req }) => {
        if (operation === 'login' && checkStaffLoginIpLimit(getClientIp(req.headers)).limited) {
          throw new APIError('Too many sign-in attempts. Please wait a few minutes and try again.', 429)
        }
        return args
      },
    ],
  },
  fields: [
    {
      name: 'name',
      type: 'text',
    },
    {
      name: 'role',
      type: 'select',
      access: {
        create: isAdminField,
        update: isAdminField,
      },
      admin: {
        description: 'Admins manage users. Staff run the content and the enquiries.',
        position: 'sidebar',
      },
      defaultValue: 'staff',
      options: [
        {
          label: 'Admin',
          value: 'admin',
        },
        {
          label: 'Staff',
          value: 'staff',
        },
      ],
      required: true,
    },
  ],
  timestamps: true,
}
