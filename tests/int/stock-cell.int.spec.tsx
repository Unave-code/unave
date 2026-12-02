import { cleanup, render, screen } from '@testing-library/react'
import React from 'react'
import { afterEach, describe, expect, it } from 'vitest'

import { StockCell } from '@/components/Admin/StockCell'

afterEach(cleanup)

const show = (rowData: Record<string, unknown>) =>
  render(<StockCell {...(({ cellData: rowData.stock, rowData }) as never as React.ComponentProps<typeof StockCell>)} />)

describe('StockCell', () => {
  it('shows a dash when stock is not tracked', () => {
    const { container } = show({ stock: 4, trackStock: false, type: 'one-time' })
    expect(container.textContent).toBe('—')
  })

  it('shows the count with no badge when plenty is left', () => {
    const { container } = show({ stock: 12, trackStock: true, type: 'one-time' })
    expect(container.textContent).toBe('12')
  })

  it('shows a Low badge when running short', () => {
    show({ stock: 3, trackStock: true, type: 'one-time' })
    expect(screen.getByText('3')).toBeTruthy()
    expect(screen.getByText('Low')).toBeTruthy()
  })

  it('shows Out of stock at 0', () => {
    show({ stock: 0, trackStock: true, type: 'one-time' })
    expect(screen.getByText('Out of stock')).toBeTruthy()
  })

  it('totals sizes and flags Low when any size is low', () => {
    show({ sizes: [{ label: 'S', stock: 2 }, { label: 'L', stock: 20 }], trackStock: true, type: 'one-time' })
    expect(screen.getByText('22')).toBeTruthy()
    expect(screen.getByText('Low')).toBeTruthy()
  })

  it('shows Out of stock when every size is at 0', () => {
    show({ sizes: [{ label: 'S', stock: 0 }, { label: 'L', stock: 0 }], trackStock: true, type: 'one-time' })
    expect(screen.getByText('Out of stock')).toBeTruthy()
  })
})
