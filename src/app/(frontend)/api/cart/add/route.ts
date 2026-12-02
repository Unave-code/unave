import configPromise from '@payload-config'
import { getPayload } from 'payload'

import {
  addCartLine,
  cartLineKey,
  addOneTimeCartLine,
  cartCookie,
  ONE_TIME_DURATION,
  readCartFromHeaders,
} from '@/utilities/cart'
import { cleanAddonIds, pickAddons } from '@/utilities/addons'
import { productDuration, productSize, productSizes } from '@/utilities/cartLines'
import { isProductSellable } from '@/utilities/combos'
import { comboStockLeft, isOutOfStock, itemStockLeft } from '@/utilities/stock'
import { isSameOriginRequest, safeReturnPath, seeOther } from '@/utilities/formPost'

/**
 * Adding one line to the cart (spec 0007, AC-2).
 *
 * A plain form post, so it works with JavaScript off: the card submits a product
 * slug and the chosen duration label, this route resolves both against the live
 * record, writes the identifiers into the cookie, and redirects back to the
 * shelf the customer was reading. A failed add, a full basket, a paused product
 * or a duration that left the menu each redirect with one plain notice, never
 * an error page. Buy Now continues to checkout when its line is already there.
 *
 * The product record decides whether a line may enter the basket; the browser
 * never sends a price or a day count. For a one-time product — sold without
 * durations — the form carries the reserved one-time duration and the route
 * adds through the quantity-aware adder, so adding what is already there bumps
 * the quantity instead of being refused as a duplicate. Buy Now uses the same
 * validation and cookie, then carries the visitor to checkout.
 */

export const dynamic = 'force-dynamic'

const back = (path: string, cookies: string[] = []): Response => seeOther(path, cookies)

const noticeBack = (reason: 'duplicate' | 'full' | 'quantity' | 'stock'): Response =>
  back(`/cart?notice=${reason}`)

export async function POST(request: Request): Promise<Response> {
  if (!isSameOriginRequest(request)) return back('/cart?notice=unknown')

  const form = await request.formData().catch(() => null)

  if (!form) return back('/cart?notice=unknown')

  const productSlug = String(form.get('product') ?? '')
    .trim()
    .slice(0, 120)
  const durationLabel = String(form.get('duration') ?? '')
    .trim()
    .slice(0, 80)
  const buyNow = form.get('buyNow') === 'true'
  // Buy now always continues to checkout, whichever form its button sits in.
  const returnPath = buyNow ? '/checkout' : (safeReturnPath(form.get('return')) ?? '/products')

  if (!productSlug || !durationLabel) return back('/cart?notice=unknown')

  const payload = await getPayload({ config: configPromise })
  const found = await payload.find({
    collection: 'products',
    depth: 1,
    limit: 1,
    where: { slug: { equals: productSlug } },
  })

  const product = found.docs[0]

  if (!product) return back('/cart?notice=unknown')
  if (!isProductSellable(product)) {
    // A sold-out product is never called paused.
    return back(product.available === true && isOutOfStock(product) ? '/cart?notice=stock' : '/cart?notice=paused')
  }

  const cart = readCartFromHeaders(request.headers.get('cookie'))

  /* Ticked add-ons arrive as ids only, one "addon" field each. Every one must
     be offered on this product and available now, or nothing is added. */
  const wantedAddons = form.getAll('addon').map((value) => String(value).trim()).filter(Boolean)
  const addonIds = cleanAddonIds(wantedAddons)

  if (addonIds.length !== wantedAddons.length) return back('/cart?notice=changed')

  // A one-time product has no durations to choose: its line carries the
  // reserved duration label exactly, and the quantity carries the rest.
  if (product.type === 'one-time' || product.type === 'combo') {
    /* A product sold in sizes takes the chosen size's label as its line's
       duration; anything else takes the reserved one-time label. */
    const sized = product.type === 'one-time' && productSizes(product).length > 0
    const size = sized ? productSize(product, durationLabel) : null

    if (sized ? !size : durationLabel !== ONE_TIME_DURATION) {
      return back('/cart?notice=changed')
    }

    if (pickAddons(product, addonIds) === null) return back('/cart?notice=changed')

    // The product page's stepper may send a quantity; the card never does.
    let qty = Number.parseInt(String(form.get('qty') ?? '1'), 10)
    if (!Number.isFinite(qty)) qty = 1
    const lineLabel = size?.label ?? ONE_TIME_DURATION

    /* Counted stock caps what the line may reach: what is already in the cart
       for this same line plus this add stays within what is left. */
    const left =
      product.type === 'combo' ? comboStockLeft(product) : itemStockLeft(product, size?.label ?? null)
    let capped = false

    if (left !== null) {
      const key = cartLineKey({ addons: addonIds, duration: lineLabel, product: product.slug })
      const inCart = cart.find((line) => cartLineKey(line) === key)?.qty ?? 0
      const room = left - inCart

      if (room <= 0) return noticeBack('stock')
      if (qty > room) {
        qty = room
        capped = true
      }
    }

    const result = addOneTimeCartLine(cart, product.slug, qty, lineLabel, addonIds)

    if (!result.ok) {
      return buyNow && result.reason === 'quantity' ? back(returnPath) : noticeBack(result.reason)
    }

    return back(capped ? '/cart?notice=stock' : returnPath, [cartCookie(result.lines)])
  }

  // A meal plan prices by duration and takes no add-ons.
  if (addonIds.length > 0) return back('/cart?notice=changed')

  const duration = productDuration(product, durationLabel)

  if (!duration) return back('/cart?notice=changed')

  const result = addCartLine(cart, { duration: duration.label, product: product.slug })

  if (!result.ok) {
    return buyNow && result.reason === 'duplicate' ? back(returnPath) : noticeBack(result.reason)
  }

  return back(returnPath, [cartCookie(result.lines)])
}
