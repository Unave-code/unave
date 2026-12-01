'use client'

import { useRouter } from 'next/navigation'
import React, { type FormEvent, useRef, useTransition } from 'react'

import { CART_EVENT } from '@/utilities/cart'

/**
 * A cart line's form (the quantity stepper and Remove). It stays a plain POST
 * form, so it works without JavaScript. With JavaScript it posts with fetch and
 * refreshes only the page's server content, so the header stays mounted instead
 * of reloading and checking the session again.
 */
export const CartLineForm: React.FC<{
  action: string
  children: React.ReactNode
  className?: string
}> = ({ action, children, className }) => {
  const router = useRouter()
  const sending = useRef(false)
  const [, startTransition] = useTransition()

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (sending.current) return
    sending.current = true

    const form = event.currentTarget
    // The submitter carries the stepper's `delta`.
    const body = new FormData(form, (event.nativeEvent as SubmitEvent).submitter)

    try {
      // The route answers with a redirect that sets the cookie. Not following it
      // avoids rendering the cart a second time.
      await fetch(form.action, {
        body,
        credentials: 'same-origin',
        method: 'POST',
        redirect: 'manual',
      })
      window.dispatchEvent(new Event(CART_EVENT))
      startTransition(() => router.refresh())
    } catch {
      // Offline or blocked: reload so the page shows what the cart really holds.
      window.location.reload()
    } finally {
      sending.current = false
    }
  }

  return (
    <form action={action} className={className} method="post" onSubmit={onSubmit}>
      {children}
    </form>
  )
}
