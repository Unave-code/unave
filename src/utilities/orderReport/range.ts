/**
 * The reporting periods for the orders report: a single day, a week that runs
 * Monday to Sunday, a calendar month, or a quarter, half or whole of the Indian
 * financial year (April to March), all measured in Indian time (UTC+5:30),
 * whatever timezone the server runs in. The same rule as the dashboard
 * widgets (`src/components/Admin/Widgets/series.ts`).
 */
export const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000
const DAY_MS = 24 * HOUR_MS

export type ReportPeriod = 'day' | 'week' | 'month' | 'quarter' | 'half' | 'year'

export const REPORT_PERIODS: ReportPeriod[] = ['day', 'week', 'month', 'quarter', 'half', 'year']

/** The size of one chart slot: an hour, a day or a calendar month. */
export type ReportSlot = 'hour' | 'day' | 'month'

/** Months in each financial-year period; the year starts in April. */
const FY_MONTHS: Partial<Record<ReportPeriod, number>> = { half: 6, quarter: 3, year: 12 }
/** April, as a zero-based month. */
const FY_START_MONTH = 3

export type ReportRange = {
  period: ReportPeriod
  /** Midnight IST that opens the period (inclusive). */
  from: Date
  /** Midnight IST that opens the next period (exclusive). */
  to: Date
  /**
   * "2026-11-25" for a day, "2026-11-23" (the Monday) for a week, "2026-11" for
   * a month, and the first month for a quarter, half or year ("2026-10").
   */
  key: string
  /**
   * "Wed, 25 Nov 2026", "23 – 29 Nov 2026", "November 2026",
   * "Q3 FY 2026–27 · Oct – Dec 2026", "H2 FY 2026–27 · Oct 2026 – Mar 2027"
   * or "FY 2026–27 · Apr 2026 – Mar 2027".
   */
  label: string
  /**
   * The start of every slot the chart and the breakdown use, oldest first:
   * each hour of a day report, each midnight IST of a week or month, and the
   * first of each month of a quarter, half or year.
   */
  days: Date[]
  /** What one slot in `days` spans. */
  slot: ReportSlot
}

export const isReportPeriod = (value: unknown): value is ReportPeriod =>
  typeof value === 'string' && (REPORT_PERIODS as string[]).includes(value)

/** True for the quarter, half and year, which follow the financial year. */
export const isFinancialPeriod = (period: ReportPeriod): boolean => FY_MONTHS[period] !== undefined

const istParts = (at: Date) => {
  const shifted = new Date(at.getTime() + IST_OFFSET_MS)
  return { d: shifted.getUTCDate(), m: shifted.getUTCMonth(), y: shifted.getUTCFullYear() }
}

const istMidnight = (y: number, m: number, d: number): Date =>
  new Date(Date.UTC(y, m, d) - IST_OFFSET_MS)

const pad = (n: number) => String(n).padStart(2, '0')

/** "2026-11-23", the IST calendar date of an instant. */
export const istDateKey = (at: Date): string => {
  const { d, m, y } = istParts(at)
  return `${y}-${pad(m + 1)}-${pad(d)}`
}

/** Formats the IST calendar date of an instant with en-IN options. */
export const istFormat = (at: Date, options: Intl.DateTimeFormatOptions): string =>
  new Date(at.getTime() + IST_OFFSET_MS).toLocaleString('en-IN', { ...options, timeZone: 'UTC' })

const parseKey = (period: ReportPeriod, key: string | null | undefined) => {
  if (!key) return null
  const monthly = period === 'month' || isFinancialPeriod(period)
  const match = monthly ? /^(\d{4})-(\d{2})$/.exec(key) : /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!match) return null

  const y = Number(match[1])
  const m = Number(match[2]) - 1
  const d = monthly ? 1 : Number(match[3])
  const check = new Date(Date.UTC(y, m, d))

  if (y < 2000 || y > 2100) return null
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== m || check.getUTCDate() !== d) return null

  return { d, m, y }
}

/** "2026–27", the financial year that starts in April of `startYear`. */
const fyText = (startYear: number) => `${startYear}–${String(startYear + 1).slice(-2)}`

/**
 * The day, week, month, quarter, half or year that holds `key`, or the
 * current one when `key` is missing or does not read. Any day of a week is
 * accepted and snaps back to its Monday; any month of a quarter, half or year
 * snaps back to its first month.
 */
export const reportRange = (
  period: ReportPeriod,
  key?: string | null,
  now: Date = new Date(),
): ReportRange => {
  const parts = parseKey(period, key) ?? istParts(now)

  let from: Date
  let to: Date
  let label: string

  if (period === 'day') {
    from = istMidnight(parts.y, parts.m, parts.d)
    to = new Date(from.getTime() + DAY_MS)
    label = `${istFormat(from, { weekday: 'short' })}, ${istFormat(from, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    })}`
  } else if (period === 'week') {
    const dow = new Date(Date.UTC(parts.y, parts.m, parts.d)).getUTCDay()
    const back = (dow + 6) % 7
    from = istMidnight(parts.y, parts.m, parts.d - back)
    to = new Date(from.getTime() + 7 * DAY_MS)
    const last = new Date(to.getTime() - DAY_MS)
    const sameMonth = istParts(from).m === istParts(last).m
    const sameYear = istParts(from).y === istParts(last).y
    const start = istFormat(from, {
      day: 'numeric',
      ...(sameMonth ? {} : { month: 'short' }),
      ...(sameYear ? {} : { year: 'numeric' }),
    })
    label = `${start} – ${istFormat(last, { day: 'numeric', month: 'short', year: 'numeric' })}`
  } else if (period === 'month') {
    from = istMidnight(parts.y, parts.m, 1)
    to = istMidnight(parts.y, parts.m + 1, 1)
    label = istFormat(from, { month: 'long', year: 'numeric' })
  } else {
    const months = FY_MONTHS[period] as number
    const fyYear = parts.m >= FY_START_MONTH ? parts.y : parts.y - 1
    const offset = (parts.m - FY_START_MONTH + 12) % 12
    const index = Math.floor(offset / months)
    const startMonth = FY_START_MONTH + index * months
    from = istMidnight(fyYear, startMonth, 1)
    to = istMidnight(fyYear, startMonth + months, 1)
    const lastMonth = istMidnight(fyYear, startMonth + months - 1, 1)
    const sameYear = istParts(from).y === istParts(lastMonth).y
    const span = `${istFormat(from, { month: 'short', ...(sameYear ? {} : { year: 'numeric' }) })} – ${istFormat(
      lastMonth,
      { month: 'short', year: 'numeric' },
    )}`
    const name = period === 'quarter' ? `Q${index + 1} ` : period === 'half' ? `H${index + 1} ` : ''
    label = `${name}FY ${fyText(fyYear)} · ${span}`
  }

  const slot: ReportSlot = period === 'day' ? 'hour' : isFinancialPeriod(period) ? 'month' : 'day'
  const days: Date[] = []
  if (slot === 'month') {
    const start = istParts(from)
    for (let i = 0; i < (FY_MONTHS[period] as number); i += 1) days.push(istMidnight(start.y, start.m + i, 1))
  } else {
    const step = slot === 'hour' ? HOUR_MS : DAY_MS
    for (let at = from.getTime(); at < to.getTime(); at += step) days.push(new Date(at))
  }

  const { m, y } = istParts(from)
  const rangeKey = period === 'day' || period === 'week' ? istDateKey(from) : `${y}-${pad(m + 1)}`

  return { days, from, key: rangeKey, label, period, slot, to }
}

/** The period just before (`-1`) or after (`1`) a range. */
export const shiftRange = (range: ReportRange, step: -1 | 1): ReportRange => {
  if (range.period === 'day') {
    return reportRange('day', istDateKey(new Date(range.from.getTime() + step * DAY_MS)))
  }
  if (range.period === 'week') {
    return reportRange('week', istDateKey(new Date(range.from.getTime() + step * 7 * DAY_MS)))
  }
  const months = FY_MONTHS[range.period] ?? 1
  const { m, y } = istParts(range.from)
  const next = new Date(Date.UTC(y, m + step * months, 1))
  return reportRange(range.period, `${next.getUTCFullYear()}-${pad(next.getUTCMonth() + 1)}`)
}

/** "day", "week", "month", "quarter", "half-year" or "year", for sentences like "the week before". */
export const periodNoun = (period: ReportPeriod): string => (period === 'half' ? 'half-year' : period)

/** "Daily", "Weekly", "Monthly", "Quarterly", "Half-yearly" or "Annual". */
export const periodAdjective = (period: ReportPeriod): string =>
  ({
    day: 'Daily',
    half: 'Half-yearly',
    month: 'Monthly',
    quarter: 'Quarterly',
    week: 'Weekly',
    year: 'Annual',
  })[period]
