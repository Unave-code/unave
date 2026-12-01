'use client'

import type React from 'react'
import { useRef, useState, useSyncExternalStore } from 'react'

import type { FieldErrors } from '@/utilities/fieldErrors'

const NONE: FieldErrors = {}

const subscribe = () => () => {}

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

const asControl = (target: EventTarget | null): Control | null =>
  target instanceof HTMLInputElement ||
  target instanceof HTMLSelectElement ||
  target instanceof HTMLTextAreaElement
    ? target
    : null

/** The form's own values by field name, as a native post would send them. */
const readValues = (form: HTMLFormElement): Record<string, string> =>
  Object.fromEntries(new FormData(form)) as Record<string, string>

/** `current` with one field's message brought up to date. */
const withField = (current: FieldErrors, name: string, message: string | undefined): FieldErrors => {
  if (current[name] === message) return current

  const next = { ...current }
  if (message) next[name] = message
  else delete next[name]
  return next
}

/**
 * Real-time validation for a plain HTML form.
 *
 * `validate` is the form's rules, normally the same Zod schema its endpoint runs.
 * A field says nothing while it is first being typed in. Once it loses focus, or
 * the form is submitted, its message follows every keystroke: it changes with the
 * problem and goes as soon as the value is right.
 *
 * The form only gets `noValidate` after hydration, so with JavaScript off the
 * browser's own `required` and `type` checks still apply and the form posts
 * natively. The server validates again either way.
 */
export const useLiveValidation = (
  validate: (values: Record<string, string>) => FieldErrors,
  {
    serverErrors,
  }: {
    /** Field errors a server answer carries. Pass a stable reference. */
    serverErrors?: FieldErrors
  } = {},
) => {
  const formRef = useRef<HTMLFormElement>(null)
  const touched = useRef(new Set<string>())
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  )
  const [errors, setErrors] = useState<FieldErrors>(serverErrors ?? NONE)
  const [seen, setSeen] = useState(serverErrors)

  // A new server answer replaces what the browser pass was showing.
  if (serverErrors !== seen) {
    setSeen(serverErrors)
    setErrors(serverErrors ?? NONE)
  }

  const refresh = (form: HTMLFormElement, name: string) => {
    const message = validate(readValues(form))[name]
    setErrors((current) => withField(current, name, message))
  }

  const onBlur = (event: React.FocusEvent<HTMLFormElement>) => {
    const control = asControl(event.target)
    if (!control?.name) return

    // Moving to a control inside the same field, such as the show password
    // button, is not leaving the field.
    if (
      event.relatedTarget instanceof Node &&
      control.parentElement?.contains(event.relatedTarget)
    ) {
      return
    }

    touched.current.add(control.name)
    refresh(event.currentTarget, control.name)
  }

  const onInput = (event: React.FormEvent<HTMLFormElement>) => {
    const name = asControl(event.target)?.name
    // A field already showing a message (a server's, say) is live too.
    if (!name || !(touched.current.has(name) || errors[name])) return

    touched.current.add(name)
    refresh(event.currentTarget, name)
  }

  /**
   * The submit check: every rule at once. Shows what is wrong, moves focus to the
   * first field at fault and returns the errors, or `null` when the form is good.
   */
  const validateAll = (): FieldErrors | null => {
    const form = formRef.current
    if (!form) return null

    const found = validate(readValues(form))
    for (const name of Object.keys(found)) touched.current.add(name)
    setErrors(found)

    if (Object.keys(found).length === 0) return null

    const first = Array.from(form.elements).find((element) => {
      const control = asControl(element)
      return control && control.type !== 'hidden' && found[control.name]
    })
    if (first instanceof HTMLElement) first.focus()

    return found
  }

  return {
    errors,
    formProps: { noValidate: hydrated, onBlur, onInput, ref: formRef },
    readValues: (): Record<string, string> => (formRef.current ? readValues(formRef.current) : {}),
    setErrors,
    validateAll,
  }
}
