# Product inventory — design

Date: 2026-12-02
Status: approved in conversation; builder check done (answers folded in below)

## Why

The kitchen runs out of things customers can still order. Staff want stock that
counts itself down with each sale, takes a product off sale at zero without anyone
flipping **Available**, nudges buyers with "Only N left", and shows staff what is
on hand.

## Goals

- A running stock count that staff and admins set by hand and orders lower automatically.
- No overselling between two customers racing for the last unit.
- Customers see "Only N left" when low and "Out of stock" at zero, and cannot add an
  out-of-stock product (or a combo containing one) to the cart.
- Staff see stock at a glance in the products list.

## Non-goals

- Stock history / audit log, low-stock emails, a low-stock report page.
- Stock for meal plans.
- A refund state on orders (none exists today).
- Holding stock while a customer is in the cart or mid-payment.

## Anti-goals

- Products that do not opt in must behave exactly as today.
- A paid online order must never be lost or refused because stock ran out mid-payment.
- Stock must never go negative.

## Constraints

- Payload 3 on Postgres (`@payloadcms/db-postgres`). Schema changes need a hand-written,
  `IF NOT EXISTS`-guarded migration in `src/migrations` and a regenerated
  `src/payload-types.ts` committed with it.
- Products access: `isStaff` (admin or staff role) already creates/updates products, so
  both can edit stock. No access change.
- Design system (`docs/design/design.md`): no `--gold-400` text on light backgrounds;
  warning copy uses the existing `text-warning` token.

## Approaches considered

- **A. Stock on the product, lowered by one conditional SQL UPDATE (chosen).**
  `UPDATE … SET stock = stock - qty WHERE id = … AND stock >= qty RETURNING …`, the
  same pattern `transitionCashOrder` already uses. Race-safe, close to how the site works.
- **B. Read-modify-write through `payload.update`.** Simpler, but two concurrent orders can
  both read "1 left" and oversell. Rejected: defeats the main goal.
- **C. Stock-movement ledger collection, stock = sum.** Gives history the user did not ask
  for; heavier and slower in the list view. Rejected; history can be layered on A later.

## Decisions (made with the user)

### Data

- Product gains `trackStock` (checkbox, default off) in the sidebar.
- When `trackStock` is on:
  - A single item **without sizes** uses `stock` (integer ≥ 0, sidebar). This field
    already exists from the earlier simple version and is kept.
  - A single item **with sizes** gets a `stock` integer on each size row; the product-level
    `stock` is hidden and ignored.
- Combos and meal plans have no stock of their own. A combo's availability comes from its
  items (below). The `trackStock` switch is shown only for single items.
- **Sized items inside combos (user decision):** each combo `components` row gains a
  `size` choice (the size label, required when the chosen item has sizes, limited to that
  item's sizes). The combo uses and lowers that size's stock. Existing combo rows holding a
  sized item have no size yet: they count as untracked for that item until staff pick one,
  and the combo-health panel flags them.
- **Empty stock while tracking is on (my call):** not allowed. With `trackStock` on, the
  item's `stock` (or every size row's `stock`) is required, 0 or more. The migration only
  turns tracking on for products without sizes that already have a number.
- **Meal plans with combo items (my call):** not affected by stock. Anything whose kind is
  `plan` skips the stock check and the decrement, even if it has components.
- **Add-ons:** not counted.
- **Staff saves never overwrite sales (user decision):** saving a product only changes a
  stock number if staff actually changed that number in the form. Builder's suggested
  mechanism: an `afterRead` hook copies each stock value into a hidden baseline field; a
  `beforeChange` hook keeps the database value (`originalDoc`) for any stock whose
  incoming value equals its baseline, and writes it only when it differs. Same for each
  size row (matched by row id).
- Existing products: `trackStock` defaults to false, so nothing changes until staff opt in.
  Products that already have a `stock` number from the simple version: the migration sets
  `track_stock = true` where `stock IS NOT NULL`, so they keep working as before.
- Low-stock threshold: one site-wide number, default 5 ("Only N left" when 1 ≤ stock < 5),
  stored on the existing `product-page` global (`src/globals/ProductPage/config.ts`),
  replacing the hard-coded `LOW_STOCK_AT` in `src/utilities/stock.ts`.

### Availability (what can be sold)

- A tracked item (or size) at 0 cannot be added to the cart and shows "Out of stock".
- A combo is out of stock when any of its tracked items is at 0.
- `isProductSellable` (`src/utilities/combos.ts`) already refuses `stock === 0`; it must
  respect `trackStock` and, for combos, look at component items. Per-size availability
  is checked where the size is chosen and where the cart line is resolved.

### When stock goes down

- In `recordPaidOrder` (`src/collections/Orders/confirm.ts`) after the order row is
  written (only when `recorded: true`, so the duplicate-signal path never decrements twice),
  and in `recordCashOrder` (`src/collections/Orders/cash.ts`) likewise.
- Each order line lowers its item's (or size's) stock by `qty`. A combo line lowers each
  component item by `qty` (× the component's own count if a combo can hold the same item
  more than once — builder to confirm from the `components` shape).
- Every decrement is one conditional UPDATE that only succeeds when enough is left. Raw SQL
  skips the products `afterChange` hook, so every SQL stock change also calls
  `revalidateTag('products')` (as `revalidateProducts` does) so cached pages update.
- Sizes are matched by label: cart and order lines carry the size label in
  `durationLabel`, and labels are unique per product (case-insensitive).
- Combo items cannot repeat (validation refuses it), so a combo line lowers each item by `qty`.
- **Cash orders:** the stock check and decrement happen before the order is written; if any
  line is short, the order is refused with a clear message and nothing is written.
  Two racing submits with the same `cashKey` must not both decrement: wrap decrement +
  insert in one transaction, or put the stock back when the insert loses the race.
- **Online orders:** payment has already succeeded, so the order is always written. If a
  decrement finds too little left, that line's stock is not lowered (never negative) and the
  order is flagged `stockShort = true` with the short lines noted, shown to staff as
  **Needs attention** (list column/filter + a notice on the order view). Staff refund or
  substitute by hand, then untick it (my call: the flag is editable by staff, so the filter
  shows only open cases).

### Checks before payment

- `prepareCheckout` (`src/collections/Orders/checkout.ts`) checks stock for every line.
  If a line asks for more than is left, checkout is refused with a message naming the item
  and how many are left; the cart page caps that line's quantity to what is left (0 removes
  it) and tells the customer. The same check runs in the add-to-cart route
  (`src/app/(frontend)/api/cart/add/route.ts`) so the cart cannot exceed stock.

### What puts stock back

- Cancelling a cash order (`transitionCashOrder` → 'cancelled') returns exactly what the order
  recorded taking (`orders.stockTakenItems`, written when stock was lowered), only when the
  conditional UPDATE actually moved the order (no double restore). Orders placed before this
  feature recorded nothing and return nothing.
- Refunds: no refund state exists; staff add stock back by hand.
- Staff can edit any stock number at any time.

### Customer-facing display

- Product card and product page (already built): "N in stock", "Only N left" below the
  threshold, "Out of stock" at 0, nothing when untracked. For sized items the product page
  shows the selected size's stock and greys out sold-out sizes; the card shows "Out of stock"
  only when every size is at 0.

### Staff view

- Products list: Stock column with a Low / Out of stock badge (custom cell). For sized items
  the cell shows the total and a badge if any size is low or out.

## Left to the builder

- Transaction vs compensate for the cash path (above).
- Copy for the checkout / cart messages, following the design-doc copy rules.
- Tests: unit tests for availability and messages; integration tests for decrement, the race
  (two concurrent decrements on stock 1), cash cancel restore, and the online shortfall flag.
  Integration tests that need a database run only with `TEST_DATABASE_URL` set.
