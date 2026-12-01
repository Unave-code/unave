import type { CheckboxField } from '@payloadcms/plugin-form-builder/types'
import type { Control, FieldErrorsImpl } from 'react-hook-form'

import { Controller } from 'react-hook-form'

import { Checkbox as CheckboxUi } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import React from 'react'

import { Error, errorProps } from '../Error'
import { formFieldError } from '../rules'
import { Width } from '../Width'

export const Checkbox: React.FC<
  CheckboxField & {
    errors: Partial<FieldErrorsImpl>
    control: Control
  }
> = ({ name, control, defaultValue, errors, label, required, width }) => {
  return (
    <Width width={width}>
      <div className="flex items-center gap-2">
        <Controller
          control={control}
          defaultValue={defaultValue ?? false}
          name={name}
          render={({ field: { onBlur, onChange, ref, value } }) => (
            <CheckboxUi
              {...errorProps(name, errors)}
              aria-required={required || undefined}
              checked={Boolean(value)}
              id={name}
              onBlur={onBlur}
              onCheckedChange={(checked) => onChange(checked === true)}
              ref={ref}
            />
          )}
          rules={{
            validate: (value) =>
              formFieldError({ blockType: 'checkbox', label, name, required }, value) ?? true,
          }}
        />
        <Label htmlFor={name}>
          {required && (
            <span className="required">
              * <span className="sr-only">(required)</span>
            </span>
          )}
          {label}
        </Label>
      </div>
      {errors[name] && <Error name={name} />}
    </Width>
  )
}
