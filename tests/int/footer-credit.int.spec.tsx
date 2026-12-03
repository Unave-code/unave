// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'

import { FooterView } from '@/Footer/View'
import type { Footer as FooterType } from '@/payload-types'

const footer = (data: Partial<FooterType>) => ({ id: 1, ...data }) as FooterType

describe('footer credit line', () => {
  afterEach(cleanup)

  it('shows the credit as text without a link', () => {
    render(<FooterView contact={null} data={footer({ credit: 'Powered by AYN Tech Media' })} />)

    expect(screen.getByText('Powered by AYN Tech Media').tagName).toBe('P')
  })

  it('links the credit when a link is set', () => {
    render(
      <FooterView
        contact={null}
        data={footer({ credit: 'Powered by AYN Tech Media', creditUrl: 'https://example.com' })}
      />,
    )

    const link = screen.getByRole('link', { name: 'Powered by AYN Tech Media' })
    expect(link.getAttribute('href')).toBe('https://example.com')
    expect(link.getAttribute('target')).toBe('_blank')
  })

  it('hides it when empty', () => {
    render(<FooterView contact={null} data={footer({ credit: '' })} />)

    expect(screen.queryByText(/Powered by/)).toBeNull()
  })
})
