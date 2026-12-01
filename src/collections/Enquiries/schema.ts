import { z } from 'zod'

/**
 * The one set of rules for the contact form on `/contact`.
 *
 * Free of `node:` imports and of Payload, like the password schema, because the
 * browser runs the same rules as the visitor types. The endpoint is the real
 * gate; with JavaScript off the form's HTML `required` and length attributes
 * keep an honest visitor from losing typed text to a server-side rejection.
 *
 * An enquiry's email is a reply address, not a credential, so the check here is
 * deliberately its own and stays looser than anything the `customers` collection
 * would accept.
 */

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** The limits the form's `minLength` and `maxLength` attributes share with the rules. */
export const ENQUIRY_LIMITS = {
  email: { max: 254 },
  message: { max: 2000, min: 10 },
  name: { max: 80, min: 2 },
  phone: { max: 20, minDigits: 10 },
} as const

const { email, message, name, phone } = ENQUIRY_LIMITS

const emailSchema = z
  .string()
  .transform((value) => value.trim().toLowerCase())
  .refine((value) => value.length <= email.max && EMAIL_PATTERN.test(value), {
    message: 'Please enter a valid email address.',
  })

const digitsIn = (value: string): number => (value.match(/\d/g) ?? []).length

/**
 * Optional, and loose on purpose: people write `+91 98xxx` and `098xxx` and both
 * are a phone. What matters is that there are enough digits to call back on.
 */
const phoneSchema = z
  .string()
  .trim()
  .max(phone.max, { message: `Keep the phone number to ${phone.max} characters or fewer.` })
  .refine((value) => value.length === 0 || digitsIn(value) >= phone.minDigits, {
    message: `Please enter a valid phone number, at least ${phone.minDigits} digits.`,
  })

export const enquirySchema = z.object({
  email: emailSchema,
  message: z
    .string()
    .trim()
    .min(message.min, {
      message: `Please add a few words about what you need, at least ${message.min} characters.`,
    })
    .max(message.max, { message: `Keep your message to ${message.max} characters or fewer.` }),
  name: z
    .string()
    .trim()
    .min(name.min, { message: `Please tell us your name, at least ${name.min} characters.` })
    .max(name.max, { message: `Keep your name to ${name.max} characters or fewer.` }),
  phone: phoneSchema,
})

export type Enquiry = z.infer<typeof enquirySchema>

/**
 * The honeypot: a field a person never sees and a script fills in. It is named
 * after the one thing a spam bot assumes a web form wants to know.
 */
export const ENQUIRY_HONEYPOT_FIELD = 'website'
