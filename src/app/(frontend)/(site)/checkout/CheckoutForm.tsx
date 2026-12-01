'use client'

import { Banknote, CreditCard, Lock, Mail, MapPin } from 'lucide-react'
import React, { useState } from 'react'
import Script from 'next/script'

import { CTA_BASE, CTA_VARIANTS } from '@/components/Cta'
import { orderCreateSchema, orderDeliverySchema } from '@/collections/Orders/schema'
import { deliveryCheck, type DeliveryAreasSource } from '@/utilities/deliveryArea'
import { CHECKOUT_PINCODE_NOT_SERVED } from '@/utilities/deliveryAreaCopy'
import { toFieldErrors } from '@/utilities/fieldErrors'
import { useLiveValidation } from '@/utilities/useLiveValidation'
import { cn } from '@/utilities/ui'

import {
  checkoutCashNote,
  CHECKOUT_ADDRESS_LABEL,
  CHECKOUT_ADDRESS_OPTIONAL_LABEL,
  CHECKOUT_CITY_LABEL,
  CHECKOUT_DELIVERY_HEADING,
  CHECKOUT_DELIVERY_INTRO,
  CHECKOUT_NAME_LABEL,
  CHECKOUT_NOTE_LABEL,
  CHECKOUT_NOTE_PLACEHOLDER,
  CHECKOUT_PAY_BY_LEGEND,
  CHECKOUT_PAY_CASH_HINT,
  CHECKOUT_PAY_CASH_LABEL,
  CHECKOUT_PAY_CTA,
  CHECKOUT_PAY_ONLINE_HINT,
  CHECKOUT_PAY_ONLINE_LABEL,
  CHECKOUT_PAY_PENDING,
  CHECKOUT_PLACE_CTA,
  CHECKOUT_PLACE_PENDING,
  CHECKOUT_PHONE_LABEL,
  CHECKOUT_PINCODE_LABEL,
  CHECKOUT_STATE_LABEL,
} from './copy'
import { type KitchenContact, PincodeNotServedDialog } from './PincodeNotServedDialog'
import { useCashCheckout } from './useCashCheckout'
import { useRazorpayCheckout } from './useRazorpayCheckout'

/**
 * The checkout form (spec 0007, AC-4 and AC-5).
 *
 * It posts the delivery details and the optional note to
 * `/api/orders/create`, then opens the Razorpay popup with what comes back. The
 * lines are never part of the request: the server reads the cart cookie itself,
 * resolves every line from the product records, and opens the gateway order for the
 * sum, so this component never sends an amount and never needs to be trusted.
 * When the popup reports success, the browser posts the returned values to
 * `/api/orders/verify`, which writes the paid order and answers its id, and the
 * browser walks to that order page. A confirmation that never arrives leaves the
 * payment to the signed webhook and shows one plain sentence instead of a page
 * for an order that may not exist.
 *
 * With cash on delivery offered and chosen, the same details go to
 * `/api/orders/cash` instead, which places the order at once (useCashCheckout).
 *
 * The delivery and note rules are the same Zod schemas the endpoint enforces,
 * checked live as each field is filled in, so a value the browser accepts is a
 * value the server accepts too.
 */

const FIELD_LABEL = 'text-ink-900 block text-sm font-semibold'
const FIELD_ERROR = 'text-error mt-1.5 text-sm'
const FIELD_INPUT =
  'border-line text-ink-900 hover:border-ink-400 bg-white focus:border-green-700 focus:ring-green-500 mt-2 block h-12 w-full rounded-sm border px-4 text-base transition-colors focus:ring-[3px] focus:outline-none motion-reduce:transition-none'

const FIELD_INPUT_INVALID = 'border-error focus:border-error focus:ring-error'

const FieldError: React.FC<{ id: string; message?: string }> = ({ id, message }) =>
  message ? (
    <p className={FIELD_ERROR} id={`${id}-error`} role="alert">
      {message}
    </p>
  ) : null

type PayBy = 'cash' | 'online'

/** One payment choice: a card of at least 44px holding a native radio, so keyboards and screen readers get a real radio group. */
const PayOption: React.FC<{
  checked: boolean
  hint: string
  icon: React.ReactNode
  label: string
  onChange: () => void
  value: PayBy
}> = ({ checked, hint, icon, label, onChange, value }) => (
  <label
    className={cn(
      'border-line flex min-h-14 cursor-pointer items-start gap-3 rounded-lg border bg-white p-4 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-green-500 motion-reduce:transition-none',
      checked ? 'border-green-700 bg-green-50' : 'hover:border-ink-400',
    )}
  >
    <input
      checked={checked}
      className="mt-1 size-5 shrink-0 accent-green-700 focus:outline-none"
      name="payBy"
      onChange={onChange}
      type="radio"
      value={value}
    />
    <span className="min-w-0">
      <span className="text-ink-900 flex items-center gap-2 text-base font-semibold">
        <span aria-hidden="true" className="text-green-700">
          {icon}
        </span>
        {label}
      </span>
      <span className="text-ink-600 mt-1 block text-sm leading-5">{hint}</span>
    </span>
  </label>
)

/**
 * What the browser checks: the delivery rules and the note's limit, both the very
 * schemas the order endpoints run.
 */
const checkoutSchema = orderDeliverySchema.extend({ note: orderCreateSchema.shape.note })

/** One delivery field: its label, the input (id `checkout-<name>`) and its error. */
const CheckoutField: React.FC<{
  autoComplete: string
  defaultValue: string
  error?: string
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode']
  label: string
  name: string
  type?: string
}> = ({ autoComplete, defaultValue, error, inputMode, label, name, type }) => (
  <div>
    <label className={FIELD_LABEL} htmlFor={`checkout-${name}`}>
      {label}
    </label>
    <input
      aria-describedby={error ? `checkout-${name}-error` : undefined}
      aria-invalid={error ? true : undefined}
      autoComplete={autoComplete}
      className={cn(FIELD_INPUT, error && FIELD_INPUT_INVALID)}
      defaultValue={defaultValue}
      id={`checkout-${name}`}
      inputMode={inputMode}
      name={name}
      type={type}
    />
    <FieldError id={`checkout-${name}`} message={error} />
  </div>
)

export const CheckoutForm: React.FC<{
  /** The delivery areas, so an unserved pincode is caught before the popup; the endpoint is the real gate. */
  areas: DeliveryAreasSource
  /** The kitchen's phone, WhatsApp and email, offered when a pincode is refused. */
  contact: KitchenContact
  defaults: {
    city: string
    foodPreference: string
    line1: string
    line2: string
    name: string
    phone: string
    pincode: string
    state: string
  }
  /** Whether cash on delivery is on and this total is within its limit; the cash endpoint checks again. */
  cashOffered: boolean
  email: string
  /** The cart total, already formatted, shown on the pay button. */
  total: string
}> = ({ areas, cashOffered, contact, defaults, email, total }) => {
  const { errors, formProps, readValues, setErrors, validateAll } = useLiveValidation((values) => {
    const result = checkoutSchema.safeParse(values)
    const found = result.success ? {} : toFieldErrors(result.error)

    // The pincode's own shape rule speaks first; only then is the area looked up.
    if (!found.pincode && deliveryCheck(areas, (values.pincode ?? '').trim()) === 'not-served') {
      found.pincode = CHECKOUT_PINCODE_NOT_SERVED
    }

    return found
  })
  const online = useRazorpayCheckout(email)
  const cash = useCashCheckout()
  const [payBy, setPayBy] = useState<PayBy>('online')
  const payingCash = cashOffered && payBy === 'cash'
  const busy = online.busy || cash.busy
  const message = payingCash ? cash.message : online.message
  const [localRefusal, setLocalRefusal] = useState(false)
  const [refusedPincode, setRefusedPincode] = useState('')
  const dialogOpen = localRefusal || online.pincodeRefused || cash.pincodeRefused

  const closeDialog = () => {
    setLocalRefusal(false)
    online.clearPincodeRefused()
    cash.clearPincodeRefused()
    document.getElementById('checkout-pincode')?.focus()
  }

  const startPayment = async () => {
    const found = validateAll()

    if (found) {
      // An unserved pincode that is the only thing wrong also gets the dialog,
      // which offers the kitchen's contacts.
      if (found.pincode === CHECKOUT_PINCODE_NOT_SERVED && Object.keys(found).length === 1) {
        setRefusedPincode((readValues().pincode ?? '').trim())
        setLocalRefusal(true)
      }
      return
    }

    const values = readValues()
    const parsed = orderDeliverySchema.safeParse(values)
    if (!parsed.success) return

    const note = (values.note ?? '').trim()
    setRefusedPincode(parsed.data.pincode)
    setErrors({})
    if (payingCash) await cash.placeOrder(parsed, note)
    else await online.pay(parsed, note)
  }

  return (
    <div>
      <Script src="https://checkout.razorpay.com/v1/checkout.js" />

      <PincodeNotServedDialog contact={contact} onClose={closeDialog} open={dialogOpen} pincode={refusedPincode} />

      <form
        className="bg-card flex flex-col gap-5 rounded-2xl p-6 shadow-sm sm:p-8"
        method="post"
        onSubmit={(event) => {
          event.preventDefault()
          void startPayment()
        }}
        {...formProps}
      >
        <input
          id="checkout-foodPreference"
          name="foodPreference"
          type="hidden"
          value={defaults.foodPreference}
        />
        <div>
          <h2 className="flex items-center gap-2.5 text-lg font-bold text-green-900">
            <span
              aria-hidden="true"
              className="grid size-8 place-items-center rounded-full bg-green-50 text-green-700"
            >
              <MapPin className="size-4" strokeWidth={2} />
            </span>
            {CHECKOUT_DELIVERY_HEADING}
          </h2>
          <p className="text-ink-600 mt-2 text-sm leading-6">{CHECKOUT_DELIVERY_INTRO}</p>
          <p className="text-ink-600 mt-3 inline-flex items-center gap-2 rounded-pill bg-green-50 px-3 py-1.5 text-sm">
            <Mail aria-hidden="true" className="size-4 text-green-700" strokeWidth={2} />
            <span>
              Signed in as <span className="text-ink-900 font-semibold">{email}</span>
            </span>
          </p>
        </div>

        <CheckoutField autoComplete="name" defaultValue={defaults.name} error={errors.name} label={CHECKOUT_NAME_LABEL} name="name" type="text" />

        <div className="grid gap-5 sm:grid-cols-2">
          <CheckoutField autoComplete="tel" defaultValue={defaults.phone} error={errors.phone} inputMode="tel" label={CHECKOUT_PHONE_LABEL} name="phone" type="tel" />

          <CheckoutField autoComplete="postal-code" defaultValue={defaults.pincode} error={errors.pincode} inputMode="numeric" label={CHECKOUT_PINCODE_LABEL} name="pincode" />
        </div>

        <CheckoutField autoComplete="address-line1" defaultValue={defaults.line1} error={errors.line1} label={CHECKOUT_ADDRESS_LABEL} name="line1" type="text" />

        <CheckoutField autoComplete="address-line2" defaultValue={defaults.line2} error={errors.line2} label={CHECKOUT_ADDRESS_OPTIONAL_LABEL} name="line2" type="text" />

        <div className="grid gap-5 sm:grid-cols-2">
          <CheckoutField autoComplete="address-level2" defaultValue={defaults.city} error={errors.city} label={CHECKOUT_CITY_LABEL} name="city" type="text" />

          <CheckoutField autoComplete="address-level1" defaultValue={defaults.state} error={errors.state} label={CHECKOUT_STATE_LABEL} name="state" type="text" />
        </div>

        <div>
          <label className={FIELD_LABEL} htmlFor="checkout-note">
            {CHECKOUT_NOTE_LABEL}
          </label>
          <textarea
            aria-describedby={errors.note ? 'checkout-note-error' : undefined}
            aria-invalid={errors.note ? true : undefined}
            className={cn(FIELD_INPUT, 'h-auto min-h-24 py-2', errors.note && FIELD_INPUT_INVALID)}
            id="checkout-note"
            name="note"
            placeholder={CHECKOUT_NOTE_PLACEHOLDER}
            rows={3}
          />
          <FieldError id="checkout-note" message={errors.note} />
        </div>

        {message ? (
          <p className="text-ink-900 bg-gold-100 rounded-sm p-4 text-sm leading-6" role="alert">
            {message}
          </p>
        ) : null}

        {cashOffered ? (
          <fieldset className="border-line border-t pt-5">
            <legend className="text-ink-900 float-left mb-3 w-full text-base font-bold">
              {CHECKOUT_PAY_BY_LEGEND}
            </legend>
            <div className="clear-both grid gap-3 sm:grid-cols-2">
              <PayOption
                checked={payBy === 'online'}
                hint={CHECKOUT_PAY_ONLINE_HINT}
                icon={<CreditCard className="size-4" strokeWidth={2} />}
                label={CHECKOUT_PAY_ONLINE_LABEL}
                onChange={() => setPayBy('online')}
                value="online"
              />
              <PayOption
                checked={payBy === 'cash'}
                hint={CHECKOUT_PAY_CASH_HINT}
                icon={<Banknote className="size-4" strokeWidth={2} />}
                label={CHECKOUT_PAY_CASH_LABEL}
                onChange={() => setPayBy('cash')}
                value="cash"
              />
            </div>
          </fieldset>
        ) : null}

        <div className={cn(cashOffered ? 'pt-1' : 'border-line mt-1 border-t pt-5')}>
          <button
            className={cn(CTA_BASE, CTA_VARIANTS.primary, 'w-full disabled:opacity-70')}
            disabled={busy}
            type="submit"
          >
            {payingCash ? (
              busy ? CHECKOUT_PLACE_PENDING : `${CHECKOUT_PLACE_CTA} · ${total}`
            ) : (
              <>
                <Lock aria-hidden="true" className="size-4" strokeWidth={2.25} />
                {busy ? CHECKOUT_PAY_PENDING : `${CHECKOUT_PAY_CTA} · ${total}`}
              </>
            )}
          </button>
          <p className="text-ink-600 mt-3 text-center text-sm">
            {payingCash ? checkoutCashNote(total) : 'Payment opens in a secure Razorpay window.'}
          </p>
        </div>
      </form>
    </div>
  )
}
