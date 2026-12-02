'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import React, { useEffect, useId, useRef, useState } from 'react'

import { SEARCH_MAX_LENGTH } from '@/search/limits'
import type { SiteSearchResponse, SiteSearchSuggestion } from '@/search/suggestion'
import { cn } from '@/utilities/ui'

/**
 * The header search box and the suggestions that open under it as a customer
 * types (design.md §6.2), built on the ARIA 1.2 combobox pattern.
 *
 * The input stays a plain `name="q"` field inside the header's GET form onto
 * `/products`, so without JavaScript it is exactly the search it always was.
 * With JavaScript, a pause of 150 ms in typing asks `/api/site-search` for up
 * to six matches. Each new request cancels the one before, and an answer that
 * arrives after a newer question is dropped, so the list always matches the
 * box. The query is trimmed and capped at the index's limit before it is sent.
 *
 * Focus never leaves the input: the arrow keys move a highlight through the
 * options (wrapping at both ends) and `aria-activedescendant` tells assistive
 * technology which one it is on. Enter opens the highlighted option, or, with
 * nothing highlighted, submits the form as if the list were not there. Escape
 * closes the list and a second Escape clears the box; Tab and a pointer down
 * anywhere else close it too.
 *
 * The list is its own white card with ink text. The bar behind it can be cream
 * or deep green, so nothing in here may inherit `currentColor` from the form.
 */

/** How long typing has to pause before the box asks for suggestions. */
const DEBOUNCE_MS = 150

/** A question needs this many characters, the same rule as the index. */
const MIN_QUERY_LENGTH = 2

/** Rows the endpoint may return across all groups. */
const SUGGESTION_LIMIT = 6

const PLACEHOLDER_IMAGE = '/images/product-placeholder.jpg'

const GROUPS = [
  { key: 'products', label: 'Products' },
  { key: 'mealPlans', label: 'Meal plans' },
  { key: 'articles', label: 'Blog and pages' },
] as const

const seeAllHref = (q: string) => `/products?q=${encodeURIComponent(q)}`

const announce = (total: number) =>
  total === 0 ? 'No matches' : total === 1 ? '1 suggestion' : `${total} suggestions`

const ROW =
  'flex min-h-11 cursor-pointer items-center gap-3 rounded-xl px-3 py-1.5 text-left text-ink-900 transition-colors motion-reduce:transition-none'

interface Props {
  /** The header holds this too, for its "/" shortcut. */
  inputRef: React.RefObject<HTMLInputElement | null>
  /** The accessible name and the placeholder. */
  label: string
}

export const SearchSuggest: React.FC<Props> = ({ inputRef, label }) => {
  const router = useRouter()
  const baseId = useId()
  const listboxId = `${baseId}-listbox`
  const optionId = (index: number) => `${baseId}-option-${index}`

  const [value, setValue] = useState('')
  const [results, setResults] = useState<SiteSearchResponse | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const [status, setStatus] = useState('')

  const listboxRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const requestRef = useRef<AbortController | null>(null)

  /* Every row in reading order, "See all results" last, so the arrow keys
     and the option ids share one index. */
  /* "See all results" follows the box itself, so it never lags an answer. */
  const query = value.trim()
  const hits: SiteSearchSuggestion[] = results
    ? GROUPS.flatMap(({ key }) => results.groups[key])
    : []
  const rows = [...hits.map((hit) => hit.url), seeAllHref(query)]
  const expanded = open && results !== null

  const cancelPending = () => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = null
    requestRef.current?.abort()
    requestRef.current = null
  }

  const close = () => {
    setOpen(false)
    setActive(-1)
  }

  /* Nothing may answer into an unmounted header. */
  useEffect(() => cancelPending, [])

  useEffect(() => {
    if (!expanded) return

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node
      const form = inputRef.current?.form
      const inside =
        (form ?? inputRef.current)?.contains(target) || listboxRef.current?.contains(target)
      if (!inside) close()
    }

    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [expanded, inputRef])

  const suggest = async (q: string) => {
    const controller = new AbortController()
    requestRef.current = controller

    try {
      const response = await fetch(
        `/api/site-search?q=${encodeURIComponent(q)}&limit=${SUGGESTION_LIMIT}`,
        { signal: controller.signal },
      )
      if (!response.ok) return
      const body = (await response.json()) as SiteSearchResponse
      /* A newer question has been asked since: this answer is stale. */
      if (controller.signal.aborted || requestRef.current !== controller) return

      setResults(body)
      setActive(-1)
      setOpen(true)
      setStatus(announce(body.total))
    } catch {
      /* Aborted or offline: the plain form still works, so stay quiet. */
    }
  }

  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value
    setValue(next)
    cancelPending()
    /* The highlight belonged to the old words: Enter now searches the new ones. */
    setActive(-1)

    const q = next.trim().slice(0, SEARCH_MAX_LENGTH)
    if (q.length < MIN_QUERY_LENGTH) {
      setResults(null)
      setStatus('')
      close()
      return
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null
      void suggest(q)
    }, DEBOUNCE_MS)
  }

  const go = (url: string) => {
    cancelPending()
    close()
    router.push(url)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        if (!results) return
        event.preventDefault()
        const step = event.key === 'ArrowDown' ? 1 : -1
        if (!open) {
          setOpen(true)
          setActive(step === 1 ? 0 : rows.length - 1)
          return
        }
        setActive((current) =>
          current === -1
            ? step === 1
              ? 0
              : rows.length - 1
            : (current + step + rows.length) % rows.length,
        )
        break
      }
      case 'Enter': {
        /* An input method is still composing a word: Enter is its, not ours. */
        if (event.nativeEvent.isComposing) return
        if (expanded && active >= 0 && rows[active]) {
          event.preventDefault()
          go(rows[active])
          return
        }
        /* Nothing highlighted: the form's own GET onto /products. Submitting
           here, rather than leaving it to the browser, keeps it to one submit. */
        const form = event.currentTarget.form
        if (form) {
          event.preventDefault()
          cancelPending()
          close()
          form.requestSubmit()
        }
        break
      }
      case 'Escape': {
        event.preventDefault()
        if (expanded) {
          close()
          return
        }
        cancelPending()
        setValue('')
        setResults(null)
        setStatus('')
        break
      }
      case 'Tab':
        close()
        break
    }
  }

  /* Clicks and pointer moves are read off the option under the pointer, by
     its place in `rows`, so the rows themselves carry no handlers. */
  const optionIndex = (event: React.MouseEvent) => {
    const option = (event.target as HTMLElement).closest<HTMLElement>('[role="option"]')
    const at = Number(option?.dataset.index ?? -1)

    return Number.isInteger(at) && at >= 0 && at < rows.length ? at : -1
  }

  const optionClass = (at: number, extra?: string) =>
    cn(ROW, at === active ? 'bg-green-50' : 'hover:bg-green-50/60', extra)

  /* Where each group starts in `rows`, worked out once per answer. */
  const groupStarts = GROUPS.map((_, at) =>
    GROUPS.slice(0, at).reduce((sum, { key }) => sum + (results?.groups[key].length ?? 0), 0),
  )
  const seeAllIndex = hits.length

  return (
    <>
      <input
        aria-activedescendant={expanded && active >= 0 ? optionId(active) : undefined}
        aria-autocomplete="list"
        aria-controls={listboxId}
        aria-expanded={expanded}
        aria-keyshortcuts="/"
        aria-label={label}
        className="placeholder:text-current/65 min-w-0 flex-1 bg-transparent text-sm font-medium caret-current outline-none autofill:[-webkit-text-fill-color:var(--primary)] autofill:[transition:background-color_0s_600000s] [&::-webkit-search-cancel-button]:hidden"
        autoComplete="off"
        enterKeyHint="search"
        name="q"
        onChange={onChange}
        onKeyDown={onKeyDown}
        placeholder={label}
        ref={inputRef}
        role="combobox"
        type="search"
        value={value}
      />

      <div
        aria-label={`Suggestions for ${label.toLowerCase()}`}
        className="text-ink-900 shadow-lg absolute inset-x-0 top-full z-50 mt-2 max-h-[min(70vh,28rem)] overflow-y-auto overscroll-contain rounded-2xl border border-green-100 bg-white p-2 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-1 motion-safe:duration-150 xl:left-auto xl:w-[24rem]"
        hidden={!expanded}
        id={listboxId}
        onClick={(event) => {
          const at = optionIndex(event)
          if (at >= 0) go(rows[at])
        }}
        onMouseMove={(event) => {
          const at = optionIndex(event)
          if (at >= 0 && at !== active) setActive(at)
        }}
        /* Keep focus in the box, so the combobox never loses its place. */
        onMouseDown={(event) => event.preventDefault()}
        ref={listboxRef}
        role="listbox"
      >
        {GROUPS.map(({ key, label: groupLabel }, groupAt) => {
          const group = results?.groups[key] ?? []
          if (!group.length) return null

          return (
            <div aria-label={groupLabel} className="pb-1" key={key} role="group">
              <div
                className="text-ink-600 px-3 pt-2 pb-1 text-xs font-semibold tracking-wide uppercase"
                role="presentation"
              >
                {groupLabel}
              </div>
              {group.map((hit, at) => {
                const own = groupStarts[groupAt] + at

                return (
                  <div
                    aria-selected={own === active}
                    className={optionClass(own)}
                    data-index={own}
                    id={optionId(own)}
                    key={hit.id}
                    role="option"
                  >
                    <Image
                      alt=""
                      className="size-10 shrink-0 rounded-lg bg-green-50 object-cover"
                      height={40}
                      sizes="40px"
                      src={hit.image ?? PLACEHOLDER_IMAGE}
                      width={40}
                    />
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-semibold">{hit.title}</span>
                      {hit.priceLead ? (
                        <span className="text-xs font-semibold text-green-700">{hit.priceLead}</span>
                      ) : null}
                    </span>
                  </div>
                )
              })}
            </div>
          )
        })}

        {results ? (
          <div
            aria-selected={seeAllIndex === active}
            className={optionClass(
              seeAllIndex,
              hits.length ? 'mt-1 rounded-t-none border-t border-green-100' : undefined,
            )}
            data-index={seeAllIndex}
            id={optionId(seeAllIndex)}
            role="option"
          >
            <span className="text-sm font-semibold text-green-700">
              See all results for “{query}”
            </span>
          </div>
        ) : null}
      </div>

      <div aria-live="polite" className="sr-only" role="status">
        {status}
      </div>
    </>
  )
}
