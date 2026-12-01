'use client'

import React, { useState } from 'react'

import { CTA_BASE, CTA_VARIANTS } from '@/components/Cta'
import { AUTH_FIELD_ERROR, AUTH_INPUT_INVALID } from '@/components/CustomerAuth/styles'
import { customerProfileSchema } from '@/utilities/customerProfile'
import { DELIVERY_CHECK_CTA, DELIVERY_CHECK_LABEL } from '@/utilities/deliveryAreaCopy'
import { toFieldErrors } from '@/utilities/fieldErrors'
import { useLiveValidation } from '@/utilities/useLiveValidation'
import { cn } from '@/utilities/ui'

const pincodeSchema = customerProfileSchema.pick({ pincode: true })

/**
 * The pincode check: a plain GET form the server answers, so it works with
 * JavaScript off. With it on, the shape of the pincode is checked as it is typed.
 */
export const PincodeCheckForm: React.FC<{
  action: string
  /** Set when the page is showing an answer, which then describes the field. */
  answerId?: string
  /** Whether that answer says the submitted value was not a pincode. */
  answerInvalid: boolean
  /** The server's answer, drawn under the form. */
  children?: React.ReactNode
  defaultValue: string
}> = ({ action, answerId, answerInvalid, children, defaultValue }) => {
  const { errors, formProps, validateAll } = useLiveValidation((values) => {
    const result = pincodeSchema.safeParse(values)
    return result.success ? {} : toFieldErrors(result.error)
  })
  /* A "that is not a pincode" answer belongs to the value that was submitted. It
     says it until the field is edited; from then on the live message does, so the
     two are never on screen together. */
  const [edited, setEdited] = useState(false)
  const answerSpeaks = answerInvalid && !edited
  const showAnswer = !answerInvalid || !edited
  const error = answerSpeaks ? undefined : errors.pincode
  const describedBy = error ? 'delivery-pincode-error' : showAnswer ? answerId : undefined

  return (
    <>
      <form
        action={action}
        className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start"
        method="get"
        onSubmit={(event) => {
          if (validateAll()) event.preventDefault()
        }}
        {...formProps}
      >
        <div className="min-w-0 flex-1">
          <label className="text-ink-900 block text-sm font-semibold" htmlFor="delivery-pincode">
            {DELIVERY_CHECK_LABEL}
          </label>
          <input
            aria-describedby={describedBy}
            aria-invalid={Boolean(error) || answerSpeaks || undefined}
            autoComplete="postal-code"
            className={cn(
              'border-line text-ink-900 hover:border-ink-400 mt-2 block h-13 w-full rounded-sm border bg-white px-4 text-base tracking-wide tabular-nums transition-colors focus:border-green-700 focus:ring-[3px] focus:ring-green-500 focus:outline-none motion-reduce:transition-none',
              error && AUTH_INPUT_INVALID,
            )}
            defaultValue={defaultValue}
            id="delivery-pincode"
            inputMode="numeric"
            maxLength={6}
            name="pincode"
            onChange={() => setEdited(true)}
            pattern="\d{6}"
            placeholder="600091"
          />
          {error ? (
            <p className={cn(AUTH_FIELD_ERROR, 'mt-1.5')} id="delivery-pincode-error" role="alert">
              {error}
            </p>
          ) : null}
        </div>
        {/* Offset by the label's height, so an error below never moves the button. */}
        <button className={cn(CTA_BASE, CTA_VARIANTS.primary, 'sm:mt-7')} type="submit">
          {DELIVERY_CHECK_CTA}
        </button>
      </form>
      {showAnswer ? children : null}
    </>
  )
}
