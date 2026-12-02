import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import React, { useRef } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const push = vi.fn()

vi.mock('next/navigation', () => ({
  usePathname: () => '/',
  useRouter: () => ({ push, refresh: vi.fn() }),
}))
vi.mock('next/image', () => ({
  // eslint-disable-next-line @next/next/no-img-element -- a stand-in for next/image in jsdom
  default: ({ alt, src }: { alt: string; src: string }) => <img alt={alt} src={src} />,
}))

import { SearchSuggest } from '@/Header/SearchSuggest'

/**
 * The live suggestions under the header search box.
 *
 * These run the real component in jsdom with `fetch` replaced, so each test
 * decides when, and in what order, the answers arrive. Fake timers stand in
 * for the 150 ms typing pause. What is easy to get wrong here is the combobox
 * grammar (which keys do what, where focus stays) and a slow answer for an
 * older query overwriting a newer one.
 */

const hit = (title: string, url: string, priceLead: null | string = null) => ({
  id: `product:${title}`,
  image: null,
  kind: 'product' as const,
  priceLead,
  title,
  url,
})

const answer = (q: string, products: ReturnType<typeof hit>[]) => ({
  groups: { articles: [], mealPlans: [], products },
  q,
  total: products.length,
})

const PODI = answer('podi', [
  hit('Idli Podi', '/products/idli-podi', '₹249'),
  hit('Gunpowder Podi', '/products/gunpowder-podi', '₹199'),
])

type Pending = { q: string; resolve: (body: unknown) => void }
let pending: Pending[] = []

const fetchMock = vi.fn((input: string) => {
  const q = new URL(input, 'http://localhost').searchParams.get('q') ?? ''

  return new Promise((resolve) => {
    pending.push({
      q,
      resolve: (body) => resolve({ json: async () => body, ok: true, status: 200 }),
    })
  })
})

/** Answers the latest request for `q` and lets React apply the result. */
const respond = async (q: string, body: unknown) => {
  const request = [...pending].reverse().find((entry) => entry.q === q)
  if (!request) throw new Error(`no request for ${q}`)
  await act(async () => {
    request.resolve(body)
  })
}

const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault())

const Harness = () => {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div>
      <form action="/products" method="get" onSubmit={onSubmit} role="search">
        <SearchSuggest inputRef={inputRef} label="Search products" />
      </form>
      <button type="button">Elsewhere</button>
    </div>
  )
}

const input = () => screen.getByRole('combobox', { name: 'Search products' }) as HTMLInputElement

const type = async (value: string) => {
  fireEvent.change(input(), { target: { value } })
  await act(async () => {
    vi.advanceTimersByTime(150)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.stubGlobal('fetch', fetchMock)
  pending = []
  fetchMock.mockClear()
  push.mockClear()
  onSubmit.mockClear()
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('the header search suggestions', () => {
  it('input keeps name="q"', () => {
    render(<Harness />)

    expect(input().getAttribute('name')).toBe('q')
    expect(input().closest('form')?.getAttribute('action')).toBe('/products')
    expect(input().getAttribute('aria-autocomplete')).toBe('list')
    expect(input().getAttribute('aria-expanded')).toBe('false')
  })

  it('stays closed under two characters', async () => {
    render(<Harness />)

    await type('p')

    expect(fetchMock).not.toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('asks for at most 80 characters of a long box', async () => {
    render(<Harness />)

    await type('a'.repeat(100))

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const q = new URL(fetchMock.mock.calls[0][0], 'http://localhost').searchParams.get('q')
    expect(q).toBe('a'.repeat(80))
  })

  it('shows grouped suggestions after typing', async () => {
    render(<Harness />)

    await type('podi')
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(fetchMock.mock.calls[0][0]).toBe('/api/site-search?q=podi&limit=6')
    await respond('podi', PODI)

    const listbox = screen.getByRole('listbox')
    expect(input().getAttribute('aria-expanded')).toBe('true')
    expect(input().getAttribute('aria-controls')).toBe(listbox.id)
    expect(screen.getByRole('group', { name: 'Products' })).toBeTruthy()
    expect(screen.getByRole('option', { name: /Idli Podi/ })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'See all results for “podi”' })).toBeTruthy()
    expect(screen.getByRole('status').textContent).toBe('2 suggestions')
  })

  it('offers only "See all results" when nothing matches', async () => {
    render(<Harness />)

    await type('zzzz')
    await respond('zzzz', answer('zzzz', []))

    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'See all results for “zzzz”',
    ])
    expect(screen.getByRole('status').textContent).toBe('No matches')
  })

  it('ignores a stale response', async () => {
    render(<Harness />)

    await type('po')
    await type('podi')
    await respond('podi', PODI)
    await respond('po', answer('po', [hit('Potato Fry', '/products/potato-fry')]))

    expect(screen.queryByRole('option', { name: /Potato Fry/ })).toBeNull()
    expect(screen.getByRole('option', { name: /Idli Podi/ })).toBeTruthy()
  })

  it('arrow keys move the active option and Enter opens it', async () => {
    render(<Harness />)

    await type('podi')
    await respond('podi', PODI)

    fireEvent.keyDown(input(), { key: 'ArrowDown' })
    const first = screen.getByRole('option', { name: /Idli Podi/ })
    expect(input().getAttribute('aria-activedescendant')).toBe(first.id)
    expect(first.getAttribute('aria-selected')).toBe('true')

    /* Up from the first wraps round to "See all results", and down wraps back. */
    fireEvent.keyDown(input(), { key: 'ArrowUp' })
    expect(input().getAttribute('aria-activedescendant')).toBe(
      screen.getByRole('option', { name: /See all results/ }).id,
    )
    fireEvent.keyDown(input(), { key: 'ArrowDown' })
    expect(input().getAttribute('aria-activedescendant')).toBe(first.id)

    fireEvent.keyDown(input(), { key: 'Enter' })

    expect(push).toHaveBeenCalledWith('/products/idli-podi')
    expect(onSubmit).not.toHaveBeenCalled()
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('Enter with no active option submits the form', async () => {
    render(<Harness />)

    await type('podi')
    await respond('podi', PODI)
    fireEvent.keyDown(input(), { key: 'Enter' })

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(push).not.toHaveBeenCalled()
  })

  it('Escape and outside click close it', async () => {
    render(<Harness />)

    await type('podi')
    await respond('podi', PODI)
    input().focus()

    fireEvent.keyDown(input(), { key: 'Escape' })
    expect(screen.queryByRole('listbox')).toBeNull()
    expect(input().value).toBe('podi')
    expect(document.activeElement).toBe(input())

    /* A second Escape clears the box. */
    fireEvent.keyDown(input(), { key: 'Escape' })
    expect(input().value).toBe('')
    expect(document.activeElement).toBe(input())

    await type('podi')
    await respond('podi', PODI)
    expect(screen.getByRole('listbox')).toBeTruthy()

    /* Pressing on an option keeps the list open and cancels the mousedown, which
       is what stops the browser moving focus out of the input. */
    const option = screen.getByRole('option', { name: /Idli Podi/ })
    fireEvent.pointerDown(option)
    expect(fireEvent.mouseDown(option)).toBe(false)
    expect(screen.getByRole('listbox')).toBeTruthy()

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Elsewhere' }))
    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('typing again drops the highlight, so Enter searches the new words', async () => {
    render(<Harness />)

    await type('podi')
    await respond('podi', PODI)
    fireEvent.keyDown(input(), { key: 'ArrowDown' })
    expect(input().getAttribute('aria-activedescendant')).toBeTruthy()

    fireEvent.change(input(), { target: { value: 'podi masala' } })
    expect(input().getAttribute('aria-activedescendant')).toBeNull()
    fireEvent.keyDown(input(), { key: 'Enter' })

    expect(onSubmit).toHaveBeenCalledTimes(1)
    expect(push).not.toHaveBeenCalled()
  })

  it('"See all results" follows the box, not the last answer', async () => {
    render(<Harness />)

    await type('podi')
    await respond('podi', PODI)
    fireEvent.change(input(), { target: { value: 'podi m ' } })

    expect(screen.getByRole('option', { name: 'See all results for “podi m”' })).toBeTruthy()
    fireEvent.click(screen.getByRole('option', { name: /See all results/ }))
    expect(push).toHaveBeenCalledWith('/products?q=podi%20m')
  })

  it('Enter while an input method is composing does nothing', async () => {
    render(<Harness />)

    await type('podi')
    await respond('podi', PODI)
    fireEvent.keyDown(input(), { isComposing: true, key: 'Enter' })

    expect(onSubmit).not.toHaveBeenCalled()
    expect(push).not.toHaveBeenCalled()
    expect(screen.getByRole('listbox')).toBeTruthy()
  })

  it('Tab closes it', async () => {
    render(<Harness />)

    await type('podi')
    await respond('podi', PODI)
    fireEvent.keyDown(input(), { key: 'Tab' })

    expect(screen.queryByRole('listbox')).toBeNull()
  })

  it('a click on an option opens it', async () => {
    render(<Harness />)

    await type('podi')
    await respond('podi', PODI)
    fireEvent.click(screen.getByRole('option', { name: /See all results/ }))

    expect(push).toHaveBeenCalledWith('/products?q=podi')
  })
})
