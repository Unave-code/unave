// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { buildOrderReport, changeText, reportFileName } from '@/utilities/orderReport/build'
import { renderReportPdf } from '@/utilities/orderReport/pdf'
import { isReportPeriod, periodAdjective, reportRange, shiftRange } from '@/utilities/orderReport/range'
import { renderReportXlsx } from '@/utilities/orderReport/xlsx'

/**
 * Quarterly, half-yearly and annual reports follow the Indian financial year,
 * April to March, and break down month by month.
 */
describe('financial-year reports', () => {
  it('snaps any month to its quarter', () => {
    const range = reportRange('quarter', '2026-11')
    expect(range.key).toBe('2026-10')
    expect(range.from.toISOString()).toBe('2026-09-30T18:30:00.000Z')
    expect(range.to.toISOString()).toBe('2026-12-31T18:30:00.000Z')
    expect(range.label).toBe('Q3 FY 2026–27 · Oct – Dec 2026')
    expect(range.slot).toBe('month')
    expect(range.days).toHaveLength(3)
  })

  it('puts January to March in Q4 of the year before', () => {
    const range = reportRange('quarter', '2027-02')
    expect(range.key).toBe('2027-01')
    expect(range.label).toBe('Q4 FY 2026–27 · Jan – Mar 2027')
  })

  it('splits the year into April–September and October–March halves', () => {
    expect(reportRange('half', '2026-06').label).toBe('H1 FY 2026–27 · Apr – Sept 2026')
    const second = reportRange('half', '2027-03')
    expect(second.key).toBe('2026-10')
    expect(second.label).toBe('H2 FY 2026–27 · Oct 2026 – Mar 2027')
    expect(second.days).toHaveLength(6)
  })

  it('runs the year from April to March', () => {
    const range = reportRange('year', '2027-01')
    expect(range.key).toBe('2026-04')
    expect(range.from.toISOString()).toBe('2026-03-31T18:30:00.000Z')
    expect(range.to.toISOString()).toBe('2027-03-31T18:30:00.000Z')
    expect(range.label).toBe('FY 2026–27 · Apr 2026 – Mar 2027')
    expect(range.days).toHaveLength(12)
  })

  it('defaults to the period holding today', () => {
    const now = new Date('2026-12-02T10:00:00.000Z')
    expect(reportRange('quarter', null, now).key).toBe('2026-10')
    expect(reportRange('half', 'nonsense', now).key).toBe('2026-10')
    expect(reportRange('year', undefined, now).key).toBe('2026-04')
  })

  it('steps a whole period at a time, across the year end', () => {
    expect(shiftRange(reportRange('quarter', '2027-01'), 1).key).toBe('2027-04')
    expect(shiftRange(reportRange('quarter', '2026-04'), -1).key).toBe('2026-01')
    expect(shiftRange(reportRange('half', '2026-10'), 1).key).toBe('2027-04')
    expect(shiftRange(reportRange('year', '2026-04'), -1).label).toBe('FY 2025–26 · Apr 2025 – Mar 2026')
  })

  it('names the new periods', () => {
    expect(['quarter', 'half', 'year'].every(isReportPeriod)).toBe(true)
    expect(isReportPeriod('decade')).toBe(false)
    expect(periodAdjective('quarter')).toBe('Quarterly')
    expect(periodAdjective('half')).toBe('Half-yearly')
    expect(periodAdjective('year')).toBe('Annual')
  })

  it('puts each order in its IST month', () => {
    const range = reportRange('quarter', '2026-10')
    const report = buildOrderReport({
      orders: [
        { id: 1, paidAt: '2026-09-30T18:29:00.000Z', total: 99999 }, // 30 Sep IST, before
        { id: 2, paidAt: '2026-09-30T18:31:00.000Z', total: 10000 }, // 1 Oct IST
        { id: 3, paidAt: '2026-11-30T18:29:00.000Z', total: 20000 }, // 30 Nov IST
        { id: 4, paidAt: '2026-11-30T18:31:00.000Z', total: 30000 }, // 1 Dec IST
        { id: 5, paidAt: '2026-12-31T18:31:00.000Z', total: 99999 }, // 1 Jan IST, after
      ],
      previous: { orders: 1, revenue: 30000 },
      range,
    })

    expect(report.totals.orders).toBe(3)
    expect(report.days.map((slot) => [slot.label, slot.orders, slot.revenue])).toEqual([
      ['Oct 2026', 1, 10000],
      ['Nov 2026', 1, 20000],
      ['Dec 2026', 1, 30000],
    ])
    expect(changeText(report)).toBe('Up 100% on the quarter before (₹300)')
    expect(reportFileName(report)).toBe('unave-orders-quarter-2026-10')
  })

  it('compares a half with the half-year before', () => {
    const report = buildOrderReport({ orders: [], previous: { orders: 0, revenue: 0 }, range: reportRange('half', '2026-04') })
    expect(changeText(report)).toBe('No sales the half-year before')
  })

  it('renders both downloads for a year', async () => {
    const report = buildOrderReport({
      orders: [{ id: 1, paidAt: '2026-06-15T03:45:00.000Z', total: 10000 }],
      range: reportRange('year', '2026-04'),
    })
    const pdf = await renderReportPdf(report)
    expect(Buffer.from(pdf.slice(0, 5)).toString()).toBe('%PDF-')
    const xlsx = await renderReportXlsx(report)
    expect(xlsx.subarray(0, 2).toString()).toBe('PK')
  })
})
