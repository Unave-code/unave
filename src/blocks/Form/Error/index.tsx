'use client'

import * as React from 'react'
import { useFormContext } from 'react-hook-form'

export const Error = ({ name }: { name: string }) => {
  const {
    formState: { errors },
  } = useFormContext()
  return (
    <div className="text-error mt-2 text-sm" id={`${name}-error`} role="alert">
      {(errors[name]?.message as string) || 'This field is required'}
    </div>
  )
}

/** What a field's control carries so its message is read with it. */
export const errorProps = (name: string, errors: Record<string, unknown>) => ({
  'aria-describedby': errors[name] ? `${name}-error` : undefined,
  'aria-invalid': errors[name] ? true : undefined,
})
