import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

const pay = vi.fn()

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }))
vi.mock('next/script', () => ({ default: () => null }))
// The admin rich text stack imports stylesheets Node cannot load.
vi.mock('@/components/RichText', () => ({ default: () => null }))
vi.mock('@/app/(frontend)/(site)/checkout/useRazorpayCheckout', () => ({
  useRazorpayCheckout: () => ({
    busy: false,
    clearPincodeRefused: () => {},
    message: null,
    pay,
    pincodeRefused: false,
  }),
}))

import { CheckoutForm } from '@/app/(frontend)/(site)/checkout/CheckoutForm'
import { FormBlock } from '@/blocks/Form/Component'
import { guardFormSubmission } from '@/hooks/guardFormSubmission'
import { CHECKOUT_PINCODE_NOT_SERVED } from '@/utilities/deliveryAreaCopy'

/**
 * Live validation on the checkout form and the CMS Form block, and the server's
 * half of the CMS form rules. No database.
 */

// Radix measures its checkbox, and jsdom has no ResizeObserver.
vi.stubGlobal(
  'ResizeObserver',
  class {
    disconnect() {}
    observe() {}
    unobserve() {}
  },
)

afterEach(() => {
  cleanup()
  pay.mockClear()
})

const type = (field: HTMLElement, value: string) => fireEvent.input(field, { target: { value } })

describe('checkout', () => {
  const defaults = {
    city: 'Chennai',
    foodPreference: 'none',
    line1: '12 Gandhi Street',
    line2: '',
    name: 'Priya',
    phone: '9876543210',
    pincode: '600001',
    state: 'Tamil Nadu',
  }

  const checkout = () =>
    render(
      <CheckoutForm
        areas={{ areas: [{ name: 'Adyar', pincodes: '600001' }], enforce: true }}
        cashOffered={false}
        contact={{} as React.ComponentProps<typeof CheckoutForm>['contact']}
        defaults={defaults}
        email="priya@example.com"
        total="₹100"
      />,
    )

  const submit = (container: HTMLElement) =>
    fireEvent.submit(container.querySelector('form') as HTMLFormElement)

  it('warns of an unserved pincode as soon as the field is left, and clears it', () => {
    checkout()
    const pincode = screen.getByLabelText('Pincode')

    type(pincode, '110001')
    expect(screen.queryByText(CHECKOUT_PINCODE_NOT_SERVED)).toBeNull()

    fireEvent.focusOut(pincode)
    expect(screen.getByText(CHECKOUT_PINCODE_NOT_SERVED)).toBeTruthy()
    expect(pincode.getAttribute('aria-invalid')).toBe('true')

    type(pincode, '600001')
    expect(screen.queryByText(CHECKOUT_PINCODE_NOT_SERVED)).toBeNull()
  })

  it('holds the note to the server’s limit', () => {
    const { container } = checkout()

    type(container.querySelector('#checkout-note') as HTMLElement, 'a'.repeat(1001))
    submit(container)

    expect(screen.getByText('Keep the note to 1000 characters or fewer.')).toBeTruthy()
    expect(pay).not.toHaveBeenCalled()
  })

  it('pays with the parsed delivery and the trimmed note', async () => {
    const { container } = checkout()

    type(container.querySelector('#checkout-note') as HTMLElement, '  ring twice ')
    submit(container)

    await waitFor(() => expect(pay).toHaveBeenCalled())
    expect(pay.mock.calls[0][0].data).toMatchObject({ foodPreference: 'none', pincode: '600001' })
    expect(pay.mock.calls[0][1]).toBe('ring twice')
  })
})

const cmsFields = [
  { blockType: 'email', label: 'Email', name: 'email', required: true },
  { blockType: 'checkbox', label: 'I agree', name: 'agree', required: true },
]

describe('the CMS Form block', () => {
  const block = () =>
    render(
      <FormBlock
        enableIntro={false}
        form={{ fields: cmsFields, id: 1, submitButtonLabel: 'Send' } as never}
      />,
    )

  it('speaks once a field is left, then follows what is typed', async () => {
    block()
    const email = screen.getByRole('textbox')

    type(email, 'a@b')
    expect(screen.queryByRole('alert')).toBeNull()

    fireEvent.focusOut(email)
    expect(await screen.findByText('Please enter a valid email address.')).toBeTruthy()
    expect(email.getAttribute('aria-describedby')).toBe('email-error')

    type(email, 'a@b.com')
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
  })

  it('names a required box left unticked, and clears when it is ticked', async () => {
    const { container } = block()

    fireEvent.submit(container.querySelector('form') as HTMLFormElement)
    expect(await screen.findByText('Tick “I agree” to continue.')).toBeTruthy()

    fireEvent.click(screen.getByRole('checkbox'))
    await waitFor(() => expect(screen.queryByText('Tick “I agree” to continue.')).toBeNull())
  })
})

describe('the server holds a CMS form submission to the same rules', () => {
  const run = (submissionData: { field: string; value: unknown }[]) =>
    guardFormSubmission({
      data: { form: 1, submissionData },
      operation: 'create',
      req: {
        headers: new Headers({ 'sec-fetch-site': 'same-origin' }),
        payload: {
          findByID: async () => ({ fields: cmsFields }),
          logger: { info: () => {}, warn: () => {} },
        },
      },
    } as never)

  it('accepts answers that meet them', async () => {
    await expect(
      run([
        { field: 'email', value: 'a@b.com' },
        { field: 'agree', value: true },
      ]),
    ).resolves.toBeTruthy()
  })

  it('refuses a bad address', async () => {
    await expect(run([{ field: 'email', value: 'nope' }])).rejects.toThrow(
      'Please enter a valid email address.',
    )
  })

  it('refuses a required answer that was never sent', async () => {
    await expect(run([{ field: 'email', value: 'a@b.com' }])).rejects.toThrow('I agree')
  })
})
