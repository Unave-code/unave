import type { Endpoint, Payload, PayloadRequest } from 'payload'

import {
  checkStock,
  revalidateStock,
  StockShortError,
  takeAllOrNothing,
  txExecutor,
} from '@/collections/Products/stockStore'
import type { CheckoutIntent, Order } from '@/payload-types'
import type { StockNeed } from '@/utilities/stock'
import { runAfterReply } from '@/utilities/afterReply'
import { clearCartCookie } from '@/utilities/cart'
import { errorMessage } from '@/utilities/errorMessage'
import { formatPaise } from '@/utilities/money'

import { BASKET_CHANGED, json, prepareCheckout, type PreparedCheckout, STOCK_SHORT } from './checkout'
import { readCheckoutIntent } from './intent'
import { sendOrderMails } from './mail'
import { lockOrder, orderStockNeeds, stockTakenItems } from './orderStock'
import { orderCashSchema } from './schema'

/**
 * Cash on delivery (spec 2026-11-28). The order is written as soon as the
 * checks pass: there is no payment to wait for, so it starts as Cash due and
 * staff move it to Collected or Cancelled (cashActions.ts). It runs the same
 * checks as an online order and never touches Razorpay, so it works while the
 * gateway is down or not set up.
 */

export const COD_OFF =
  'Cash on delivery isn’t available right now. Please pay online to place your order.'
export const codLimitMessage = (max: number): string =>
  `Cash on delivery is available for orders up to ${formatPaise(max)}. Please pay online for this order.`
const ORDER_NOT_SAVED = 'Your order could not be saved. Please try again.'

const findByCashKey = async (payload: Payload, cashKey: string): Promise<Order | null> => {
  const found = await payload.find({
    collection: 'orders',
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where: { cashKey: { equals: cashKey } },
  })

  return (found.docs[0] as Order | undefined) ?? null
}

/**
 * Writes the cash order once per key. Two racing submits both try to insert;
 * the unique key refuses the second, which reads the winner's row instead and
 * reports `recorded: false` so it sends no mail.
 *
 * Stock is taken in the same transaction as the insert (spec 2026-12-02
 * product inventory): every counted item or none, and the order row only when
 * all were there. A shortfall rolls back and throws `StockShortError`, so
 * nothing is written; the race loser's rollback puts back what it took.
 */
export const recordCashOrder = async (
  payload: Payload,
  checkout: PreparedCheckout,
  cashKey: string,
): Promise<{ order: Order; recorded: boolean }> => {
  const already = await findByCashKey(payload, cashKey)
  if (already) return { order: already, recorded: false }

  // The same reader the online path writes from turns the checked lines into
  // the order's own shape (productRef → product, addonRef → addon), so a cash
  // order keeps the same snapshot, product links included.
  const intent = readCheckoutIntent({
    customer: Number(checkout.customer.id),
    delivery: checkout.delivery,
    id: 0,
    items: checkout.items,
    total: checkout.total,
  } as CheckoutIntent)

  if (!intent) throw new Error('cash_order_snapshot_unreadable')

  // Same lock order in every transaction, so two baskets never deadlock.
  const needs = lockOrder(await orderStockNeeds(payload, intent.items))

  const transactionID = await payload.db.beginTransaction()
  if (transactionID === null || transactionID === undefined) {
    throw new Error('cash_order_transaction_unavailable')
  }

  try {
    let taken: StockNeed[] = []

    if (needs.length > 0) {
      const db = await txExecutor(payload, transactionID)
      // Never fall back to the pool: the take must roll back with the insert.
      if (!db) throw new Error('cash_order_transaction_unavailable')
      ;({ taken } = await takeAllOrNothing(payload, needs, db))
    }

    const order = (await payload.create({
      collection: 'orders',
      data: {
        cashKey,
        customer: Number(checkout.customer.id),
        delivery: intent.delivery,
        items: intent.items,
        paymentState: 'cashDue',
        paymentType: 'cash',
        // Exactly what was lowered, so a cancel returns this and nothing else.
        ...(taken.length > 0 ? { stockTakenItems: stockTakenItems(taken) } : {}),
        subtotal: checkout.total,
        total: checkout.total,
      },
      depth: 0,
      overrideAccess: true,
      req: { transactionID } as Partial<PayloadRequest>,
    })) as Order

    await payload.db.commitTransaction(transactionID)
    // The take cleared the cache before the commit; clear it again now the counts are real.
    if (taken.length > 0) revalidateStock(payload)

    return { order, recorded: true }
  } catch (error) {
    // Undoes any stock taken. Payload may already have rolled back on a failed insert.
    await payload.db.rollbackTransaction(transactionID)

    // A same-key submit that won the race may have taken the last ones first:
    // its order stands, so this one answers with it rather than a shortage.
    const raced = await findByCashKey(payload, cashKey)
    if (raced) return { order: raced, recorded: false }
    throw error
  }
}

/** The checkout's stock-short message for the first item a cash order could not take. */
const stockShortCopy = async (payload: Payload, error: StockShortError): Promise<string> => {
  const [first] = error.short
  if (!first) return BASKET_CHANGED

  try {
    const [over] = await checkStock(payload, [first])
    return STOCK_SHORT(first.title, over?.left ?? 0)
  } catch {
    return STOCK_SHORT(first.title, 0)
  }
}

export const cashOrderEndpoint: Endpoint = {
  handler: async (req) => {
    const prepared = await prepareCheckout(req, orderCashSchema)

    if (!prepared.ok) return prepared.response

    const { checkout, body } = prepared

    // Read on every request, so a page loaded before staff switched it off or
    // lowered the limit cannot get round the change.
    const settings = await req.payload.findGlobal({
      depth: 0,
      overrideAccess: true,
      slug: 'payment-settings',
    })

    if (!settings.codEnabled) {
      return Response.json({ message: COD_OFF, reason: 'cod-off' }, { status: 422 })
    }

    const max = typeof settings.codMaxTotal === 'number' ? settings.codMaxTotal : null

    if (max !== null && checkout.total > max) {
      return Response.json({ message: codLimitMessage(max), reason: 'cod-limit' }, { status: 422 })
    }

    let result: Awaited<ReturnType<typeof recordCashOrder>>

    try {
      result = await recordCashOrder(req.payload, checkout, body.cashKey)
    } catch (error) {
      if (error instanceof StockShortError) {
        return Response.json(
          { message: await stockShortCopy(req.payload, error), reason: 'stock-short' },
          { status: 422 },
        )
      }

      req.payload.logger.error({ err: errorMessage(error), msg: 'cash_order_write_failed' })
      return json(ORDER_NOT_SAVED, 503)
    }

    // The same customer only: a key is not a way to read somebody else's order.
    if (String(result.order.customer) !== String(checkout.customer.id)) {
      return json(ORDER_NOT_SAVED, 409)
    }

    if (result.recorded) {
      const order = result.order
      req.payload.logger.info({
        lines: checkout.items.length,
        msg: 'cash_order_placed',
        order: order.id,
        total: checkout.total,
      })
      runAfterReply(async () => {
        try {
          await sendOrderMails(req.payload, order)
        } catch (error) {
          // A mail problem must never undo a placed order.
          req.payload.logger.error({ err: errorMessage(error), msg: 'order_mail_send_failed', order: order.id })
        }
      })
    }

    return Response.json(
      { orderId: result.order.id },
      { headers: { 'Set-Cookie': clearCartCookie() } },
    )
  },
  method: 'post',
  path: '/cash',
}
