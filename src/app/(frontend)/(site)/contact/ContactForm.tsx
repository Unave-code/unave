'use client'

import React from 'react'

import { ENQUIRY_LIMITS, enquirySchema } from '@/collections/Enquiries/schema'
import {
  AUTH_FIELD_ERROR,
  AUTH_INPUT,
  AUTH_INPUT_INVALID,
  AUTH_LABEL,
  AUTH_PROBLEM,
} from '@/components/CustomerAuth/styles'
import { CTA_BASE, CTA_VARIANTS } from '@/components/Cta'
import { FormGuardFields } from '@/components/FormGuardFields'
import { toFieldErrors } from '@/utilities/fieldErrors'
import { TURNSTILE_ACTIONS } from '@/utilities/turnstileActions'
import { useLiveValidation } from '@/utilities/useLiveValidation'
import { cn } from '@/utilities/ui'
import {
  CONTACT_EMAIL_LABEL,
  CONTACT_FORM_NOTE,
  CONTACT_MESSAGE_LABEL,
  CONTACT_MESSAGE_PLACEHOLDER,
  CONTACT_NAME_LABEL,
  CONTACT_PHONE_LABEL,
  CONTACT_SUBMIT,
} from '@/utilities/contactCopy'

/** A field's message, tied to its input by `aria-describedby`. */
const FieldError: React.FC<{ id: string; message?: string }> = ({ id, message }) =>
  message ? (
    <p className={AUTH_FIELD_ERROR} id={`${id}-error`} role="alert">
      {message}
    </p>
  ) : null

/**
 * The enquiry form (design.md §6.12), as a plain HTML `method="post"` form.
 *
 * It posts to the Payload endpoint `/api/enquiries/send` and works without
 * JavaScript, like every other public form on the site: the browser's own
 * `required`, length and `type=email` checks are the first gate there. With
 * JavaScript each field is checked as it is filled in, against the same
 * `enquirySchema` the endpoint runs. The server validates again and answers a
 * crafted post with one plain error line.
 */
export const ContactForm: React.FC<{ challenge?: string; error?: string; stamp?: string }> = ({
  challenge,
  error,
  stamp,
}) => {
  const { errors, formProps, validateAll } = useLiveValidation((values) => {
    const result = enquirySchema.safeParse(values)
    return result.success ? {} : toFieldErrors(result.error)
  })

  const invalid = (field: string) => ({
    'aria-describedby': errors[field] ? `contact-${field}-error` : undefined,
    'aria-invalid': errors[field] ? true : undefined,
  })

  // The auth screens' fields, kept at 52px on short screens too (this page scrolls),
  // with a border and placeholder dark enough to meet AA on the white panel.
  const inputClass = (field: string) =>
    cn(
      AUTH_INPUT,
      'border-ink-400 placeholder:text-ink-600 hover:border-ink-600 short:h-13 px-4',
      errors[field] && AUTH_INPUT_INVALID,
    )

  return (
    <form
      action="/api/enquiries/send"
      className="relative flex flex-col gap-6"
      method="post"
      onSubmit={(event) => {
        if (validateAll()) event.preventDefault()
      }}
      {...formProps}
    >
      {error ? (
        <p className={AUTH_PROBLEM} role="alert">
          {error}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label className={AUTH_LABEL} htmlFor="contact-name">
            {CONTACT_NAME_LABEL}
          </label>
          <input
            {...invalid('name')}
            autoComplete="name"
            className={inputClass('name')}
            id="contact-name"
            maxLength={ENQUIRY_LIMITS.name.max}
            minLength={ENQUIRY_LIMITS.name.min}
            name="name"
            required
            type="text"
          />
          <FieldError id="contact-name" message={errors.name} />
        </div>

        <div className="flex flex-col gap-2">
          <label className={AUTH_LABEL} htmlFor="contact-phone">
            {CONTACT_PHONE_LABEL}
          </label>
          <input
            {...invalid('phone')}
            autoComplete="tel"
            className={inputClass('phone')}
            id="contact-phone"
            inputMode="tel"
            maxLength={ENQUIRY_LIMITS.phone.max}
            name="phone"
            required
            type="tel"
          />
          <FieldError id="contact-phone" message={errors.phone} />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <label className={AUTH_LABEL} htmlFor="contact-email">
          {CONTACT_EMAIL_LABEL}
        </label>
        <input
          {...invalid('email')}
          autoComplete="email"
          className={inputClass('email')}
          id="contact-email"
          maxLength={ENQUIRY_LIMITS.email.max}
          name="email"
          required
          type="email"
        />
        <FieldError id="contact-email" message={errors.email} />
      </div>

      <div className="flex flex-col gap-2">
        <label className={AUTH_LABEL} htmlFor="contact-message">
          {CONTACT_MESSAGE_LABEL}
        </label>
        <textarea
          {...invalid('message')}
          className={cn(inputClass('message'), 'short:h-auto h-auto min-h-40 py-3')}
          id="contact-message"
          maxLength={ENQUIRY_LIMITS.message.max}
          minLength={ENQUIRY_LIMITS.message.min}
          name="message"
          placeholder={CONTACT_MESSAGE_PLACEHOLDER}
          required
          rows={6}
        />
        <FieldError id="contact-message" message={errors.message} />
      </div>

      <FormGuardFields
        challenge={challenge}
        challengeAction={TURNSTILE_ACTIONS.contact}
        idPrefix="contact"
        stamp={stamp}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        <button className={cn(CTA_BASE, CTA_VARIANTS.primary, 'shrink-0')} type="submit">
          {CONTACT_SUBMIT}
        </button>
        <p className="text-ink-600 text-sm leading-6">{CONTACT_FORM_NOTE}</p>
      </div>
    </form>
  )
}
