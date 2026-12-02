import { sql } from '@payloadcms/db-postgres'
import { revalidateTag } from 'next/cache'
import type { Payload, PayloadRequest } from 'payload'

import type { StockNeed } from '@/utilities/stock'

/**
 * Stock kept in the database, moved by single conditional UPDATEs (spec
 * 2026-12-02 product inventory). Each take is
 * `UPDATE … SET stock = stock - qty WHERE … AND stock >= qty RETURNING …`, the
 * pattern `transitionCashOrder` uses: two orders racing for the last one
 * cannot both win, because Postgres re-checks the WHERE on the locked row and
 * the second UPDATE comes back empty. Stock never goes below 0.
 *
 * Only counted rows move: the product has `track_stock` on and is a single
 * item (`type = 'one-time'`). An unsized need moves `products.stock` (and
 * only when it is set and the product has no sizes); a sized need moves the
 * `products_sizes` row whose label matches, ignoring case and spaces. A need
 * for anything not counted is neither taken nor short, as `stockNeeds` and
 * `itemStockLeft` (`src/utilities/stock.ts`) treat it.
 *
 * Raw SQL skips the products `afterChange` hook, so every change here clears
 * the `products` cache tag itself, once per call.
 */

/** Anything that runs a Drizzle `sql` query: `payload.db.drizzle` or a transaction. */
export type Drizzle = { execute: (query: unknown) => Promise<{ rows: unknown[] }> }

type Adapter = { drizzle: Drizzle; sessions?: Record<number | string, { db?: Drizzle } | undefined> }

const adapter = (payload: Payload) => payload.db as unknown as Adapter

/** Thrown by `takeAllOrNothing` with every need that asked for more than was left. */
export class StockShortError extends Error {
  readonly short: StockNeed[]

  constructor(short: StockNeed[]) {
    super(`Not enough stock for: ${short.map((need) => need.title).join(', ')}`)
    this.name = 'StockShortError'
    this.short = short
  }
}

/**
 * The Drizzle handle of an open Payload transaction, or `null` when there is
 * none. `@payloadcms/db-postgres` keeps each transaction begun with
 * `payload.db.beginTransaction()` in `payload.db.sessions[id].db` (its own
 * `getTransaction` reads it the same way), so a raw UPDATE run on it commits
 * or rolls back with the Payload writes that share `req.transactionID`.
 * Callers needing all-or-nothing must not fall back to `payload.db.drizzle`.
 */
export const txExecutor = async (
  payload: Payload,
  transactionID: null | PayloadRequest['transactionID'],
): Promise<Drizzle | null> => {
  if (transactionID === undefined || transactionID === null) return null
  const id = await transactionID
  return adapter(payload).sessions?.[id]?.db ?? null
}

/** Clears the cached product pages after stock moved. Outside a Next request it only logs. */
export const revalidateStock = (payload: Payload): void => {
  try {
    revalidateTag('products', 'max')
  } catch (err) {
    payload.logger.warn({ err, msg: 'stock_revalidate_skipped' })
  }
}

const amount = (need: StockNeed): number => Math.floor(Number(need.qty))

/** `products` row conditions for a counted, unsized item; `p` is the table's alias. */
const countedItem = sql`p."track_stock" = true AND p."type" = 'one-time'`

const noSizes = sql`NOT EXISTS (
  SELECT 1 FROM "products_sizes" ps WHERE ps."_parent_id" = p."id" AND trim(ps."label") <> ''
)`

/** The one size row a sized need points at: the first whose label matches. */
const sizeRow = (need: StockNeed) => sql`(
  SELECT s."id" FROM "products_sizes" s
  JOIN "products" p ON p."id" = s."_parent_id"
  WHERE s."_parent_id" = ${need.productId}
    AND lower(trim(s."label")) = lower(trim(${need.sizeLabel}))
    AND ${countedItem}
  ORDER BY s."_order"
  LIMIT 1
)`

const takeQuery = (need: StockNeed, qty: number) =>
  need.sizeLabel === null
    ? sql`
        UPDATE "products" AS p SET "stock" = "stock" - ${qty}
        WHERE p."id" = ${need.productId} AND ${countedItem} AND ${noSizes}
          AND "stock" IS NOT NULL AND "stock" >= ${qty}
        RETURNING p."id"`
    : sql`
        UPDATE "products_sizes" SET "stock" = "stock" - ${qty}
        WHERE "id" = ${sizeRow(need)}
          AND "stock" IS NOT NULL AND "stock" >= ${qty}
        RETURNING "id"`

const returnQuery = (need: StockNeed, qty: number) =>
  need.sizeLabel === null
    ? sql`
        UPDATE "products" AS p SET "stock" = "stock" + ${qty}
        WHERE p."id" = ${need.productId} AND ${countedItem} AND ${noSizes} AND "stock" IS NOT NULL
        RETURNING p."id"`
    : sql`
        UPDATE "products_sizes" SET "stock" = "stock" + ${qty}
        WHERE "id" = ${sizeRow(need)} AND "stock" IS NOT NULL
        RETURNING "id"`

/** How many are left of a counted need's row, or no row when it is not counted. */
const leftQuery = (need: StockNeed) =>
  need.sizeLabel === null
    ? sql`
        SELECT p."stock" AS "left" FROM "products" p
        WHERE p."id" = ${need.productId} AND ${countedItem} AND ${noSizes} AND p."stock" IS NOT NULL`
    : sql`
        SELECT "stock" AS "left" FROM "products_sizes"
        WHERE "id" = ${sizeRow(need)} AND "stock" IS NOT NULL`

/** One row when the need is not counted at all (so an empty UPDATE was not a shortage). */
const untrackedQuery = (need: StockNeed) =>
  sql`SELECT true AS "untracked" WHERE NOT EXISTS (${leftQuery(need)})`

/** Takes one need: `taken`, `short` (counted but too few left), or `skipped` (not counted, or no amount). */
const takeOne = async (db: Drizzle, need: StockNeed): Promise<'short' | 'skipped' | 'taken'> => {
  const qty = amount(need)
  if (!Number.isFinite(qty) || qty <= 0) return 'skipped'

  const taken = await db.execute(takeQuery(need, qty))
  if (taken.rows.length > 0) return 'taken'

  const untracked = await db.execute(untrackedQuery(need))
  return untracked.rows.length > 0 ? 'skipped' : 'short'
}

/**
 * Takes each need on its own (the online path: payment is already in). A need
 * with too little left is not lowered at all and comes back in `short`; the
 * rest are taken and come back in `taken` (a need that is not counted is in
 * neither). Pass `opts.db` to run inside a transaction.
 */
export const takeStock = async (
  payload: Payload,
  needs: StockNeed[],
  opts: { db?: Drizzle } = {},
): Promise<{ short: StockNeed[]; taken: StockNeed[] }> => {
  const db = opts.db ?? adapter(payload).drizzle
  const short: StockNeed[] = []
  const taken: StockNeed[] = []

  for (const need of needs) {
    const outcome = await takeOne(db, need)
    if (outcome === 'short') short.push(need)
    if (outcome === 'taken') taken.push(need)
  }

  if (taken.length > 0) revalidateStock(payload)
  return { short, taken }
}

/**
 * Takes every need or none (the cash path). `db` must be an executor already
 * inside a transaction the caller owns (see `txExecutor`). Every need is
 * tried, then any shortfall throws `StockShortError` listing them all, so the
 * caller rolls back and the needs that did go through are undone with it.
 *
 * The `products` tag is cleared on success; a caller that commits later may
 * call `revalidateStock` again after the commit. `taken` lists the needs that
 * were lowered (a need that is not counted is skipped and left out).
 */
export const takeAllOrNothing = async (
  payload: Payload,
  needs: StockNeed[],
  db: Drizzle,
): Promise<{ ok: true; taken: StockNeed[] }> => {
  const short: StockNeed[] = []
  const taken: StockNeed[] = []

  for (const need of needs) {
    const outcome = await takeOne(db, need)
    if (outcome === 'short') short.push(need)
    if (outcome === 'taken') taken.push(need)
  }

  if (short.length > 0) throw new StockShortError(short)
  if (taken.length > 0) revalidateStock(payload)
  return { ok: true, taken }
}

/** Puts needs back (a cancelled cash order). Counted rows only; nothing is capped. */
export const returnStock = async (
  payload: Payload,
  needs: StockNeed[],
  opts: { db?: Drizzle } = {},
): Promise<void> => {
  const db = opts.db ?? adapter(payload).drizzle
  let changed = false

  for (const need of needs) {
    const qty = amount(need)
    if (!Number.isFinite(qty) || qty <= 0) continue

    const returned = await db.execute(returnQuery(need, qty))
    if (returned.rows.length > 0) changed = true
  }

  if (changed) revalidateStock(payload)
}

/** Read-only: the counted needs that ask for more than is left, with what is left. */
export const checkStock = async (
  payload: Payload,
  needs: StockNeed[],
  opts: { db?: Drizzle } = {},
): Promise<{ left: number; need: StockNeed }[]> => {
  const db = opts.db ?? adapter(payload).drizzle
  const over: { left: number; need: StockNeed }[] = []

  for (const need of needs) {
    const found = await db.execute(leftQuery(need))
    const row = found.rows[0] as { left?: unknown } | undefined
    if (!row) continue

    const left = Math.max(0, Math.floor(Number(row.left)))
    if (Number.isFinite(left) && amount(need) > left) over.push({ left, need })
  }

  return over
}
