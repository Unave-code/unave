/**
 * The words on `/checkout` (spec 0007).
 */

export const CHECKOUT_PAGE_TITLE = 'Check out'
export const CHECKOUT_PAGE_HEADING = 'Check out'
export const CHECKOUT_PAGE_INTRO =
  'Confirm where the meals go, then pay once for everything in your cart. The kitchen takes it from there.'

export const CHECKOUT_DELIVERY_HEADING = 'Where the meals go'
export const CHECKOUT_DELIVERY_INTRO =
  'These details come from your account. Change them here for this order only; your saved profile stays as it was.'

export const CHECKOUT_NAME_LABEL = 'Name'
export const CHECKOUT_PHONE_LABEL = 'Phone number'
export const CHECKOUT_ADDRESS_LABEL = 'Address line 1'
export const CHECKOUT_ADDRESS_OPTIONAL_LABEL = 'Address line 2 (optional)'
export const CHECKOUT_CITY_LABEL = 'City'
export const CHECKOUT_STATE_LABEL = 'State'
export const CHECKOUT_PINCODE_LABEL = 'Pincode'
export const CHECKOUT_NOTE_LABEL = 'Note for the kitchen (optional)'
export const CHECKOUT_NOTE_PLACEHOLDER =
  'Anything the kitchen should know: a gate code, a delivery day that does not suit, anything at all.'

export const CHECKOUT_PAY_CTA = 'Pay for the order'
export const CHECKOUT_PAY_PENDING = 'Opening the payment window'

export const CHECKOUT_PAY_BY_LEGEND = 'How would you like to pay?'
export const CHECKOUT_PAY_ONLINE_LABEL = 'Pay online'
export const CHECKOUT_PAY_ONLINE_HINT = 'UPI, card or net banking, in a secure Razorpay window.'
export const CHECKOUT_PAY_CASH_LABEL = 'Cash on delivery'
export const CHECKOUT_PAY_CASH_HINT = 'Pay the delivery person when the first meals arrive.'
export const checkoutCashNote = (total: string): string => `Pay ${total} in cash at your first delivery.`
export const CHECKOUT_PLACE_CTA = 'Place order'
export const CHECKOUT_PLACE_PENDING = 'Placing your order'
export const CHECKOUT_CASH_FAILED_MESSAGE = 'Your order could not be placed. Please try again in a moment.'

export const CHECKOUT_CLOSED_MESSAGE =
  'The payment window closed before the payment finished. Nothing has been charged. Press the button to try again.'

export const CHECKOUT_CONFIRMING_MESSAGE =
  'The payment went through but we could not confirm it here. It usually settles within a few minutes; check your account page shortly, and message the kitchen if the amount left your bank.'

export const CHECKOUT_FAILED_MESSAGE =
  'The payment could not be started. Please try again in a moment.'

export const CHECKOUT_SCRIPT_FAILED_MESSAGE =
  'The payment window did not open. Check your connection or any content blocker, then try again.'

export const CHECKOUT_EMPTY_HEADING = 'Your cart is empty'
export const CHECKOUT_EMPTY_BODY =
  'There is nothing to pay for yet. Add a product and a duration from the products page, then come back here.'
export const CHECKOUT_EMPTY_CTA = 'Browse the products'

export const CHECKOUT_STALE_HEADING = 'One line needs a change'
export const CHECKOUT_STALE_BODY =
  'A product in your cart has changed or left the menu, so payment is on hold. Review the cart, remove the marked line, and come back.'
export const CHECKOUT_STALE_CTA = 'Review your cart'

export const CHECKOUT_SUMMARY_HEADING = 'Your order'
export const CHECKOUT_SUMMARY_TOTAL = 'To pay'
export const CHECKOUT_DELIVERY_NOTE_HEADING = 'Delivery note'
