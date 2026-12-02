import { describe, expect, it } from 'vitest'

import {
  validateComboSize,
  validateTrackedStock,
} from '@/collections/Products/fields/stockValidation'

const tracked = { data: { trackStock: true, type: 'one-time' } }

describe('validateTrackedStock', () => {
  it('asks for a number when stock is tracked', () => {
    expect(validateTrackedStock(undefined, tracked)).toBe('Enter how many are in stock (0 or more).')
    expect(validateTrackedStock(null, tracked)).toBe('Enter how many are in stock (0 or more).')
  })

  it('wants a whole number, not below zero', () => {
    expect(validateTrackedStock(3.5, tracked)).toBe('Enter a whole number.')
    expect(validateTrackedStock(-1, tracked)).toBe('Stock cannot be below 0.')
    expect(validateTrackedStock(0, tracked)).toBe(true)
    expect(validateTrackedStock(12, tracked)).toBe(true)
  })

  it('lets an untracked product leave it empty', () => {
    expect(validateTrackedStock(undefined, { data: { trackStock: false } })).toBe(true)
    expect(validateTrackedStock(undefined, { data: {} })).toBe(true)
  })
})

const reqWith = (sizes: { label: string }[] | undefined) =>
  ({
    payload: { findByID: async () => ({ id: 7, sizes }) },
  }) as never

describe('validateComboSize', () => {
  it('asks for a size when the chosen product has sizes', async () => {
    const req = reqWith([{ label: '250 g' }, { label: '500 g' }])
    expect(await validateComboSize(undefined, { req, siblingData: { product: 7 } })).toBe(
      'Choose which size this combo uses.',
    )
  })

  it('rejects a label the product does not have, ignoring case', async () => {
    const req = reqWith([{ label: '250 g' }, { label: '500 g' }])
    expect(await validateComboSize('1 kg', { req, siblingData: { product: 7 } })).toBe(
      'Choose one of this product’s sizes.',
    )
    expect(await validateComboSize('250 G', { req, siblingData: { product: 7 } })).toBe(true)
  })

  it('accepts an empty size for a product without sizes', async () => {
    expect(await validateComboSize(undefined, { req: reqWith([]), siblingData: { product: 7 } })).toBe(true)
    expect(await validateComboSize('', { req: reqWith(undefined), siblingData: { product: 7 } })).toBe(true)
  })

  it('accepts anything when no product is chosen yet', async () => {
    expect(await validateComboSize(undefined, { req: reqWith([]), siblingData: {} })).toBe(true)
  })
})
