import { isEmailish } from '@/auth/password/schema'

/**
 * The rules for a CMS built form (the Form block), shared by the block in the
 * browser and by `guardFormSubmission` on the server. The editor chooses the
 * fields in the admin, so the rules are read from each field's definition rather
 * than written as a fixed schema.
 */

/** The longest answer any one field may store. */
export const FORM_VALUE_MAX_LENGTH = 5000

export interface FormFieldRule {
  blockType: string
  label?: null | string
  name?: null | string
  required?: boolean | null
}

const CHOICES = new Set(['country', 'radio', 'select', 'state'])

/** One field's message for what was entered, or `undefined` when it is fine. */
export const formFieldError = (field: FormFieldRule, value: unknown): string | undefined => {
  const label = field.label?.trim() || field.name || 'This field'
  const text = String(value ?? '').trim()

  if (field.blockType === 'checkbox') {
    return field.required && text !== 'true' ? `Tick “${label}” to continue.` : undefined
  }

  if (!text) {
    if (!field.required) return undefined
    if (field.blockType === 'email') return 'Enter your email address.'
    if (field.blockType === 'number') return `Enter a number for “${label}”.`
    if (CHOICES.has(field.blockType)) return `Choose an option for “${label}”.`
    return `Fill in “${label}”.`
  }

  if (text.length > FORM_VALUE_MAX_LENGTH) {
    return `Keep “${label}” to ${FORM_VALUE_MAX_LENGTH} characters or fewer.`
  }

  if (field.blockType === 'email' && !isEmailish(text)) return 'Please enter a valid email address.'

  if (field.blockType === 'number' && !Number.isFinite(Number(text))) {
    return `Enter a number for “${label}”.`
  }

  return undefined
}
