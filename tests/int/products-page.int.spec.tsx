// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/utilities/audiences', () => ({ fetchAudiences: async () => [] }))
vi.mock('@/utilities/getGlobals', () => ({ getCachedGlobal: () => async () => null }))
let mockTotal = 0
vi.mock('@/utilities/productShelf', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utilities/productShelf')>()),
  fetchProductShelf: async () => ({ docs: [], page: 1, totalDocs: mockTotal, totalPages: 1 }),
}))
vi.mock('@/components/Store/ProductShelfControls', () => ({
  ProductShelfControls: () => <div data-testid="shelf-controls" />,
}))

import ProductsPage, { generateMetadata } from '@/app/(frontend)/(site)/products/page'

const metadataFor = (searchParams: Record<string, string> = {}) =>
  generateMetadata({ searchParams: Promise.resolve(searchParams) })

const open = async (searchParams: Record<string, string> = {}) =>
  render(await ProductsPage({ searchParams: Promise.resolve(searchParams) }))

describe('the products page', () => {
  afterEach(() => {
    cleanup()
    mockTotal = 0
  })

  it('stays out of search results while its links are followed', async () => {
    const metadata = await metadataFor()
    expect(metadata.robots).toEqual({ follow: true, index: false })
    expect(metadata.alternates).toBeUndefined()
    expect(metadata.title).toBe('Buy Food Products Online in Chennai')
  })

  it('names the search in the title, still out of the index', async () => {
    const metadata = await metadataFor({ q: 'podi' })
    expect(metadata.title).toBe('Search results for “podi”')
    expect(metadata.robots).toEqual({ follow: true, index: false })
  })

  it('offers the range tiles and the questions, with no filter bar', async () => {
    await open()

    expect(screen.getByRole('link', { name: 'Browse all products' }).getAttribute('href')).toBe(
      '/products',
    )
    expect(screen.getByRole('link', { name: 'Browse Ready to cook products' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: 'Questions about ordering' })).toBeTruthy()
    expect(screen.queryByTestId('shelf-controls')).toBeNull()
  })

  it('brings the filter bar back for a search from the header', async () => {
    await open({ q: 'dal' })

    expect(screen.getByTestId('shelf-controls')).toBeTruthy()
    expect(
      screen.getByRole('link', { name: 'Browse all products' }).getAttribute('aria-current'),
    ).toBeNull()
  })

  it('opens a search like a category page, with the query as the headline', async () => {
    mockTotal = 3
    await open({ q: 'podi' })

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Search resultsResults for “podi”')
    expect(screen.getByText(/3 products match “podi”/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Browse the results' }).getAttribute('href')).toBe('#products')
    expect(screen.getByText('Search', { selector: '[aria-current="page"]' })).toBeTruthy()
    expect(screen.getByText(/Browse a whole shelf/)).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Fresh from produce' }).getAttribute('href')).toBe(
      '/products/fresh-from-produce',
    )
  })

  it('says plainly when a search finds nothing, with no button to an empty grid', async () => {
    await open({ q: 'pizza' })

    expect(screen.getByText(/Nothing on the shelves matches “pizza” yet/)).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Browse the results' })).toBeNull()
  })
})
