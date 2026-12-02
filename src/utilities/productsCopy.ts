/**
 * The words on `/products` (spec 0007).
 *
 * The kitchen sells meal products on the site again: pick a product, choose how
 * long it runs, pay once. Browsing needs no account, and the page says so,
 * because the promise that nobody must sign in just to look around is one the
 * site keeps everywhere except at checkout.
 */

import { WHATSAPP_CTA_LABEL } from '@/utilities/whatsapp'

/** Primary query: "buy food products online Chennai" (docs/seo/keyword-map.md). The layout adds "| UNAVE". */
export const PRODUCTS_PAGE_TITLE = 'Buy Food Products Online in Chennai'
export const PRODUCTS_PAGE_DESCRIPTION =
  'Buy fresh, home-style food online in Chennai: ready-to-eat meals, ready-to-cook food and fresh produce from the UNAVE kitchen, delivered to your door. Pay once.'

export const PRODUCTS_HERO_EYEBROW = 'Food products online in Chennai'
export const PRODUCTS_HERO_HEADLINE = 'Plan your week,'
export const PRODUCTS_HERO_HEADLINE_ACCENT = 'skip the daily question'
export const PRODUCTS_HERO_SUB =
  'Buy UNAVE food online in Chennai: ready-to-eat meals, ready-to-cook food and fresh produce, all from our own kitchen. Add a single item or a weekly plan to your cart and pay once for the whole basket. No account needed to look around.'

export const PRODUCTS_CTA_BROWSE = 'Browse the products'

/**
 * The words on a search of the shelf (`/products?q=`), which opens like a
 * category page: the query is the headline and the lead line says how many
 * products it found.
 */
export const SEARCH_CRUMB = 'Search'
export const SEARCH_HERO_EYEBROW = 'Search results'
export const SEARCH_HERO_HEADLINE = 'Results for'
export const SEARCH_CTA_BROWSE = 'Browse the results'
export const SEARCH_MEAL_PLANS_HEADING = 'Meal plans that match'
export const SEARCH_ARTICLES_HEADING = 'From the blog and pages'
export const SEARCH_KIND_LABEL = { mealPlan: 'Meal plan', page: 'Page', post: 'Blog post' } as const
export const SEARCH_OTHER_SHELVES = 'Not quite what you need? Browse a whole shelf:'

/** "Search results for “podi”"; the layout adds "| UNAVE". */
export const searchPageTitle = (query: string): string => `Search results for “${query}”`

export const searchHeroSub = (query: string, total: number): string =>
  total === 0
    ? `Nothing on the shelves matches “${query}” yet. Try a shorter word, or browse a whole range below. Still stuck? Message us on WhatsApp and we will tell you what the kitchen has.`
    : `${total} product${total === 1 ? '' : 's'} match “${query}” by name or by what goes into ${total === 1 ? 'it' : 'them'}. Refine the search below; no account needed to look around.`
export const PRODUCTS_CTA_MESSAGE = WHATSAPP_CTA_LABEL

/**
 * The lead price line on a product card: a plan's cheapest duration price,
 * so a shopper comparing plans sees where they start. Composed as `From ₹1,200`.
 */
export const PRODUCTS_CARD_FROM = 'From'

/**
 * The label a one-time purchase carries wherever a plan shows a duration: on
 * the buy panel under the price, on a cart line, in an order row and in the
 * mails. It is display copy for the reserved `one-time` value, which no staff
 * member ever types.
 */
export const PRODUCT_ONE_TIME_LABEL = 'One-time purchase'

/** What each kind of product is called on its card and its page. */
export const PRODUCT_KIND_LABEL = {
  combo: 'Meal combo',
  'one-time': PRODUCT_ONE_TIME_LABEL,
  plan: 'Meal plan',
} as const

export const PRODUCT_CHOOSE_PLAN = 'Choose plan'
export const PRODUCT_CHOOSE_SIZE = 'Choose size'
export const PRODUCT_START_DATE_NOTE =
  'No start date to pick: after you order, our team calls you to confirm when your plan begins.'

export const PRODUCTS_GRID_HEADING = 'The products'

export const PRODUCTS_EMPTY_HEADING = 'No products are open right now'
export const PRODUCTS_EMPTY_BODY =
  'We are between menus. Message the kitchen and we will tell you what we can cook for you this week.'

/**
 * The words on the shelf's controls (design.md §6.19). One set serves
 * `/products` and every category page, so a filter never says one thing on the
 * catalogue and another on a shelf inside it.
 */
export const SHELF_FILTER_ALL = 'All'
export const SHELF_FILTER_CATEGORY = 'Category'
export const SHELF_FILTER_AUDIENCE = 'Audience'
export const SHELF_FILTER_KIND = 'Kind'

/** The three kinds of product, as the shelf's Kind filter offers them. */
export const PRODUCT_KIND_ORDER = ['plan', 'one-time', 'combo'] as const
export type ProductKindValue = (typeof PRODUCT_KIND_ORDER)[number]
export const PRODUCT_KIND_FILTER_LABEL: Record<ProductKindValue, string> = {
  combo: 'Combos',
  'one-time': 'Single items',
  plan: 'Meal plans',
}

export const SHELF_SEARCH_LABEL = 'Search the shelf'
export const SHELF_SEARCH_PLACEHOLDER = 'Search by name or ingredient, for example "dal"'

export const SHELF_PRICE_LABEL = 'Price (₹)'
export const SHELF_PRICE_FROM = 'From'
export const SHELF_PRICE_TO = 'To'

export const SHELF_SORT_FIELD_LABEL = 'Sort by'
export const SHELF_APPLY = 'Apply'
export const SHELF_CLEAR = 'Clear all'

/** How many products are on the shelf, and where in them this page sits. */
export const shelfResultsLine = (from: number, to: number, total: number): string =>
  total === 1 ? '1 product' : `Showing ${from}–${to} of ${total} products`

/**
 * The empty state a shelf shows when the filters matched nothing. It is
 * distinct from `PRODUCTS_EMPTY_*` because the shelf is not empty: the customer
 * asked for something it does not have, and the way out is the filters.
 */
export const SHELF_EMPTY_HEADING = 'Nothing matches those filters'
export const SHELF_EMPTY_BODY =
  'Try a wider price range or a different section, or clear the filters and see the whole shelf.'

export const PRODUCTS_PAUSED_NOTE_TITLE = 'What "paused" means'
export const PRODUCTS_PAUSED_NOTE_BODY =
  'A paused product is still shown because it may come back, but it cannot be bought today. Message us if you were hoping to start with one of them.'

/** The questions under the shelf. Facts only, the same ones the site states elsewhere. */
export const PRODUCTS_FAQ_HEADING = 'Questions about ordering'
export const PRODUCTS_FAQ = [
  {
    question: 'What can I buy from UNAVE?',
    answer:
      'Ready-to-eat home-style meals cooked fresh each morning, ready-to-cook food with the vegetables cut and the masalas measured, and fresh produce chosen for the week.',
  },
  {
    question: 'Do I need an account to look around?',
    answer: 'No. You can browse every product and message the kitchen without an account.',
  },
  {
    question: 'How do I order?',
    answer:
      'Add products to your cart, choosing a duration for a meal plan. At checkout you sign in, so the kitchen knows who ordered and where to deliver.',
  },
  {
    question: 'When do deliveries begin?',
    answer:
      'The kitchen sees your order right away and messages you about when deliveries begin.',
  },
]
