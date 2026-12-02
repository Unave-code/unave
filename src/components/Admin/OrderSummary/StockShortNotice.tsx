'use client'

import { useFormFields } from '@payloadcms/ui'
import React from 'react'

import './StockShortNotice.scss'

/**
 * A warning in the order's sidebar while Needs attention is ticked: an item ran
 * out after the customer paid, so staff refund or substitute, then untick it.
 */
export const StockShortNotice: React.FC = () => {
  const short = useFormFields(([fields]) => fields.stockShort?.value)
  const note = useFormFields(([fields]) => fields.stockShortNote?.value)

  if (short !== true) return null

  return (
    <div className="stock-short-notice" role="status">
      <p className="stock-short-notice__title">Needs attention</p>
      <p>
        Some items ran out after payment
        {typeof note === 'string' && note.trim() ? `: ${note.trim()}` : ''}. Refund or substitute, then untick Needs
        attention.
      </p>
    </div>
  )
}
