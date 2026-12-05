import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, describe, expect, it } from 'vitest'

import { ContactForm } from '@/app/(frontend)/(site)/contact/ContactForm'
import { PincodeCheckForm } from '@/app/(frontend)/(site)/delivery-areas/PincodeCheckForm'
import { formFieldError, FORM_VALUE_MAX_LENGTH } from '@/blocks/Form/rules'
import { PasswordForm } from '@/components/CustomerAuth/PasswordForm'
import { useLiveValidation } from '@/utilities/useLiveValidation'

afterEach(cleanup)

const type = (field: HTMLElement, value: string) => fireEvent.input(field, { target: { value } })

describe('a field is live only once it has been touched', () => {
  const name = () => screen.getByLabelText('Your name')
  const tooShort = 'Please tell us your name, at least 2 characters.'

  it('says nothing while a field is first being typed in', () => {
    render(<ContactForm />)

    type(name(), 'R')

    expect(screen.queryByRole('alert')).toBeNull()
    expect(name().getAttribute('aria-invalid')).toBeNull()
  })

  it('then follows every keystroke, and comes back if the value goes bad again', () => {
    render(<ContactForm />)

    type(name(), 'R')
    fireEvent.focusOut(name())
    expect(screen.getByText(tooShort)).toBeTruthy()

    type(name(), 'Ra')
    expect(screen.queryByText(tooShort)).toBeNull()

    type(name(), 'R')
    expect(screen.getByText(tooShort)).toBeTruthy()
  })

  it('ties the message to its input', () => {
    render(<ContactForm />)

    fireEvent.focusOut(name())

    expect(name().getAttribute('aria-invalid')).toBe('true')
    const id = name().getAttribute('aria-describedby') as string
    expect(document.getElementById(id)?.getAttribute('role')).toBe('alert')
  })

  it('leaves other fields alone', () => {
    render(<ContactForm />)

    fireEvent.focusOut(name())

    expect(screen.getAllByRole('alert')).toHaveLength(1)
  })

  it('on submit shows every problem and moves to the first', () => {
    const { container } = render(<ContactForm />)

    const sent = fireEvent.submit(container.querySelector('form') as HTMLFormElement)

    expect(sent).toBe(false)
    expect(screen.getAllByRole('alert')).toHaveLength(4)
    expect(document.activeElement).toBe(name())
  })

  it('lets a good enquiry post natively', () => {
    const { container } = render(<ContactForm />)

    type(name(), 'Ravi')
    type(screen.getByLabelText('Phone'), '9876543210')
    type(screen.getByLabelText('Email'), 'ravi@example.com')
    type(screen.getByLabelText('Your message'), 'Do you deliver to Adyar?')

    expect(fireEvent.submit(container.querySelector('form') as HTMLFormElement)).toBe(true)
  })

  it('does not count a move to the show password button as leaving the field', () => {
    render(<PasswordForm action="/x" idPrefix="reset" intent="reset" submit="Save" />)

    const password = screen.getByLabelText('Password', { selector: 'input' })
    type(password, 'abc')
    fireEvent.focusOut(password, {
      relatedTarget: screen.getByRole('button', { name: 'Show password' }),
    })

    expect(screen.queryByRole('alert')).toBeNull()
  })

  it('says why a reset without a usable token will not post', () => {
    const { container } = render(
      <PasswordForm action="/x" idPrefix="reset" intent="reset" submit="Save">
        <input name="token" type="hidden" value="not a token!" />
      </PasswordForm>,
    )

    fireEvent.submit(container.querySelector('form') as HTMLFormElement)

    expect(screen.getByText('Ask for a new link.')).toBeTruthy()
  })
})

describe('without JavaScript the native checks still apply', () => {
  it('serves the contact form without noValidate, and adds it once hydrated', () => {
    expect(renderToString(<ContactForm />)).not.toMatch(/novalidate/i)

    const { container } = render(<ContactForm />)
    expect(container.querySelector('form')?.noValidate).toBe(true)
  })

  it('shows the pincode check message only after the field is left', () => {
    render(<PincodeCheckForm action="/delivery-areas" answerInvalid={false} defaultValue="" />)
    const field = screen.getByLabelText(/pincode/i)

    type(field, '600')
    expect(screen.queryByRole('alert')).toBeNull()

    fireEvent.focusOut(field)
    expect(screen.getByText('Enter a 6 digit pincode.')).toBeTruthy()

    type(field, '600001')
    expect(screen.queryByRole('alert')).toBeNull()
  })
})

describe('the pincode check after the server refused a value', () => {
  const answer = <p id="answer">Enter a 6 digit pincode.</p>

  it('shows the message once, and swaps to the live one when the field is edited', () => {
    render(
      <PincodeCheckForm action="/x" answerId="answer" answerInvalid defaultValue="12">
        {answer}
      </PincodeCheckForm>,
    )
    const field = screen.getByLabelText(/pincode/i)

    fireEvent.focusOut(field)
    expect(screen.getAllByText('Enter a 6 digit pincode.')).toHaveLength(1)

    type(field, '600')
    expect(screen.getAllByText('Enter a 6 digit pincode.')).toHaveLength(1)
    expect(field.getAttribute('aria-describedby')).toBe('delivery-pincode-error')

    type(field, '600001')
    expect(screen.queryByText('Enter a 6 digit pincode.')).toBeNull()
    expect(field.getAttribute('aria-invalid')).toBeNull()
  })
})

describe('errors the server sends back', () => {
  const Harness: React.FC<{ serverErrors?: Record<string, string> }> = ({ serverErrors }) => {
    const { errors, formProps } = useLiveValidation(
      (values): Record<string, string> => (values.city ? {} : { city: 'Enter your city.' }),
      { serverErrors },
    )
    return (
      <form {...formProps}>
        <input aria-label="City" name="city" />
        <p>{errors.city}</p>
      </form>
    )
  }

  it('are there in the server render, and clear once the field is fixed', () => {
    const fromServer = { city: 'Server says no.' }
    expect(renderToString(<Harness serverErrors={fromServer} />)).toContain('Server says no.')

    const { rerender } = render(<Harness />)
    rerender(<Harness serverErrors={fromServer} />)
    expect(screen.getByText('Server says no.')).toBeTruthy()

    type(screen.getByLabelText('City'), 'Chennai')
    expect(screen.queryByText('Server says no.')).toBeNull()
  })
})

describe('the CMS form rules, shared with the server', () => {
  const field = (blockType: string, required = true) => ({
    blockType,
    label: 'Topic',
    name: 'topic',
    required,
  })

  it('names what is missing', () => {
    expect(formFieldError(field('text'), '  ')).toBe('Fill in “Topic”.')
    expect(formFieldError(field('select'), undefined)).toBe('Choose an option for “Topic”.')
    expect(formFieldError(field('checkbox'), false)).toBe('Tick “Topic” to continue.')
  })

  it('accepts a ticked box as a boolean or as stored text', () => {
    expect(formFieldError(field('checkbox'), true)).toBeUndefined()
    expect(formFieldError(field('checkbox'), 'true')).toBeUndefined()
  })

  it('checks the shape of what was typed, required or not', () => {
    expect(formFieldError(field('email', false), 'a@b')).toBe('Please enter a valid email address.')
    expect(formFieldError(field('number', false), 'ten')).toBe('Enter a number for “Topic”.')
    expect(formFieldError(field('text', false), '')).toBeUndefined()
    expect(formFieldError(field('textarea'), 'a'.repeat(FORM_VALUE_MAX_LENGTH + 1))).toContain(
      'characters or fewer',
    )
  })
})
