'use client'

import { ArrowUp } from 'lucide-react'
import React, { useEffect, useState } from 'react'

/** How far down the page, in pixels, before the button appears. */
const SHOW_AFTER = 600

/**
 * A round "back to top" button, bottom right, sitting above the live chat
 * bubble. It appears once the visitor has scrolled a screen or so, and jumps
 * instead of gliding when they prefer reduced motion.
 */
export const ScrollToTop: React.FC = () => {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > SHOW_AFTER)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const toTop = () => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' })
  }

  return (
    <button
      aria-hidden={!visible}
      aria-label="Back to top"
      className={`scroll-top bg-green-700 text-cream hover:bg-green-600 rounded-pill focus-visible:ring-gold-400 fixed right-5 bottom-24 z-30 inline-flex size-12 items-center justify-center shadow-md transition-[opacity,transform,background-color] duration-200 focus-visible:ring-[3px] focus-visible:ring-offset-2 focus-visible:outline-none motion-reduce:transition-none ${
        visible ? 'opacity-100' : 'pointer-events-none translate-y-2 opacity-0'
      }`}
      onClick={toTop}
      tabIndex={visible ? 0 : -1}
      type="button"
    >
      <ArrowUp aria-hidden="true" className="size-5" strokeWidth={2.25} />
    </button>
  )
}
