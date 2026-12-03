// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'

import { FooterView } from '@/Footer/View'
import type { Footer as FooterType } from '@/payload-types'

const footer = { id: 1 } as FooterType

describe('footer social media icons', () => {
  afterEach(cleanup)

  it('links each filled-in profile in a new tab, named for screen readers', () => {
    render(
      <FooterView
        contact={null}
        data={footer}
        social={{ instagram: 'https://www.instagram.com/unave', x: 'https://x.com/unave' }}
      />,
    )

    const instagram = screen.getByRole('link', { name: 'UNAVE on Instagram' })
    expect(instagram.getAttribute('href')).toBe('https://www.instagram.com/unave')
    expect(instagram.getAttribute('target')).toBe('_blank')
    expect(screen.getByRole('link', { name: 'UNAVE on X' }).getAttribute('href')).toBe('https://x.com/unave')
    expect(screen.queryByRole('link', { name: 'UNAVE on Facebook' })).toBeNull()
  })

  it('shows no icon list when no profile is set', () => {
    render(<FooterView contact={null} data={footer} social={{ instagram: '' }} />)

    expect(screen.queryByRole('list', { name: 'UNAVE on social media' })).toBeNull()
  })
})
