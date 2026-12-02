'use client'

import React from 'react'
import type { DefaultCellComponentProps } from 'payload'

import { DEFAULT_LOW_STOCK_AT, isLowStock } from '@/utilities/stock'

import './StockCell.scss'

type Row = {
  sizes?: null | { label?: null | string; stock?: null | number }[]
  stock?: null | number
  trackStock?: boolean | null
  type?: null | string
}

const whole = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0

/**
 * The Stock column of the Products list: how many are left, with a Low badge
 * when it is running short and an Out of stock badge at 0. A sized product
 * shows the total of its sizes, Low when any size is low and Out of stock when
 * every size is at 0. A product that does not count stock shows a dash.
 */
export const StockCell: React.FC<DefaultCellComponentProps> = ({ cellData, rowData }) => {
  const row = (rowData ?? {}) as Row

  if (row.trackStock !== true || (row.type && row.type !== 'one-time')) {
    return <span>—</span>
  }

  const sizes = (row.sizes ?? []).filter((size) => String(size?.label ?? '').trim() !== '')
  const counts = sizes.length > 0 ? sizes.map((size) => whole(size.stock)) : [whole(row.stock ?? cellData)]
  const total = counts.reduce((sum, count) => sum + count, 0)

  if (counts.every((count) => count === 0)) {
    return (
      <span className="stock-cell">
        <span>0</span>
        <span className="stock-cell__badge stock-cell__badge--out">Out of stock</span>
      </span>
    )
  }

  const low = counts.some((count) => isLowStock(count, DEFAULT_LOW_STOCK_AT))

  return (
    <span className="stock-cell">
      <span>{total}</span>
      {low ? <span className="stock-cell__badge stock-cell__badge--low">Low</span> : null}
    </span>
  )
}
