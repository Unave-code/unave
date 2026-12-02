# Site search: typo-tolerant, site-wide, with live suggestions

Date: 2026-12-02 · Status: approved

## Intent
Customers miss products: the header search only "contains"-matches a product's name and points
(`src/utilities/productShelf.ts:221`), shows nothing while typing, and never finds meal plans,
posts or pages. Make search forgiving, site-wide and visible as you type.

## Goals
- Typo tolerance and prefix matching ("podii", "idly"/"idli", "pod" → podi).
- Match descriptions (rich text, flattened), category and audience names, not just title/points.
- Ranked results: title first, then points / category / audience, then description. Unavailable products stay out, as the shelf already does.
- Live suggestions under the header search box.
- Results cover products, meal plans, posts and pages.

## Non-goals
- Search logging / analytics (deferred). Staff-managed synonyms (deferred).
- External search services.

## Anti-goals
- Any schema migration or push against the `.env` database (it is production).
- Breaking the no-JavaScript path: the header box must still submit to `/products?q=`.
- Requiring an account, or adding a second primary action to a section.

## Constraints
- design.md: WCAG 2.2 AA, 44px targets, reduced motion, pill shapes, gold-400 never as text on light.
- Shelf state lives in the address (§6.19); `/products?q=` stays the results URL.
- Next.js in this repo differs from training data: read `node_modules/next/dist/docs/` for the cache API.

## Approaches
1. **In-memory MiniSearch index (chosen).** ~7 kB, no deps; fuzzy + prefix + per-field boosts.
   Catalogue is hundreds of records, so it fits in memory; no DB change. Picked by the builder after
   the user allowed any npm package.
2. Payload search plugin + Postgres `pg_trgm`. No new package, but needs a migration on a production-bound
   database and trigram similarity ranks short words poorly.
3. External engine (Meilisearch/Typesense/Algolia). Best features, but a new service to host and sync; overkill.

## Design
- **Index** `src/search/siteIndex.ts`: loads published products, meal plans, posts, pages via the Payload
  local API; one document each: `title, points, description (plain text), category, audience, kind, url,
  image, price lead, paused`. Boosts: title ×4, points ×2, category/audience ×2, description ×1;
  fuzzy 0.2, prefix on; unavailable products are not indexed.
- **Freshness**: index built once and cached under one tag; existing revalidate hooks for products,
  meal plans, posts and pages invalidate it on change.
- **Endpoint** `GET /api/site-search?q=&limit=`: grouped results (products, mealPlans, articles), query
  trimmed and capped like the shelf (`SEARCH_MAX_LENGTH`).
- **Header box**: ARIA combobox dropdown, up to 6 rows (photo, name, price) plus "See all results";
  debounced, keyboard navigable, 44px rows, motion off under reduced-motion. Form still GETs `/products?q=`.
- **Results page** `/products?q=`: product matching and order come from the index (other filters still apply);
  meal-plan and article matches show as quiet sections under the grid.
- **Docs**: update design.md §6.19 "Search" and the Products blueprint.

## Left to the builder
Exact cache primitive, debounce interval, how the shelf combines index ids with Payload filters and pagination,
dropdown styling within the design tokens, test layout (unit tests on the index need no database).
