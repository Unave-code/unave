'use client'

import React from 'react'

import { CTA_BASE, CTA_VARIANTS } from '@/components/Cta'
import { FormGuardFields } from '@/components/FormGuardFields'
import {
  type CustomerAuthIntent,
  customerAuthSchemas,
  toFieldErrors,
} from '@/auth/password/schema'
import { useLiveValidation } from '@/utilities/useLiveValidation'
import { cn } from '@/utilities/ui'

import { PasswordField } from './PasswordField'
import type { TurnstileAction } from '@/utilities/turnstileActions'

import { AuthField, AuthTextField, type TextFieldProps } from './fields'
import { CUSTOMER_AUTH_EMAIL_LABEL, CUSTOMER_AUTH_PASSWORD_HINT } from './copy'
import { AUTH_FIELD_ERROR } from './styles'

interface PasswordSpec {
  /** A quiet link opposite the label, such as Forgot your password?. */
  action?: React.ReactNode
  autoComplete: 'current-password' | 'new-password'
  /**
   * `undefined` keeps the default hint and `null` removes it. A sign-in form wants
   * no hint: someone who already has a password does not need to be told how long a
   * new one has to be.
   */
  hint?: string | null
  label: string
}

interface Props {
  /**
   * The Payload endpoint this form posts to. A plain HTML form, so it posts and
   * redirects without JavaScript, and the endpoint answers with the same `?error=`
   * codes the Google half already uses.
   */
  action: string
  /** The Turnstile site key from `turnstileSiteKey()`, when the endpoint checks it. */
  challenge?: string
  /** The form's Turnstile action, which its endpoint checks the token against. Needed with `challenge`. */
  challengeAction?: TurnstileAction
  className?: string
  /** Hidden fields, used by the reset form to carry its token back. */
  children?: React.ReactNode
  emailField?: boolean
  idPrefix: string
  /** Which rule set the browser applies before it lets the form post. */
  intent: CustomerAuthIntent
  /**
   * Extra labelled inputs between the email and the password, as the sign-up card
   * needs. Their rules live in the same schema the `intent` names, so their
   * messages come from the one Zod pass the form already runs.
   */
  fields?: TextFieldProps[]
  /** `false` for the forgot-password card, which asks only for an address. */
  password?: PasswordSpec | false
  /** The signed fill-time stamp from `issueFormStamp`, drawn by the page. */
  stamp?: string
  submit: string
  /** `secondary` for a form that sits beside the card's main one. */
  variant?: keyof typeof CTA_VARIANTS
}

/**
 * The password form shared by all four account screens.
 *
 * Validation is Zod, and it is the same schema the endpoint runs (`customerAuthSchemas`
 * from `src/auth/password/schema.ts`), applied live by `useLiveValidation`. Once
 * hydrated the form is marked `noValidate`, so the browser's own `required` and
 * `type="email"` checks cannot swallow the `submit` event and hide Zod's messages.
 * The endpoint is still the real gate.
 *
 * It remains a normal HTML form, so with JavaScript off it posts and the endpoint
 * answers with a `?error=` line.
 */
export const PasswordForm: React.FC<Props> = ({
  action,
  challenge,
  challengeAction,
  children,
  className,
  emailField = false,
  fields,
  idPrefix,
  intent,
  password = {
    autoComplete: 'current-password',
    label: 'Password',
  },
  stamp,
  submit,
  variant = 'primary',
}) => {
  const { errors, formProps, validateAll } = useLiveValidation((values) => {
    const result = customerAuthSchemas[intent].safeParse(values)
    return result.success ? {} : toFieldErrors(result.error)
  })

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (validateAll()) event.preventDefault()
  }

  return (
    <form
      action={action}
      className={cn('flex flex-col gap-5 short:gap-4 shorter:gap-2', className)}
      method="post"
      onSubmit={handleSubmit}
      {...formProps}
    >
      {/* The reset link's token has no field of its own to report against. */}
      {errors.token ? (
        <p className={AUTH_FIELD_ERROR} role="alert">
          {errors.token}
        </p>
      ) : null}

      {emailField ? (
        <AuthField
          autoComplete="email"
          error={errors.email}
          id={`${idPrefix}-email`}
          label={CUSTOMER_AUTH_EMAIL_LABEL}
          name="email"
        />
      ) : null}

      {(fields ?? []).map((field) => (
        <AuthTextField
          autoComplete={field.autoComplete}
          error={errors[field.name]}
          hint={field.hint}
          id={field.id}
          inputMode={field.inputMode}
          key={field.name}
          label={field.label}
          name={field.name}
          required={field.required}
          type={field.type}
        />
      ))}

      {password ? (
        <PasswordField
          action={password.action}
          autoComplete={password.autoComplete}
          error={errors.password}
          hint={
            (password.hint === undefined ? CUSTOMER_AUTH_PASSWORD_HINT : password.hint) ?? undefined
          }
          id={`${idPrefix}-password`}
          label={password.label}
          name="password"
        />
      ) : null}

      {children}

      <FormGuardFields challenge={challenge} challengeAction={challengeAction} idPrefix={idPrefix} stamp={stamp} />

      <button
        className={cn(CTA_BASE, CTA_VARIANTS[variant], 'mt-2 short:mt-1 w-full')}
        type="submit"
      >
        {submit}
      </button>
    </form>
  )
}
