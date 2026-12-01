'use client'

import { Loader2 } from 'lucide-react'
import React, { useActionState, useState } from 'react'

import {
  AUTH_FIELD_ERROR,
  AUTH_INPUT,
  AUTH_INPUT_INVALID,
  AUTH_LABEL,
} from '@/components/CustomerAuth/styles'
import { Button } from '@/components/ui/button'
import { customerProfileSchema, PINCODE_PATTERN } from '@/utilities/customerProfile'
import { deliveryCheck, type DeliveryAreasSource } from '@/utilities/deliveryArea'
import { PROFILE_PINCODE_NOT_SERVED } from '@/utilities/deliveryAreaCopy'
import { toFieldErrors } from '@/utilities/fieldErrors'
import { useLiveValidation } from '@/utilities/useLiveValidation'
import { cn } from '@/utilities/ui'

import { saveCustomerProfile, type SaveCustomerProfileState } from './actions'
import {
  ACCOUNT_ADDRESS_LINE1_LABEL,
  ACCOUNT_ADDRESS_LINE2_LABEL,
  ACCOUNT_CITY_LABEL,
  ACCOUNT_PHONE_LABEL,
  ACCOUNT_PINCODE_LABEL,
  ACCOUNT_PROFILE_INVALID,
  ACCOUNT_PROFILE_SAVED,
  ACCOUNT_PROFILE_SAVE,
  ACCOUNT_STATE_LABEL,
  ACCOUNT_SESSION_EXPIRED,
} from './copy'

const INITIAL: SaveCustomerProfileState = { status: 'idle' }

interface FieldProps {
  autoComplete?: string
  defaultValue?: string
  error?: string
  /** A quiet note under the field that does not block saving. */
  hint?: string
  id: string
  inputMode?: 'numeric' | 'tel'
  label: string
  name: string
  type?: 'tel' | 'text'
}

/** One labelled input, in the same style as the auth screens' fields. */
const Field: React.FC<FieldProps> = ({
  autoComplete,
  defaultValue,
  error,
  hint,
  id,
  inputMode,
  label,
  name,
  type = 'text',
}) => (
  <div className="flex flex-col gap-2">
    <label className={AUTH_LABEL} htmlFor={id}>
      {label}
    </label>
    <input
      aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
      aria-invalid={error ? true : undefined}
      autoComplete={autoComplete}
      className={cn(AUTH_INPUT, error && AUTH_INPUT_INVALID)}
      defaultValue={defaultValue}
      id={id}
      inputMode={inputMode}
      name={name}
      type={type}
    />
    {error ? (
      <p className={AUTH_FIELD_ERROR} id={`${id}-error`} role="alert">
        {error}
      </p>
    ) : hint ? (
      <p className="text-ink-600 text-sm leading-6" id={`${id}-hint`} role="status">
        {hint}
      </p>
    ) : null}
  </div>
)

export interface ProfileDefaults {
  city: string
  line1: string
  line2: string
  phone: string
  pincode: string
  state: string
}

interface Props {
  /** The delivery areas, to warn (never block) when the saved pincode is outside them. */
  areas?: DeliveryAreasSource
  defaults: ProfileDefaults
}

/**
 * The form that saves the customer's delivery details.
 *
 * The same Zod schema (`customerProfileSchema`) runs here in the browser, live as
 * each field is filled in, and again
 * in the server action, so a rule cannot be looser on one side than the other. The
 * form stays a plain `<form>` with a server action, so it still posts without
 * JavaScript — the browser pass is a courtesy, not the gate.
 */
export const ProfileForm: React.FC<Props> = ({ areas, defaults }) => {
  const [state, formAction, isPending] = useActionState(saveCustomerProfile, INITIAL)
  // The server's field errors come in through the same state, so they too clear
  // as soon as the field is put right.
  const { errors, formProps, validateAll } = useLiveValidation(
    (values) => {
      const result = customerProfileSchema.safeParse(values)
      return result.success ? {} : toFieldErrors(result.error)
    },
    { serverErrors: state.status === 'error' ? state.fieldErrors : undefined },
  )
  const [pincode, setPincode] = useState(defaults.pincode)
  const pincodeHint =
    PINCODE_PATTERN.test(pincode.trim()) && deliveryCheck(areas, pincode) === 'not-served'
      ? PROFILE_PINCODE_NOT_SERVED
      : undefined

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    if (validateAll()) event.preventDefault()
  }

  const handleInput = (event: React.FormEvent<HTMLFormElement>) => {
    formProps.onInput(event)
    const target = event.target
    if (target instanceof HTMLInputElement && target.name === 'pincode') setPincode(target.value)
  }

  if (state.status === 'signed-out') {
    return (
      <p className="text-ink-600 text-sm leading-6" role="alert">
        {ACCOUNT_SESSION_EXPIRED}
      </p>
    )
  }

  return (
    <form
      action={formAction}
      className="flex flex-col gap-6"
      onSubmit={handleSubmit}
      {...formProps}
      onInput={handleInput}
    >
      {state.status === 'error' ? (
        <p className="text-error text-sm font-medium" role="alert">
          {state.message ?? ACCOUNT_PROFILE_INVALID}
        </p>
      ) : null}

      {state.status === 'done' ? (
        <p className="text-green-800 text-sm font-medium" role="status">
          {ACCOUNT_PROFILE_SAVED}
        </p>
      ) : null}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <Field
          autoComplete="tel"
          defaultValue={defaults.phone}
          error={errors.phone}
          id="profile-phone"
          inputMode="tel"
          label={ACCOUNT_PHONE_LABEL}
          name="phone"
          type="tel"
        />

        <Field
          autoComplete="address-line1"
          defaultValue={defaults.line1}
          error={errors.line1}
          id="profile-line1"
          label={ACCOUNT_ADDRESS_LINE1_LABEL}
          name="line1"
        />

        <Field
          autoComplete="address-line2"
          defaultValue={defaults.line2}
          error={errors.line2}
          id="profile-line2"
          label={ACCOUNT_ADDRESS_LINE2_LABEL}
          name="line2"
        />

        <Field
          autoComplete="address-level2"
          defaultValue={defaults.city}
          error={errors.city}
          id="profile-city"
          label={ACCOUNT_CITY_LABEL}
          name="city"
        />

        <Field
          autoComplete="address-level1"
          defaultValue={defaults.state}
          error={errors.state}
          id="profile-state"
          label={ACCOUNT_STATE_LABEL}
          name="state"
        />

        <Field
          autoComplete="postal-code"
          defaultValue={defaults.pincode}
          error={errors.pincode}
          hint={pincodeHint}
          id="profile-pincode"
          inputMode="numeric"
          label={ACCOUNT_PINCODE_LABEL}
          name="pincode"
        />
      </div>

      <div>
        <Button disabled={isPending} type="submit">
          {isPending ? <Loader2 aria-hidden="true" className="animate-spin" /> : null}
          {ACCOUNT_PROFILE_SAVE}
        </Button>
      </div>
    </form>
  )
}