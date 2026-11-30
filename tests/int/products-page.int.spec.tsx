// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/utilities/audiences', () => ({ fetchAudiences: async () => [] }))
vi.mock('@/utilities/getGlobals', () => ({ getCachedGlobal: () => async () => null }))
vi.mock('@/utilities/productShelf', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/utilities/productShelf')>()),
  fetchProductShelf: async () => ({ docs: [], page: 1, totalDocs: 0, totalPages: 1 }),
}))
vi.mock('@/components/Store/ProductShelfControls', () => ({
  ProductShelfControls: () => <div data-testid="shelf-controls" />,
}))

import ProductsPage, { metadata } from '@/app/(frontend)/(site)/products/page'

const open = async (searchParams: Record<string, string> = {}) =>
  render(await ProductsPage({ searchParams: Promise.resolve(searchParams) }))

describe('the products page', () => {
  afterEach(cleanup)

  it('stays out of search results while its links are followed', () => {
    expect(metadata.robots).toEqual({ follow: true, index: false })
    expect(metadata.alternates).toBeUndefined()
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
})
