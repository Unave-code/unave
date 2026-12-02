import { cleanup, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { ProductCard } from '@/components/Store/ProductCard'
import type { Product } from '@/payload-types'

// Next's image optimizer needs the Next runtime; the card only cares that it
// renders an image element with the right source, so it is a plain img here.
vi.mock('next/image', () => ({
  default: ({
    fill,
    priority,
    ...rest
  }: React.ComponentProps<'img'> & { fill?: boolean; priority?: boolean }) =>
    React.createElement('img', rest),
}))

/**
 * The product card (design.md §6.15) — photo-first and almost chromeless.
 *
 * The photo fills the card and carries the audience and pause pills; the name
 * and the cheapest per-day rate sit on a gradient band along its bottom edge.
 * The whole card is one stretched link to the product's own page, where the
 * durations and totals live, and one hover-revealed gold pill adds the kitchen's
 * default duration. A paused product renders with no control and its lead price
 * readable, and a record without a photo still renders a complete card on the
 * branded placeholder.
 */

afterEach(cleanup)

const product = {
  available: true,
  audience: 'kids',
  category: 'ready-to-cook',
  durations: [
    { days: 7, id: 'd1', label: 'One week', price: 49900 },
    { days: 30, id: 'd2', label: 'One month', price: 179900 },
  ],
  id: 1,
  slug: 'lunch-plan',
  subcategory: { id: 5, title: 'Weekly plans', category: 'ready-to-cook' },
  title: 'Lunch plan',
} as unknown as Product

describe('the product card', () => {
  it('links the name to the product page and shows its lead price, with no audience badge', () => {
    render(<ProductCard product={product} />)

    const link = screen.getByRole('link', { name: 'Lunch plan' })
    expect(link.getAttribute('href')).toBe('/products/lunch-plan')
    expect(screen.getByRole('heading', { name: 'Lunch plan' })).toBeTruthy()
    expect(screen.queryByText('Kids')).toBeNull()

    // A plan leads with its cheapest duration's price: ₹499 beats ₹1,799.
    expect(screen.getByText('From ₹499')).toBeTruthy()

    // No rate a day, and the other durations live on the product page.
    expect(screen.queryByText(/a day/)).toBeNull()
    expect(screen.queryByText('₹1,799')).toBeNull()
    expect(screen.queryByText('Weekly plans')).toBeNull()
    expect(screen.queryByText('One week')).toBeNull()
  })

  it('layers the second photo over the first, hidden until the card is pointed at', () => {
    const photo = (id: number) => ({
      alt: `Photo ${id}`,
      filename: `p${id}.jpg`,
      height: 800,
      id,
      mimeType: 'image/jpeg',
      updatedAt: '2026-11-16T00:00:00.000Z',
      url: `/media/p${id}.jpg`,
      width: 800,
    })
    const withPhotos = {
      ...product,
      gallery: [{ id: 'g1', image: photo(2) }],
      image: photo(1),
    } as unknown as Product

    const { container } = render(<ProductCard product={withPhotos} />)
    const sources = [...container.querySelectorAll('img')].map((img) => img.getAttribute('src'))

    expect(sources.some((src) => src?.includes('p1.jpg'))).toBe(true)
    expect(sources.some((src) => src?.includes('p2.jpg'))).toBe(true)
    expect(container.querySelector('.group-hover\\:opacity-100')).toBeTruthy()
  })

  it('renders the placeholder image when the record has no photo', () => {
    const { container } = render(<ProductCard product={product} />)

    const image = container.querySelector('img')

    expect(image).toBeTruthy()
    expect(image?.getAttribute('src')).toContain('product-placeholder.jpg')
  })

  it('sends a meal plan to its page to choose a duration, adding nothing itself', () => {
    render(<ProductCard product={product} returnPath="/" />)

    const choose = screen.getByRole('link', { name: 'Choose plan for Lunch plan' })
    expect(choose.getAttribute('href')).toBe('/products/lunch-plan')
    expect(screen.queryByRole('button', { name: /to cart/ })).toBeNull()
    expect(screen.getByText('Meal plan')).toBeTruthy()
  })

  it('adds a one-time product straight from the card', () => {
    const oneTime = {
      ...product,
      durations: [],
      price: 4900,
      slug: 'phulka-box',
      title: 'Phulka box',
      type: 'one-time',
    } as unknown as Product
    render(<ProductCard product={oneTime} returnPath="/" />)

    const form = screen.getByRole('button', { name: 'Add Phulka box to cart' }).closest('form')
    expect(form?.querySelector('input[name="duration"]')?.getAttribute('value')).toBe('one-time')
    expect(screen.getByRole('button', { name: 'Buy Phulka box now' })).toBeTruthy()
    expect(screen.getByText('One-time purchase')).toBeTruthy()
  })

  it('leads a sized product with its cheapest size and sends it to choose one', () => {
    const sized = {
      ...product,
      durations: [],
      price: 9900,
      sizes: [
        { id: 's1', label: '250 g', price: 9900 },
        { id: 's2', label: '500 g', price: 18000 },
      ],
      slug: 'sambar-podi',
      title: 'Sambar podi',
      type: 'one-time',
    } as unknown as Product
    render(<ProductCard product={sized} />)

    expect(screen.getByText('From ₹99')).toBeTruthy()
    expect(screen.getByText('250 g · 500 g')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Choose size for Sambar podi' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /to cart/ })).toBeNull()
  })

  it('shows a combo’s items, its separate price struck through and the saving', () => {
    const dal = {
      ...product,
      durations: [],
      id: 11,
      price: 50000,
      title: 'Dal tin',
      type: 'one-time',
    }
    const box = { ...product, durations: [], id: 12, price: 10000, title: 'Phulka box', type: 'one-time' }
    const combo = {
      ...product,
      components: [
        { id: 'c1', product: dal },
        { id: 'c2', product: box },
      ],
      durations: [],
      price: 52000,
      slug: 'family-combo',
      title: 'Family combo',
      type: 'combo',
    } as unknown as Product
    render(<ProductCard product={combo} />)

    expect(screen.getByText('Dal tin + Phulka box')).toBeTruthy()
    expect(screen.getByText('₹600')).toBeTruthy()
    expect(screen.getByText('Save ₹80')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Add Family combo to cart' })).toBeTruthy()
  })

  it('offers no Add to cart control on a paused product, but keeps its lead price', () => {
    render(<ProductCard product={{ ...product, available: false } as unknown as Product} />)

    expect(screen.queryByRole('link', { name: /Choose plan/ })).toBeNull()
    expect(screen.getByText('Paused')).toBeTruthy()
    expect(screen.getByText('From ₹499')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Lunch plan' })).toBeTruthy()
  })

  it('shows no price and no buy control when the product has no durations', () => {
    render(<ProductCard product={{ ...product, durations: [] } as unknown as Product} />)

    expect(screen.queryByText(/From ₹/)).toBeNull()
    expect(screen.queryByRole('button', { name: /to cart/ })).toBeNull()
    expect(screen.getByRole('heading', { name: 'Lunch plan' })).toBeTruthy()
  })
})


describe('the product card stock line', () => {
  const tracked = {
    available: true,
    category: 'ready-to-cook',
    id: 20,
    price: 12000,
    slug: 'khichdi',
    title: 'Khichdi',
    trackStock: true,
    type: 'one-time',
  }
  const sized = (a: number, b: number) =>
    ({
      ...tracked,
      sizes: [
        { id: 's1', label: 'Small', price: 10000, stock: a },
        { id: 's2', label: 'Large', price: 15000, stock: b },
      ],
    }) as unknown as Product

  it('says Only 3 left for a tracked item with 3 in stock', () => {
    render(<ProductCard product={{ ...tracked, stock: 3 } as unknown as Product} />)
    expect(screen.getByText('Only 3 left')).toBeTruthy()
  })

  it('uses the shop low stock level', () => {
    render(<ProductCard lowStockAt={10} product={{ ...tracked, stock: 8 } as unknown as Product} />)
    expect(screen.getByText('Only 8 left')).toBeTruthy()
  })

  it('says N in stock above the level', () => {
    render(<ProductCard product={{ ...tracked, stock: 40 } as unknown as Product} />)
    expect(screen.getByText('40 in stock')).toBeTruthy()
  })

  it('calls a combo with an item at 0 out of stock, with no add button', () => {
    const combo = {
      available: true,
      components: [{ id: 'c1', product: { ...tracked, stock: 0 }, quantity: 1 }],
      id: 21,
      price: 20000,
      slug: 'combo',
      title: 'Combo',
      type: 'combo',
    } as unknown as Product
    render(<ProductCard product={combo} />)
    // Once, on the photo pill: the note under the price does not repeat it.
    expect(screen.getAllByText('Out of stock')).toHaveLength(1)
    expect(screen.queryByRole('button', { name: /add to cart/i })).toBeNull()
  })

  it('says Out of stock on a sized card only when every size is 0', () => {
    const { unmount } = render(<ProductCard product={sized(0, 0)} />)
    expect(screen.getAllByText('Out of stock')).toHaveLength(1)
    unmount()
    render(<ProductCard product={sized(0, 4)} />)
    expect(screen.queryByText('Out of stock')).toBeNull()
    expect(screen.queryByText(/left|in stock/)).toBeNull()
  })

  it('says Out of stock once on a sold-out single item, on the photo pill', () => {
    render(<ProductCard product={{ ...tracked, stock: 0 } as unknown as Product} />)
    expect(screen.getAllByText('Out of stock')).toHaveLength(1)
    expect(screen.queryByText(/left|in stock/)).toBeNull()
  })
})
