import type { SelectField } from '@payloadcms/plugin-form-builder/types'
import type { Control, FieldErrorsImpl } from 'react-hook-form'

import { Label } from '@/components/ui/label'
import {
  Select as SelectComponent,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import React, { useRef } from 'react'
import { Controller } from 'react-hook-form'

import { Error, errorProps } from '../Error'
import { formFieldError } from '../rules'
import { Width } from '../Width'

export const Select: React.FC<
  SelectField & {
    control: Control
    errors: Partial<FieldErrorsImpl>
  }
> = ({ name, control, errors, label, options, required, width, defaultValue }) => {
  const listOpen = useRef(false)

  return (
    <Width width={width}>
      <Label htmlFor={name}>
        {label}
        {required && (
          <span className="required">
            * <span className="sr-only">(required)</span>
          </span>
        )}
      </Label>
      <Controller
        control={control}
        defaultValue={defaultValue}
        name={name}
        render={({ field: { onBlur, onChange, ref, value } }) => {
          const controlledValue = options.find((t) => t.value === value)

          return (
            <SelectComponent
              // Closing the list, chosen or not, is leaving the field. Focus
              // moving into the open list is not.
              onOpenChange={(open) => {
                listOpen.current = open
                if (!open) onBlur()
              }}
              onValueChange={(val) => onChange(val)}
              value={controlledValue?.value}
            >
              <SelectTrigger
                {...errorProps(name, errors)}
                aria-required={required || undefined}
                className="w-full"
                id={name}
                onBlur={() => {
                  if (!listOpen.current) onBlur()
                }}
                ref={ref}
              >
                <SelectValue placeholder={label} />
              </SelectTrigger>
              <SelectContent>
                {options.map(({ label, value }) => {
                  return (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </SelectComponent>
          )
        }}
        rules={{
          validate: (value) =>
            formFieldError({ blockType: 'select', label, name, required }, value) ?? true,
        }}
      />
      {errors[name] && <Error name={name} />}
    </Width>
  )
}
