/**
 * Which hosts may serve scripts: this site, Razorpay checkout, Turnstile,
 * Google Tag Manager and the Tawk.to live chat.
 *
 * Report-only: the browser logs what the policy would block, in its console,
 * and blocks nothing, so it adds no protection yet. Once checkout, sign-in, the
 * forms and the admin show no violations on the live site, change the key to
 * `Content-Security-Policy`. `'unsafe-inline'` stays because Next writes inline
 * scripts; removing it needs a per-request nonce.
 */
export const scriptPolicy = {
  key: 'Content-Security-Policy-Report-Only',
  value:
    "script-src 'self' 'unsafe-inline' https://checkout.razorpay.com https://challenges.cloudflare.com https://www.googletagmanager.com https://embed.tawk.to https://cdn.jsdelivr.net",
}
