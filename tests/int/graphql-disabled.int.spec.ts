// @vitest-environment node
import { describe, expect, it } from 'vitest'

import config from '@/payload.config'

describe('GraphQL', () => {
  /**
   * Payload's GraphQL schema adds its own login and forgot-password mutations for
   * every auth collection. They skip the rate limits, the Turnstile check and the
   * form guard in `src/auth/password/endpoints.ts`, so the API stays off.
   */
  it('is disabled, so no mutation goes around the guarded sign-in routes', async () => {
    const { graphQL } = await config

    expect(graphQL.disable).toBe(true)
  }, 60_000)
})
