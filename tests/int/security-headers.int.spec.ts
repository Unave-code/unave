// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { scriptPolicy } from '../../securityHeaders'

describe('script policy', () => {
  it('only reports for now, so it cannot break checkout before it is proven', () => {
    expect(scriptPolicy.key).toBe('Content-Security-Policy-Report-Only')
  })

  it('names the outside script hosts the site loads and no wildcard', () => {
    expect(scriptPolicy.value).toBe(
      "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://challenges.cloudflare.com https://www.googletagmanager.com https://embed.tawk.to https://cdn.jsdelivr.net",
    )
  })
})
