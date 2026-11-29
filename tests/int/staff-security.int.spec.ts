// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest'

import { Users } from '@/collections/Users'
import { resetRateLimits, STAFF_LOGIN_IP_LIMIT } from '@/utilities/rateLimit'

const auth = Users.auth as { cookies?: { secure?: boolean } }
const role = Users.fields.find((field) => 'name' in field && field.name === 'role') as {
  defaultValue?: unknown
}

/** A request as the hooks see it, with `existing` staff accounts already stored. */
const request = (ip: string, existing = 1) =>
  ({
    headers: new Headers({ 'x-forwarded-for': ip }),
    payload: { count: async () => ({ totalDocs: existing }) },
  }) as any

const beforeOperation = (operation: string, ip: string) =>
  Users.hooks!.beforeOperation![0]({ args: {}, operation, req: request(ip) } as any)

const beforeChange = (operation: string, data: object, existing: number) =>
  Users.hooks!.beforeChange![0]({ data, operation, req: request('203.0.113.1', existing) } as any)

beforeEach(() => resetRateLimits())

describe('staff role', () => {
  it('defaults a new account to staff', () => {
    expect(role.defaultValue).toBe('staff')
  })

  it('makes the very first account an admin, so the site can be managed', async () => {
    await expect(beforeChange('create', { role: 'staff' }, 0)).resolves.toMatchObject({
      role: 'admin',
    })
  })

  it('leaves later accounts and updates as they were sent', async () => {
    await expect(beforeChange('create', { role: 'staff' }, 1)).resolves.toMatchObject({
      role: 'staff',
    })
    await expect(beforeChange('update', { role: 'staff' }, 0)).resolves.toMatchObject({
      role: 'staff',
    })
  })
})

describe('staff cookie', () => {
  it('is Secure in production only', () => {
    expect(auth.cookies?.secure).toBe(process.env.NODE_ENV === 'production')
  })
})

describe('staff sign-in limit', () => {
  const attempt = async (ip: string) => beforeOperation('login', ip)

  it('refuses an address with a 429 once it passes the limit', async () => {
    for (let i = 0; i < STAFF_LOGIN_IP_LIMIT; i += 1) await attempt('203.0.113.7')

    await expect(attempt('203.0.113.7')).rejects.toMatchObject({ status: 429 })
    await expect(attempt('203.0.113.8')).resolves.toBeDefined()
  })

  it('does not count other operations', async () => {
    for (let i = 0; i <= STAFF_LOGIN_IP_LIMIT; i += 1) {
      await beforeOperation('read', '203.0.113.9')
    }

    await expect(attempt('203.0.113.9')).resolves.toBeDefined()
  })
})
