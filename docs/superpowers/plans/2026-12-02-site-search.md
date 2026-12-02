# Site Search Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Typo-tolerant, site-wide search with live suggestions under the header box.

**Architecture:** A MiniSearch index built in memory from Payload records (products, meal plans, posts, pages). The records are fetched through `unstable_cache` under the `site-search` tag, which the collections' existing revalidate hooks clear. The MiniSearch instance is memoised per process for each cached snapshot. One route handler serves suggestions; the products shelf asks the index for ranked product ids when `q` is set.

**Tech Stack:** Next 16.3.3 (`unstable_cache` is the repo's pattern; keep it), Payload 3.92.1 local API, `minisearch`, `@payloadcms/richtext-lexical/plaintext` (`convertLexicalToPlaintext`), Vitest 4 + Testing Library (jsdom), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-02-site-search-design.md`

## Global Constraints
- Never run DB-backed int suites or e2e without `TEST_DATABASE_URL`; `.env` is production. All new unit tests mock `payload` like `tests/int/product-shelf.int.spec.tsx`.
- NEVER run `pnpm test:int` (the full suite) in this environment: without TEST_DATABASE_URL, vitest loads .env (PRODUCTION) and the DB-backed suites boot Payload against it. Run only the named spec files your task touches/creates, and only ones that mock `payload`/never call a real getPayload. Leave the full suite to CI.
- No schema change, so no migration and no `payload-types.ts` change.
- Query trimmed and capped at 80 chars (same as the shelf's `SEARCH_MAX_LENGTH`; export it and reuse it).
- Boosts: title ×4, points ×2, category/audience ×2, description ×1. Options: `fuzzy: 0.2`, `prefix: true`, `combineWith: 'AND'`.
- Unavailable products (`available: false`) are never indexed; the shelf already hides them.
- Only published posts/pages (`_status: 'published'`) are indexed.
- UI: WCAG 2.2 AA, ≥44px targets, `motion-reduce:` variants, no `gold-400` text on light, pill shapes.
- Header form keeps `action="/products" method="get" name="q"`, so it works without JS.
- Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus
1. **Empty, whitespace-only or one-letter query:** the endpoint returns empty groups with no error, and the dropdown stays closed. *(Task 2 test)*
2. **Punctuation and accents** ("idli/dosa", "Podi!", "ragi  dosa"): matches like the clean words and never throws. *(Task 1 test)*
3. **A query with `q` plus filters** (`?q=podi&category=ready-to-eat&sort=price-asc`): returns only matches inside the filters, the chosen sort wins over relevance, and pagination counts are correct. *(Task 3 test)*
4. **Stale suggestion responses:** if the customer types "po", then "podi", a slow "po" response must not overwrite "podi". *(Task 4 test)*
5. **Escape, Tab, or clicking outside** closes the dropdown, focus stays in the field, and Enter with no row highlighted submits the form. *(Task 4 test)*

---

### Task 1: Search index

**Files:**
- Create: `src/search/siteIndex.ts`
- Modify: `package.json` (add `minisearch`), `src/utilities/productShelf.ts` (export `SEARCH_MAX_LENGTH`)
- Test: `tests/int/site-search-index.int.spec.ts`

**Interfaces — Produces:**
```ts
export type SiteSearchKind = 'product' | 'mealPlan' | 'post' | 'page'
export interface SiteSearchDoc {
  id: string            // `${kind}:${dbId}` (unique across collections)
  dbId: number
  kind: SiteSearchKind
  title: string
  points: string        // joined with ' · '
  description: string   // plain text
  category: string      // human label (CATEGORY_LABEL) or ''
  audience: string      // audience title(s) or ''
  url: string           // productHref(slug) | `/meal-subscription/${slug}` | collectionHref('posts'|'pages', slug)
  image: null | string  // media url, from depth-1 upload
  priceLead: null | string // product: formatted fromPrice e.g. "₹249"; meal plan: null
}
export interface SiteSearchHit extends SiteSearchDoc { score: number }
export const SITE_SEARCH_TAG = 'site-search'
export const toSearchDocs(raw: { products: Product[]; mealPlans: MealPlan[]; posts: Post[]; pages: Page[] }): SiteSearchDoc[]
export const loadSearchDocs: () => Promise<SiteSearchDoc[]>   // unstable_cache(['site-search-docs'], { tags: [SITE_SEARCH_TAG, 'products'] })
export const searchDocs(docs: SiteSearchDoc[], q: string, opts?: { kinds?: SiteSearchKind[]; limit?: number }): SiteSearchHit[]
export const searchSite(q: string, opts?: { kinds?: SiteSearchKind[]; limit?: number }): Promise<SiteSearchHit[]>
```
`searchDocs` memoises the MiniSearch instance in a module `WeakMap<SiteSearchDoc[], MiniSearch>`. `searchSite` = `searchDocs(await loadSearchDocs(), q, opts)`. Queries shorter than 2 chars after trim return `[]`. Meal plan description = plan `description` (rich text or text: handle both) plus the week's `*Main` dish names, so "ragi dosa" finds a plan.

- [ ] **Step 1: `pnpm add minisearch`** and export `SEARCH_MAX_LENGTH` from productShelf.
- [ ] **Step 2: Write failing tests** (pure: build fixtures, call `toSearchDocs` then `searchDocs`; no Payload):
  - `finds a product with a typo`: "podii" → first hit title "Idli Podi".
  - `matches a prefix`: "pod" → includes "Idli Podi".
  - `matches the description and category`: a product whose description lexical holds "sugar free" is found by "sugar free"; "ready to eat" finds a product in that category.
  - `ranks a title match above a description-only match`: "ragi" → product titled "Ragi Malt" before a product mentioning ragi only in description.
  - `skips unavailable products`: an `available: false` product is never in hits.
  - `filters by kind`: `{ kinds: ['product'] }` returns no posts.
  - `ignores punctuation`: "Podi!" and "idli/podi" both return "Idli Podi"; "   " and "p" return `[]`.
  - `builds urls per kind`: product → `/products/idli-podi`, meal plan → `/meal-subscription/everyday`, post → `collectionHref('posts', slug)`.
- [ ] **Step 3:** `pnpm vitest run --config ./vitest.config.mts tests/int/site-search-index.int.spec.ts` → FAIL (module missing).
- [ ] **Step 4: Implement `src/search/siteIndex.ts`.** `loadSearchDocs` uses `getPayload` → four `find`s with `depth: 1, pagination: false`; products `where available equals true`; posts and pages `where _status equals published`; meal plans: all (check `MealPlans` access/visibility fields and mirror what `/meal-subscription` lists).
- [ ] **Step 5:** Re-run → PASS. `pnpm typecheck` clean.
- [ ] **Step 6: Commit** "Build an in-memory site search index".

### Task 2: Keep it fresh, and the suggestions endpoint

**Files:**
- Modify: `src/collections/Products/hooks/revalidateProducts.ts`, `src/collections/Products/stockStore.ts` (already tags `products`; the cache also carries that tag, so no change unless it is missing), `src/collections/MealPlans/index.ts` (`revalidate` + add an afterDelete), `src/collections/Posts/hooks/revalidatePost.ts`, `src/collections/Pages/hooks/revalidatePage.ts`: each also calls `revalidateTag(SITE_SEARCH_TAG, 'max')` inside its existing `!context.disableRevalidate` branch (wrap it in try/catch like `revalidateHero.ts` where the hook can run outside a Next request).
- Create: `src/app/(frontend)/api/site-search/route.ts`, `src/search/groupHits.ts`
- Test: `tests/int/site-search-endpoint.int.spec.ts`

**Interfaces:**
- Consumes: `searchSite`, `SiteSearchHit`, `SEARCH_MAX_LENGTH`.
- Produces:
```ts
// groupHits.ts
export interface SiteSearchGroups { products: SiteSearchHit[]; mealPlans: SiteSearchHit[]; articles: SiteSearchHit[] } // articles = post + page
export const groupHits(hits: SiteSearchHit[], perGroup: number): SiteSearchGroups
// route.ts
export async function GET(request: Request): Promise<Response>
// GET /api/site-search?q=&limit= → 200 { q: string, total: number, groups: SiteSearchGroups }
// limit: integer 1–10, default 6, applied as the total row budget (products get the most rows first, then meal plans, then articles)
```
Response `Cache-Control: public, max-age=30`. The `hits` sent to the client are trimmed to `{ id, kind, title, url, image, priceLead }`.

- [ ] **Step 1: Failing tests** (mock `@/search/siteIndex` `searchSite`):
  - `returns empty groups for a blank or one-letter q` (`?q=`, `?q=%20`, `?q=p`) → 200, `total: 0`, `searchSite` not called.
  - `caps q at 80 chars`: `searchSite` called with an 80-char string.
  - `clamps limit`: `limit=99` → 10 rows max; `limit=abc` → 6.
  - `groups hits`: posts and pages land in `articles`.
  - `groupHits` unit: products fill first within the budget.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement the route, `groupHits` and the hook additions.
- [ ] **Step 4:** Run → PASS; `pnpm typecheck`, `pnpm lint`.
- [ ] **Step 5: Commit** "Serve site search suggestions and refresh the index on save".

### Task 3: Shelf uses the index

**Files:**
- Modify: `src/utilities/productShelf.ts` (`shelfWhere`, `fetchProductShelf`), `src/app/(frontend)/(site)/products/page.tsx`, `src/utilities/productsCopy.ts` (section copy)
- Create: `src/components/Store/SearchMoreResults.tsx`
- Test: `tests/int/product-shelf.int.spec.tsx` (extend), `tests/int/products-page.int.spec.tsx` (extend)

**Interfaces:**
- Consumes: `searchSite(q, { kinds: ['product'], limit: 200 })`, `searchSite(q, { kinds: ['mealPlan','post','page'], limit: 6 })`, `groupHits`.
- Changes: `shelfWhere(state, fixedCategory?, subcategoryId?, matchedIds?: number[])`. When `state.q` is set, the `like` clause is replaced by `{ id: { in: matchedIds } }` (an empty array means no results: return 0 docs without querying).
- Relevance order: when `q` is set **and** `sort` is the default (`newest`), `fetchProductShelf` runs `find` with `pagination: false`, orders the docs by index rank, and slices `SHELF_PER_PAGE` itself (the same past-the-end step-back rule). An explicit sort uses the normal paginated `find`. `ShelfResult` shape unchanged.
- Produces: `<SearchMoreResults groups={Pick<SiteSearchGroups,'mealPlans'|'articles'>} />`: renders nothing when both are empty; otherwise one quiet section per non-empty group (h2 *Meal plans that match*, *From the blog and pages*), each a plain list of links (title plus a short kind label), every row ≥44px. No pill button (the page's one primary action is unchanged).

- [ ] **Step 1: Failing tests** in product-shelf (mock `@/search/siteIndex`):
  - `searches through the index`: `q=podii`, `searchSite` → ids [3,1] → `payloadFind` `where` contains `{ id: { in: [3,1] } }` and no `like`.
  - `orders by relevance on the default sort`: find returns [1,3] → result docs [3,1].
  - `keeps an explicit sort`: `sort=price-asc` → find called with `sort: ['fromPrice','-createdAt']` and `page`.
  - `keeps filters with q`: `q=podi&category=ready-to-eat` → where has both category and id-in.
  - `no index matches → empty without a query`: `payloadFind` not called for products.
  - products-page: `shows meal plan and article matches under the grid`, `renders no extra sections when none match`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. Update the stale comment in `shelfWhere`.
- [ ] **Step 4:** Run the named product-shelf and products-page specs (both mock Payload) → PASS; typecheck and lint. Never the full suite.
- [ ] **Step 5: Commit** "Search the shelf through the forgiving index".

### Task 4: Live suggestions in the header

**Files:**
- Create: `src/Header/SearchSuggest.tsx` (client)
- Modify: `src/Header/Component.client.tsx:272-296` (render `<SearchSuggest>` in place of the bare input; the form, icon and `/` shortcut stay)
- Test: `tests/int/search-suggest.int.spec.tsx`

**Interfaces:**
- Consumes: `GET /api/site-search?q=&limit=6` → `{ total, groups }`.
- Produces: `SearchSuggest({ inputRef, label }: { inputRef: React.RefObject<HTMLInputElement | null>; label: string })`, which renders the `<input name="q">` (same classes and attributes as today) and the listbox.

Behaviour (ARIA 1.2 combobox): the input gets `role="combobox"`, `aria-expanded`, `aria-controls`, `aria-activedescendant` and `aria-autocomplete="list"`. Fetch is debounced 150 ms, needs ≥2 chars, and uses an `AbortController` that cancels the previous request, so only the latest result is applied. The listbox is absolutely positioned under the form, white card, `shadow` token, `rounded-2xl`. Group headings are presentational (`role="presentation"`) with each group in a `role="group"` with `aria-label`. Option rows ≥44px show a 40px thumbnail (`/images/product-placeholder.jpg` fallback), the title, and `priceLead` in green-700. The last option is *See all results for “q”* → `/products?q=`. Keys: ↓/↑ move (wrapping), Enter on a highlighted option navigates with `router.push(url)`, Enter with none highlighted submits the form natively, Escape closes (a second Escape clears), Tab closes. Clicking outside closes. A live region announces "N suggestions" / "No matches". Under reduced motion there's no open animation. When nothing matches, the only option is "See all results".

- [ ] **Step 1: Failing tests** (mock `fetch`, `next/navigation`, `next/image`; use fake timers):
  - `stays closed under two characters`.
  - `shows grouped suggestions after typing`: "podi" → listbox with option "Idli Podi" and "See all results for “podi”".
  - `ignores a stale response`: resolve "po" after "podi" → listbox shows podi's rows only.
  - `arrow keys move the active option and Enter opens it`: `router.push('/products/idli-podi')`.
  - `Enter with no active option submits the form` (form submit handler is called, `router.push` is not).
  - `Escape and outside click close it`; focus stays on the input.
  - `input keeps name="q"` (the no-JS path).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement and wire it into the header.
- [ ] **Step 4:** Tests → PASS; typecheck and lint. Then a manual check with `pnpm dev` **against a TEST_DATABASE_URL database only**: type "podii", go through the list with the keyboard, check the mobile row layout, and run axe on the header (`tests/audit` pattern, if one exists) with no violations.
- [ ] **Step 5: Commit** "Suggest matches as customers type in the header search".

### Task 5: Design contract

**Files:**
- Modify: `docs/design/design.md`. In **both** copies of the duplicated sections (lines ~212/575 header, ~360/723 products, §6.19 "Search" ~763):
  - Header: the search field suggests up to six matches as you type (combobox, grouped, *See all results*); without JS it is a plain form.
  - §6.19 Search: one forgiving index over name, points, description, category and audience, tolerating typos and partial words, ranked by where the words match; relevance is the order for a search left on the default sort.
  - Products blueprint: meal-plan and article matches sit as quiet link lists under the grid on a search.
  - Remove "the field promises a name or a point and nothing more".
- Modify: the `HEADER_SEARCH_LABEL` comment, if the label changes. Keep "Search products" unless the user asks otherwise.

- [ ] **Step 1:** Edit the doc.
- [ ] **Step 2:** `rg -n "name or a point" docs src` → no hits.
- [ ] **Step 3: Commit** "Describe the forgiving site search in the design contract".
