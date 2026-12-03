// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ScrollToTop } from '@/components/ScrollToTop'

const scrollTo = (y: number) => {
  Object.defineProperty(window, 'scrollY', { configurable: true, value: y })
  act(() => {
    window.dispatchEvent(new Event('scroll'))
  })
}

describe('scroll to top button', () => {
  afterEach(() => {
    cleanup()
    scrollTo(0)
  })

  it('stays out of reach until the page is scrolled', () => {
    render(<ScrollToTop />)
    const button = screen.getByLabelText('Back to top')
    expect(button.getAttribute('tabindex')).toBe('-1')

    scrollTo(900)
    expect(button.getAttribute('tabindex')).toBe('0')
  })

  it('jumps without gliding when reduced motion is preferred', () => {
    window.matchMedia = vi.fn().mockReturnValue({ matches: true }) as unknown as typeof window.matchMedia
    const spy = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    render(<ScrollToTop />)
    scrollTo(900)

    fireEvent.click(screen.getByLabelText('Back to top'))
    expect(spy).toHaveBeenCalledWith({ top: 0, behavior: 'auto' })
  })
})
