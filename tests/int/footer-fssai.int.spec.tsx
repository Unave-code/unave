// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'

import { FooterView } from '@/Footer/View'
import { Footer } from '@/Footer/config'
import type { Footer as FooterType } from '@/payload-types'

const footer = (fssaiNumber: string) => ({ id: 1, fssaiNumber }) as FooterType

describe('footer FSSAI licence', () => {
  afterEach(cleanup)

  it('shows the logo and the licence number', () => {
    render(<FooterView contact={null} data={footer('12345678901234')} />)

    expect(screen.getByAltText('FSSAI').getAttribute('src')).toBe('/brand/fssai.svg')
    expect(screen.getByText('Lic. No. 12345678901234')).toBeTruthy()
  })

  it('hides both when the number is empty', () => {
    render(<FooterView contact={null} data={footer('')} />)

    expect(screen.queryByAltText('FSSAI')).toBeNull()
    expect(screen.queryByText(/Lic\. No\./)).toBeNull()
  })

  it('accepts only 14 digits, or nothing', () => {
    const field = Footer.fields.find((item) => 'name' in item && item.name === 'fssaiNumber')
    const validate = (field as { validate: (value: string) => string | true }).validate

    expect(validate('12345678901234')).toBe(true)
    expect(validate('')).toBe(true)
    expect(validate('1234')).not.toBe(true)
    expect(validate('1234567890123A')).not.toBe(true)
  })
})
