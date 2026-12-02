# Product Inventory Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Running stock counts on single items (and per size) that orders lower automatically, race-safe, with low/out-of-stock messages and a staff view.

**Architecture:** Stock lives on the product (`stock`) and on each size row (`sizes[].stock`), switched on by `trackStock`. A pure module turns cart/order lines into stock needs; a small store module applies them with one conditional SQL UPDATE per row (`… WHERE stock >= qty RETURNING`), the pattern `transitionCashOrder` already uses. Checkout checks before payment; order writers decrement after; cash cancel restores.

**Tech Stack:** Payload 3.92 (`@payloadcms/db-postgres`, Drizzle `sql`), Next.js (read `node_modules/next/dist/docs/` before touching routes or caching), Vitest, React.

**Spec:** `docs/superpowers/specs/2026-12-02-product-inventory-design.md`

## Global Constraints

- Untracked products (`trackStock` off) behave exactly as today. Stock never goes negative.
- A paid online order is always written, even when stock ran out mid-payment.
- Meal plans (`type === 'plan'`, even with components) and add-ons are never stock-checked or decremented.
- Every SQL stock change calls `revalidateTag('products', 'max')` (raw SQL skips `revalidateProducts`).
- Schema changes: hand-written `IF NOT EXISTS`-guarded migration in `src/migrations`, registered in `src/migrations/index.ts`, plus regenerated `src/payload-types.ts` (`pnpm payload generate:types`) committed with it.
- Copy: "N in stock", "Only N left" (1 ≤ N < threshold), "Out of stock". Threshold default 5. Warning text uses `text-warning`, never `--gold-400` text.
- Sizes are matched by label, case-insensitive (`productSize` in `src/utilities/cartLines.ts`).
- Integration tests that touch the database run only with `TEST_DATABASE_URL` set; database-free suites run always. Commit only this feature's files: the tree carries unrelated edits (header, security headers, package.json).

## Review Focus

1. Two customers buying the last unit at the same moment → exactly one decrement succeeds (Task 4 race test).
2. Same online payment confirmed twice (browser return + webhook) → stock lowered once (Task 6: decrement only when `recorded: true`).
3. Staff saves a price change while orders sold units → stock not reset (Task 3).
4. Cash order submitted twice with one `cashKey` → stock lowered once (Task 6).
5. Sized item inside a combo with no size picked → combo still sells, item counted as untracked (Task 2).

---

### Task 1: Schema — tracking switch, size stock, combo size, threshold, order flag

**Files:**
- Modify: `src/collections/Products/fields/sidebarFields.ts` (add `trackStock`; make `stock` conditional on `trackStock && !soldBySize`)
- Modify: `src/collections/Products/fields/pricingTab.ts` (sizes row: `stock`; components row: `size`)
- Modify: `src/globals/ProductPage/config.ts` (`lowStockAt`)
- Modify: `src/collections/Orders/index.ts` (`stockShort`, `stockShortNote`)
- Create: `src/collections/Products/fields/stockValidation.ts`
- Create: `src/migrations/20261202_100000_product_inventory.ts`; Modify `src/migrations/index.ts`
- Test: `tests/int/stock-fields.int.spec.ts`

**Interfaces:**
- Produces fields: `Product.trackStock?: boolean|null`, `Product.stock?: number|null`, `Product.sizes[].stock?: number|null`, `Product.sizes[].stockBaseline`, `Product.stockBaseline` (hidden, used by Task 3), `Product.components[].size?: string|null`, `ProductPage.lowStockAt: number` (default 5, min 1), `Order.stockShort?: boolean|null` (staff-editable checkbox, label "Needs attention", default false, indexed), `Order.stockShortNote?: string|null` (read-only textarea).
- Produces: `validateTrackedStock(value, { siblingData, data }) => true | string` and `validateComboSize(value, { siblingData, req }) => Promise<true | string>` in `stockValidation.ts`.

- [ ] **Step 1: Write failing tests** in `tests/int/stock-fields.int.spec.ts` (database-free, call validators directly):
  - `validateTrackedStock(undefined, {data:{trackStock:true, type:'one-time'}})` → `'Enter how many are in stock (0 or more).'`
  - `validateTrackedStock(3.5, …tracked)` → `'Enter a whole number.'`; `(-1)` → `'Stock cannot be below 0.'`; `(0)` → `true`
  - `validateTrackedStock(undefined, {data:{trackStock:false}})` → `true`
  - `validateComboSize(undefined, …)` where the chosen product has sizes → `'Choose which size this combo uses.'`; a label not among its sizes → `'Choose one of this product’s sizes.'`; product without sizes and empty value → `true`
- [ ] **Step 2:** `pnpm exec vitest run tests/int/stock-fields.int.spec.ts --config ./vitest.config.mts` → FAIL (module not found)
- [ ] **Step 3: Implement** the validators and fields. Product-level `stock` uses `validateTrackedStock` when `trackStock` on and product not sold by size; each size row's `stock` uses it when the parent `trackStock` is on (read from `data`). `trackStock` shows only for single items (`isSingleItem`). Combo `size` is a text field with a select-like custom component optional — a plain text field validated against the chosen product's size labels is acceptable. Admin descriptions in plain words. Migration (`IF NOT EXISTS`): `products.track_stock boolean DEFAULT false`, `products.stock_baseline numeric`, `products_sizes.stock numeric`, `products_sizes.stock_baseline numeric`, `products_components.size varchar`, `product_page.low_stock_at numeric DEFAULT 5`, `orders.stock_short boolean DEFAULT false` + index, `orders.stock_short_note varchar`; then `UPDATE products SET track_stock = true WHERE stock IS NOT NULL AND id NOT IN (SELECT _parent_id FROM products_sizes)`. Check real table names against a `pnpm payload migrate:create --skip-empty` dry run or existing migrations before writing. Note: `20261202_090000_product_stock.ts` (adds `products.stock`) is uncommitted from the earlier step; keep it and commit it here.
- [ ] **Step 4:** tests PASS; `pnpm payload generate:types` exits 0; `pnpm exec tsc --noEmit -p .` exits 0.
- [ ] **Step 5: Commit** fields, validators, both migrations, index, `payload-types.ts`, test.

### Task 2: Stock rules (pure)

**Files:**
- Modify: `src/utilities/stock.ts` (replace the simple version)
- Modify: `src/utilities/combos.ts` (`isProductSellable`)
- Test: `tests/int/stock.int.spec.ts` (replace)

**Interfaces:**
- Consumes: Task 1 fields.
- Produces (all pure, no Payload calls):
  - `DEFAULT_LOW_STOCK_AT = 5`
  - `itemStockLeft(product: Product, sizeLabel?: null|string): null|number` — `null` = untracked (trackStock off, plan, combo, or sized product asked without a size). For a sized product returns that size's stock.
  - `stockMessage(left: null|number, lowAt: number): null|string`
  - `isLowStock(left: null|number, lowAt: number): boolean`
  - `allSizesOut(product: Product): boolean`
  - `comboStockLeft(combo: Product): null|number` — min over component items' `itemStockLeft(item, row.size)` (populated depth ≥1), `null` if none tracked; a sized item whose row has no `size` counts as untracked.
  - `type StockNeed = { productId: number; sizeLabel: null|string; qty: number; title: string }`
  - `stockNeeds(lines: { productId: null|number; type: 'combo'|'one-time'|'plan'; qty: number; size?: null|string; components?: { productId: number; size?: null|string; productTitle: string }[]; productTitle: string }[], products: Map<number, Product>): StockNeed[]` — one need per tracked item/size, combo lines expanded to their items, same item+size summed across lines, plan lines and untracked items skipped.

- [ ] **Step 1: Write failing tests:** messages at 12/5/4/1/0/null with lowAt 5 → `'12 in stock'`, `'5 in stock'`, `'Only 4 left'`, `'Only 1 left'`, `'Out of stock'`, `null`; untracked product with `stock: 0` is sellable; tracked unsized at 0 not sellable; sized product sellable while any size > 0, not when all 0; combo with one tracked item at 0 not sellable; combo whose sized item has no `size` on its row stays sellable; plan with components at 0 stays sellable; `stockNeeds` for [item A ×2, combo{A, B(500 g)} ×1] → `[{A,null,3},{B,'500 g',1}]`; plan line → `[]`.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** implement; `isProductSellable` = available && not plan-blocked && existing combo check && (`type==='plan'` || (single: `itemStockLeft !== 0` unsized / `!allSizesOut` sized) || (combo: `comboStockLeft !== 0`)).
- [ ] **Step 4:** run this suite plus `combos`, `product-card`, `product-detail`, `product-sizes`, `cart-add` suites → PASS (update call sites of the old `stockMessage(product)` signature in `ProductCard.tsx` / `ProductDetail/index.tsx` to compile; display polish is Task 7).
- [ ] **Step 5: Commit.**

### Task 3: Saves never overwrite sales

**Files:**
- Create: `src/collections/Products/hooks/preserveStock.ts`
- Modify: `src/collections/Products/index.ts` (register hooks)
- Test: `tests/int/preserve-stock.int.spec.ts` (database-free: call hooks with fake args)

**Interfaces:**
- Produces: `stockBaselineAfterRead: CollectionAfterReadHook<Product>` (copies `stock` → `stockBaseline`, each `sizes[i].stock` → `sizes[i].stockBaseline`) and `preserveStockBeforeChange: CollectionBeforeChangeHook<Product>` (on update: when incoming `stock === stockBaseline`, set `stock = originalDoc.stock`; per size row matched by row `id`; rows without a matching original keep incoming).

- [ ] **Step 1: Failing tests:** original stock 7, incoming {stock:10, stockBaseline:10} → saved 7; incoming {stock:15, stockBaseline:10} → 15; size row id 'a' original 2, incoming {stock:5, stockBaseline:5} → 2; create operation → incoming kept.
- [ ] **Step 2:** run → FAIL. **Step 3:** implement. **Step 4:** PASS. **Step 5: Commit.**

### Task 4: Stock store (SQL)

**Files:**
- Create: `src/collections/Products/stockStore.ts`
- Test: `tests/int/stock-store.int.spec.ts` (database; skip unless `TEST_DATABASE_URL`)

**Interfaces:**
- Consumes: `StockNeed` (Task 2).
- Produces:
  - `takeStock(payload: Payload, needs: StockNeed[], opts?: { db?: Drizzle }): Promise<{ short: StockNeed[] }>` — each need one conditional UPDATE on `products.stock` or `products_sizes.stock` (size row matched by `_parent_id` + `lower(label)`), `WHERE … AND stock >= qty`; a need whose UPDATE returns no row goes to `short` and is not applied. Revalidates once.
  - `takeAllOrNothing(payload, needs, db): Promise<{ ok: true } | { ok: false; short: StockNeed[] }>` — inside a transaction: any short → throw to roll back.
  - `returnStock(payload: Payload, needs: StockNeed[], opts?): Promise<void>` — `stock = stock + qty` on tracked rows only.
  - `checkStock(payload: Payload, needs: StockNeed[]): Promise<{ need: StockNeed; left: number }[]>` — read-only, returns needs asking more than is left.
- Use the Drizzle handle as `cashActions.ts` does; for the transaction use `payload.db.beginTransaction/commitTransaction/rollbackTransaction` with `req.transactionID`, or Drizzle `transaction` — pick one that also covers the order insert in Task 6.

- [ ] **Step 1: Failing tests:** stock 3, take 2 → 1; take 5 of 1 → short, stock still 1; size '500 g' 4 take 1 → 3, other size unchanged; untracked product → no change, not short; **race:** stock 1, `Promise.all([take 1, take 1])` → exactly one short, final 0; returnStock 2 → 3.
- [ ] **Step 2:** `TEST_DATABASE_URL=… pnpm exec vitest run tests/int/stock-store.int.spec.ts` → FAIL. **Step 3:** implement. **Step 4:** PASS. **Step 5: Commit.**

### Task 5: Check stock before payment and in the cart

**Files:**
- Modify: `src/collections/Orders/checkout.ts` (`prepareCheckout`; new copy const `STOCK_SHORT`)
- Modify: `src/app/(frontend)/api/cart/add/route.ts`
- Modify: `src/utilities/cartLines.ts` (`ResolvedCartLine.stockLeft: null|number`; cap shown on cart page)
- Modify: `src/app/(frontend)/(site)/cart/page.tsx` (notice `stock`)
- Test: extend `tests/int/cart-add.int.spec.ts`, `tests/int/order-checkout.int.spec.ts`

**Interfaces:**
- Consumes: `stockNeeds`, `checkStock`, `itemStockLeft`.
- Produces: `STOCK_SHORT = (title: string, left: number) => left === 0 ? \`${title} is out of stock. Remove it to continue.\` : \`Only ${left} of ${title} left. Lower the quantity to continue.\``; `prepareCheckout` refuses with 422 `{ message, reason: 'stock-short' }`; cart add redirects `/cart?notice=stock` when the resulting quantity would exceed stock, capping the cookie quantity to what is left.

- [ ] **Step 1: Failing tests:** add qty 3 with 2 left → line qty 2, notice `stock`; checkout with line qty 3, 2 left → 422 reason `stock-short`, message `'Only 2 of <title> left. Lower the quantity to continue.'`; untracked → unchanged behaviour.
- [ ] **Step 2–4:** run → FAIL, implement, PASS. **Step 5: Commit.**

### Task 6: Orders lower and restore stock

**Files:**
- Modify: `src/collections/Orders/confirm.ts` (`recordPaidOrder`)
- Modify: `src/collections/Orders/cash.ts` (`recordCashOrder`, endpoint message)
- Modify: `src/collections/Orders/cashActions.ts` (`transitionCashOrder` cancel)
- Create: `src/collections/Orders/orderStock.ts`
- Test: `tests/int/order-stock.int.spec.ts` (database)

**Interfaces:**
- Consumes: Task 2, Task 4.
- Produces: `orderStockNeeds(payload: Payload, items: Order['items'] | OrderIntent['items']): Promise<StockNeed[]>` (loads products depth 1, size from line `durationLabel` for sized one-time lines, combo size from the product's component rows).
- Behaviour:
  - Online: after `payload.create` succeeds (`recorded: true` only), `takeStock`; if `short.length`, update order `stockShort: true`, `stockShortNote: '<title> ×<qty> (size)'` lines, log `order_stock_short`. Never throws because of stock.
  - Cash: `takeAllOrNothing` + order insert in one transaction; short → endpoint answers 422 `STOCK_SHORT` for the first short need, nothing written. The `cashKey` race loser rolls back its decrement.
  - Cancel: `returnStock` only when the conditional UPDATE changed the row.

- [ ] **Step 1: Failing tests:** online paid order of 2 from 5 → 3; same gateway order recorded twice → 3; online order of 2 with 1 left → order written, `stockShort` true, stock 1; cash order 2 from 5 → 3; cash 2 with 1 left → 422, no order, stock 1; two cash submits same key → stock lowered once; cancel cash order → stock back; cancel twice → back once.
- [ ] **Step 2–4:** FAIL, implement, PASS (also run `order-cash`, `order-cash-actions`, `order-create`, `razorpay-webhook` suites). **Step 5: Commit.**

### Task 7: Customer display

**Files:**
- Modify: `src/components/Store/ProductCard.tsx`, `src/components/Store/ProductDetail/index.tsx`, the size picker inside `src/components/Store/ProductDetail/BuyPanel.tsx` / `ProductPurchase.tsx`
- Modify: the pages that load products (pass `lowStockAt` from `findGlobal('product-page')`)
- Test: extend `tests/int/product-card.int.spec.tsx`, `tests/int/product-detail.int.spec.tsx`

**Interfaces:** Consumes Task 2. Components take `lowStockAt?: number` (default `DEFAULT_LOW_STOCK_AT`).

- [ ] **Step 1: Failing tests:** card for tracked item stock 3 shows `Only 3 left`; combo whose item is at 0 shows `Out of stock` and no add button; sized card shows `Out of stock` only when every size is 0; product page size option at 0 is disabled with `aria-disabled` and label suffix `— out of stock`, selected size's message shown; `lowStockAt` 10 with stock 8 → `Only 8 left`.
- [ ] **Step 2–4:** FAIL, implement, PASS. **Step 5: Commit.**

### Task 8: Staff views

**Files:**
- Create: `src/components/Admin/StockCell/index.tsx`; Modify `src/collections/Products/index.ts` (`stock` field `admin.components.Cell`)
- Modify: `src/collections/Orders/index.ts` (`stockShort` in `defaultColumns`, list filter), order view notice via `admin.components` on the field or existing `OrderSummary`
- Modify: `src/components/Admin/ComboHealth` (flag combo rows holding a sized item without `size`: `'<title> has sizes — choose which size this combo uses.'`)
- Run: `pnpm payload generate:importmap`
- Test: `tests/int/stock-cell.int.spec.tsx`, extend `tests/int/combos.int.spec.ts` (`comboProblems`)

- [ ] **Step 1: Failing tests:** StockCell for untracked → `—`; 12 → `12`; 3 → `3` + badge `Low`; 0 → badge `Out of stock`; sized → total + `Low` if any size low; `comboProblems` includes the size message.
- [ ] **Step 2–4:** FAIL, implement, PASS; `pnpm exec tsc --noEmit -p .` and `pnpm exec eslint src` clean. **Step 5: Commit.**

### Final verification

- [ ] All database-free int suites: `pnpm exec vitest run tests/int --config ./vitest.config.mts` (database suites with `TEST_DATABASE_URL` set).
- [ ] `pnpm build` succeeds.
- [ ] Manual: run dev, set a product to tracked/3, see "Only 3 left", buy 3 by cash, see Out of stock, cancel, see 3 again.
