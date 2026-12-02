import type { Payload } from 'payload'

import type { Order } from '@/payload-types'

import type { OrderPaymentDetails } from '@/utilities/razorpayPaymentDetails'

import { deleteCheckoutIntent, type OrderIntent } from './intent'
import { sendOrderMails } from './mail'
import { orderStockNeeds, stockShortNote, stockTakenItems } from './orderStock'
import { takeStock } from '@/collections/Products/stockStore'
import { errorMessage } from '@/utilities/errorMessage'
import type { StockNeed } from '@/utilities/stock'

/**
 * Writing the paid order, which happens exactly once (spec 0007).
 *
 * A row is born here and nowhere else. The two payment signals — the browser's
 * verified return and the signed webhook — can arrive, and they can arrive
 * together, so this is the single place either one lands. The gateway order id
 * is unique in the collection, which is the whole guard: two racers both try to
 * insert, one wins, and the loser reads the winner's row and sends no mail.
 *
 * An order row therefore means one completed payment. There is no pending state
 * to upkeep and abandoned checkouts leave nothing behind.
 */
export type RecordOrderResult = {
  order: Order | null
  recorded: boolean
}

const findByGatewayOrder = async (
  payload: Payload,
  gatewayOrderId: string,
): Promise<Order | null> => {
  const found = await payload.find({
    collection: 'orders',
    depth: 0,
    limit: 1,
    overrideAccess: true,
    where: { gatewayOrderId: { equals: gatewayOrderId } },
  })

  return (found.docs[0] as Order | undefined) ?? null
}

/**
 * Lowers stock for a paid order that was just written. Payment is already in,
 * so a shortfall never refuses the order: what stock covers is taken and
 * recorded (`stockTakenItems`), the rest is noted on the order for staff
 * (`stockShort`), and nothing here throws.
 */
const lowerPaidOrderStock = async (payload: Payload, order: Order, intent: OrderIntent): Promise<Order> => {
  let short: StockNeed[]
  let taken: StockNeed[]

  try {
    const needs = await orderStockNeeds(payload, intent.items)
    if (needs.length === 0) return order
    ;({ short, taken } = await takeStock(payload, needs))
  } catch (error) {
    payload.logger.error({ err: errorMessage(error), msg: 'order_stock_lower_failed', order: order.id })
    return order
  }

  const shortLines = short.map((need) => ({ product: need.productId, qty: need.qty, size: need.sizeLabel }))

  if (short.length > 0) {
    payload.logger.warn({ msg: 'order_stock_short', order: order.id, short: shortLines })
  }

  if (taken.length === 0 && short.length === 0) return order

  const data = {
    ...(taken.length > 0 ? { stockTakenItems: stockTakenItems(taken) } : {}),
    ...(short.length > 0 ? { stockShort: true, stockShortNote: stockShortNote(short) } : {}),
  }

  // The stock has moved; the flag must land or staff never hear of the
  // shortage and a cancel cannot return what was taken. One retry, then log.
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      return (await payload.update({
        collection: 'orders',
        data,
        depth: 0,
        id: order.id,
        overrideAccess: true,
      })) as Order
    } catch (error) {
      if (attempt === 2) {
        payload.logger.error({
          err: errorMessage(error),
          msg: 'order_stock_flag_failed',
          order: order.id,
          short: shortLines,
          taken: stockTakenItems(taken),
        })
      }
    }
  }

  return order
}

export type RecordOrderOptions = {
  /**
   * Hands the order emails to the caller to send later instead of waiting for
   * them. The webhook uses it to answer Razorpay first: a reply slower than
   * five seconds counts as a failed delivery and is sent again.
   */
  deferMail?: (send: () => Promise<void>) => void
}

export const recordPaidOrder = async (
  payload: Payload,
  input: {
    gatewayOrderId: string
    intent: OrderIntent
    /** What Razorpay sent about the payment; only the values it sent. */
    payment?: OrderPaymentDetails
    paymentId: string
    signature: null | string
  },
  options: RecordOrderOptions = {},
): Promise<RecordOrderResult> => {
  const already = await findByGatewayOrder(payload, input.gatewayOrderId)

  if (already) {
    await deleteCheckoutIntent(payload, input.intent.id, input.gatewayOrderId)
    return { order: already, recorded: false }
  }

  let order: Order

  try {
    order = (await payload.create({
      collection: 'orders',
      data: {
        customer: Number(input.intent.customerId),
        delivery: input.intent.delivery,
        gatewayOrderId: input.gatewayOrderId,
        gatewayPaymentId: input.paymentId,
        ...(input.signature ? { gatewaySignature: input.signature } : {}),
        items: input.intent.items,
        paidAt: new Date().toISOString(),
        paymentState: 'paid',
        paymentType: 'online',
        ...(input.payment && Object.keys(input.payment).length > 0 ? { payment: input.payment } : {}),
        subtotal: input.intent.total,
        total: input.intent.total,
      },
      depth: 0,
      overrideAccess: true,
    })) as Order
  } catch (error) {
    // The unique gateway order id refused the second insert. The other signal
    // won the race; its row is the truth and it already sent the mails.
    const raced = await findByGatewayOrder(payload, input.gatewayOrderId)

    if (raced) {
      await deleteCheckoutIntent(payload, input.intent.id, input.gatewayOrderId)
      return { order: raced, recorded: false }
    }

    throw error
  }

  // Only the signal that wrote the row lowers stock, so a repeat never takes twice.
  order = await lowerPaidOrderStock(payload, order, input.intent)

  await deleteCheckoutIntent(payload, input.intent.id, input.gatewayOrderId)

  const send = async (): Promise<void> => {
    try {
      await sendOrderMails(payload, order)
    } catch (error) {
      // sendOrderMails already swallows its own failures; this catch is the belt
      // to that braces. A mail problem must never undo a paid order.
      payload.logger.error({
        err: errorMessage(error),
        msg: 'order_mail_send_failed',
        order: order.id,
      })
    }
  }

  if (options.deferMail) options.deferMail(send)
  else await send()

  return { order, recorded: true }
}
