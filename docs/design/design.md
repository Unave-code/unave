# UNAVE Cloud Kitchen — Design System (design.md)

Design guide for the UNAVE Cloud Kitchen website. Derived from the brand logo (deep forest green + warm gold, rounded sans wordmark, swan/bird swoosh mark) and the website page content (Home, Gym & Fitness, Healthy Food, Children).

---

## 1. Brand Essence

**What UNAVE is:** A cloud kitchen that cooks only healthy food: Healthy, Nutrition, Diet and Diabetes-conscious meals. Orders happen by message — WhatsApp, phone, email or the contact form — on a schedule the kitchen agrees with each customer.

**Personality:** Calm, trustworthy, fresh, warm, honest. Nothing loud, nothing clinical.

**Voice (from copy):** Plain, friendly, reassuring. Short sentences. Speaks "from one parent to another" rather than like a brand. Never makes medical or result promises ("We don't promise weight loss or muscle gain").

**Design principles**

1. **Calm over clever.** Generous whitespace, few elements per section. The brand sells relief from daily planning.
2. **Fresh and natural.** Green dominates, gold accents. Photography of real, simply cooked food.
3. **Honest and clear.** What we cook, where we deliver, terms and disclaimers are visible, never hidden. Design should make the "fine print" readable.
4. **Easy to act.** One primary action per section: *Message us on WhatsApp*. Browsing the plans and sending a message need no account and no form-fighting. Buying a plan is the one thing that asks for an account, and only at checkout, so the kitchen knows who ordered and where to deliver. Signing in otherwise buys convenience only (a saved profile, the order list), never access.
5. **Soft, rounded, friendly.** Echoes the rounded letterforms and curved swoosh of the logo.

---

## 2. Logo

- **Mark:** Gold swan/bird swoosh forming a "U" curve (the "U" of UNAVE and a bowl/plate shape).
- **Wordmark:** "UNAVE" in all caps, rounded geometric sans, wide letter-spacing.
- **Primary lockup:** Mark stacked above wordmark, gold on deep green (as supplied).
- **Horizontal lockup (header):** Mark left, wordmark right. Create from the supplied artwork.

**Usage rules**

| Rule | Spec |
| --- | --- |
| Clear space | At least the height of the "U" letter on all sides |
| Min size (mark + wordmark) | 120px wide on web, 80px for mark alone |
| Favicon / app icon | Mark only, gold on green rounded square |
| On light backgrounds | Deep green (`--green-700`) mark and wordmark |
| On dark backgrounds | Gold (`--gold-400`) mark and wordmark |
| Don't | Stretch, recolor outside the palette, add shadows or outlines, or place where the mark cannot be read |

---

## 3. Color

### 3.1 Brand palette (sampled from logo)

| Token | Hex | Use |
| --- | --- | --- |
| `--green-700` (Brand Green) | `#1A4B36` | Primary brand, header, footer, headings on light, primary buttons |
| `--gold-400` (Brand Gold) | `#F1C361` | Accent, CTA on dark, highlights, icons |

### 3.2 Extended palette

| Token | Hex | Use |
|---|---|---|
| `--green-900` | `#0F2E21` | Footer base, deep overlays |
| `--green-800` | `#143B2A` | Hover on dark surfaces |
| `--green-600` | `#256349` | Hover on primary buttons, links |
| `--green-500` | `#3A7D5F` | Icons, secondary accents |
| `--green-200` | `#CFE3D8` | Borders on tinted sections |
| `--green-100` | `#E6F0EA` | Tinted section backgrounds, table header |
| `--green-50` | `#F3F8F5` | Subtle surfaces |
| `--gold-600` | `#B8892A` | Gold text on light (AA-safe) |
| `--gold-500` | `#D9A93F` | Gold hover on dark |
| `--gold-300` | `#F6D88F` | Soft highlight |
| `--gold-100` | `#FCF1D6` | Notice/disclaimer background |
| `--cream` | `#FAF7EF` | Page background (warm off-white) |
| `--white` | `#FFFFFF` | Cards |
| `--ink-900` | `#1B2620` | Body text |
| `--ink-600` | `#4A5A52` | Secondary text |
| `--ink-400` | `#7C8A83` | Captions, placeholders |
| `--line` | `#E4E0D2` | Dividers and card borders |

### 3.3 Semantic colors

| Purpose | Color |
| --- | --- |
| Success (saved, sent) | `#2E8B57` on `#E6F4EC` |
| Error | `#B3261E` on `#FBE9E7` |
| Warning / medical note | `#8A5A00` on `--gold-100` |
| Info | `--green-700` on `--green-100` |

### 3.4 Category colors (four food types)

Subtle tints for category cards and tags. Always pair color with an icon and label.

| Category | Accent | Tint |
| --- | --- | --- |
| Healthy food | `#3A7D5F` | `#E6F0EA` |
| Nutrition food | `#D9A93F` | `#FCF1D6` |
| Diet food | `#5B8C85` | `#E4F0EE` |
| Diabetes-conscious | `#8A6D3B` | `#F4EBDD` |

### 3.5 Contrast rules

- Gold `#F1C361` on green `#1A4B36` is about 6:1. Use for text and buttons on dark.
- **Never use gold as text on white or cream.** Use `--gold-600` or green.
- Body text: `--ink-900` on cream or white.
- Minimum WCAG AA (4.5:1 body, 3:1 large text and UI).

### 3.6 Background rhythm

Alternate sections to keep pages calm and scannable:

1. Hero: deep green with gold CTA
2. Cream
3. White / green-50
4. Cream
5. Green-100 (notice or highlight)
6. Final CTA: deep green
7. Footer: `--green-900` over the field photograph (§6.12)

---

## 4. Typography

The site sets headings in Fraunces, a soft, warm serif, and body text and UI in Inter, a neutral sans that stays legible at small sizes. Hierarchy comes from the existing size and weight scale.

| Role | Font | Fallback |
| --- | --- | --- |
| Headings | **Fraunces** (variable weights, normal and italic), soft serif | `Georgia, "Times New Roman", serif` |
| Body / UI | **Inter** (variable weights), neutral sans | `system-ui, -apple-system, "Segoe UI", sans-serif` |
| Wordmark | Use supplied logo artwork only, never retype | n/a |

Load via `next/font` with `display=swap` on the site and Google Fonts for the Payload admin. Include real fallback stacks.

### Type scale

Sizes are fixed, not fluid: one small size per role, identical on every viewport, so no page or section ever reads bigger than another (`globals.css`). Heading hierarchy is weight-led — the display size, H1, H2 and H3 all sit at 22px, and hierarchy comes from weight, colour and the italic gold phrase, never from size jumps between screens. The one exception is the home hero's own display line and sub-line (`--text-hero`, `--text-hero-lead`), which lead the whole site and read larger than every page heading.

| Style | Size | Line height | Weight | Notes |
| --- | --- | --- | --- | --- |
| Hero display (home hero H1) | 34px mobile / 52px desktop | 1.1 | 700 | The one size above the scale; one phrase may be italic gold |
| Hero sub-line | 17px mobile / 19px desktop | 1.5 | 400 | Cream at 85% over the hero photograph |
| Display (page hero H1) | 22px | 1.3 | 700 | Same size as every heading; one phrase may be italic gold |
| H1 | 22px | 1.3 | 700 | |
| H2 | 22px | 1.3 | 700 | Section titles |
| H3 | 22px | 1.35 | 600 | Card titles, semibold |
| Lead / hero sub-line | 16px | 1.55 | 400 | `--ink-600` or cream on green |
| Body | 15px | 1.65 | 400 | Max width 65ch |
| Small / caption | 13px | 1.5 | 500 | |
| Button | 15px | 1 | 700 | Not uppercase |
| Eyebrow / label | 11px | 1.2 | 700 | Uppercase, 0.12em tracking, gold-600 |

Tailwind's built-in `text-sm` (13px), `text-base` (15px) and `text-lg` (16px) are remapped onto the same scale in `globals.css`, so a stray default utility never reintroduces a size the contract doesn't have.

**Rules**

- Sentence case everywhere. Reserve ALL CAPS for the wordmark and eyebrow labels.
- Hero headlines can emphasize one phrase in gold (e.g. "planned for your *whole month*").
- Keep line length 45 to 75 characters.
- Hierarchy is weight-led: never make a heading outrank another by size — use weight (700 vs 600) or colour. The home hero's display line is the single exception, sized above every page heading on purpose.
- Section headings use a short two-tone green and gold underline aligned to the heading, centered when the heading is centered.

---

## 5. Layout and Spacing

**Grid:** 12 columns, max container 1200px, 24px gutters (16px mobile). Content-heavy text blocks max 720px.

**Spacing scale (4px base):** 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.

| Context | Value |
| --- | --- |
| Section vertical padding | 96px desktop / 56px mobile |
| Card padding | 24px to 32px |
| Gap between cards | 24px |
| Heading to paragraph | 16px |
| Paragraph to paragraph | 16px |

**Breakpoints:** 480 (small phone), 768 (tablet), 1024 (laptop), 1280 (desktop). Design **mobile-first**; most users arrive from WhatsApp and phone links.

**Radius:** Soft and rounded to echo the logo.

| Token | Value | Use |
| --- | --- | --- |
| `--r-sm` | 8px | Inputs, tags |
| `--r-md` | 16px | Cards |
| `--r-lg` | 24px | Hero image, large panels |
| `--r-pill` | 999px | Buttons, chips |

**Elevation (soft, green-tinted):**

- `--shadow-sm`: `0 1px 3px rgba(26,75,54,.08)`
- `--shadow-md`: `0 8px 24px rgba(26,75,54,.10)`
- `--shadow-lg`: `0 16px 40px rgba(26,75,54,.14)`

---

## 6. Components

### 6.1 Buttons

| Variant | Light bg | Dark (green) bg |
| --- | --- | --- |
| **Primary** | bg `#1A4B36`, text cream, hover `#256349` | bg `#F1C361`, text `#1A4B36`, hover `#D9A93F` |
| **Secondary** | 2px green border, green text, hover green-50 | 2px gold border, gold text, hover rgba(gold, .12) |
| **Text link** | Green, underline on hover, arrow icon | Gold |

- Pill shape, 52px tall (44px min on mobile), padding 0 28px. A **small** size exists for tight surfaces, 44px tall with 20px padding and `--text-caption`-scale type — the smallest pill the design allows, used on the product cards (§6.15).
- Focus ring: 3px `--gold-400` with 2px offset (on light: 3px `--green-500`).
- One primary button per section. Pair with one secondary.
- **WhatsApp actions.** Every "message the kitchen" button opens WhatsApp through one helper, `whatsappHref` in `src/utilities/whatsapp.ts`, which reads the number from the footer global, sends digits only to `wa.me`, and prefills the opening line. The button carries the filled WhatsApp glyph (`WhatsAppIcon`, in `src/components/WhatsAppIcon`) and reads **Message us on WhatsApp**. When the footer holds no number yet, the button falls back to the contact page and reads **Message us**.
- **Standard CTA labels (from copy):** Message us on WhatsApp, Message us, Contact us, Talk to us, Ask us a question, How it works, Common questions.

### 6.2 Header / Navigation

- Sticky, and transparent while the page sits at the top: the band that opens a page runs up behind it, so the bar has no fill of its own there and its words turn cream and gold over a dark band, or stay green over cream. Once the page scrolls it becomes a solid `--green-900` bar with a gold wordmark, gold links, cream text and a 1px `--green-800` bottom edge. A page that opens on a photograph or a green field marks that band `.opening-band` (`src/app/(frontend)/globals.css`), which pulls the band up behind the bar and hands the bar's own height back as padding, so nothing inside the band moves.
- Above it, a slim `--gold-400` announcement strip: one or more CMS-managed messages move across the strip in bold deep green text, with gold fades at both edges and a dismiss control at the right. The marquee pauses on hover and lays all messages out in a static row while a link has keyboard focus; under reduced motion it always shows the static row. It pins together with the bar so the bar sits directly under it.
- Left: horizontal logo. Center/right: the menu links from the **Website → Header** global — today Home · About · Contact, seven at most (the seventh is the cart link staff add in Site chrome; on desktop the search link reads as a pill-shaped search field beside the menu and actions, and the cart stays in the right-hand action group with its live count; on mobile the search link fills a second row under the logo and actions; the field suggests up to six matches as you type, grouped, in a combobox with a *See all results* row at the foot, and without JavaScript it is a plain form that opens `/products?q=`). **About** also sits in the footer's Explore column; the header and footer are Payload globals, so the live list is whatever they hold. Desktop links carry the animated `.header-link` underline (a 2px pill in `currentColor`, wiping in from the left over 200ms on hover or focus) which stays on the link for the page you are on (`aria-current="page"`); in the drawer the current page's row turns cream over a soft wash. The cart's count badge zooms in whenever it changes.
- The bar's controls hovers use a soft wash of the text colour itself (`hover:bg-current/10`), so the same class reads green on the cream bar and gold on the dark one; the scrolled bar lifts on a green-tinted shadow, and every control yields a little while pressed (design.md §9). All of it is switched off under `prefers-reduced-motion`.
- Right: no primary pill — the page's own calls to action carry the primary weight, so the bar never competes with them. It holds the account links: signed out, a quiet **Sign in** (icon only on the narrowest screens) and a **Sign up** beside it from the `sm` breakpoint up. Signed in, that control becomes an account menu — the customer's first name (or **Your account** when Payload holds no name) plus a chevron that turns when the menu is open, opening a small panel that names who is signed in and carries **Your account** and **Sign out**. These are code, never CMS copy, because they reflect session state. Sign out is a quiet form post to `/api/customers/logout`, so it also works without JavaScript and revokes the session row.
- The menu is keyboard complete: ArrowDown/ArrowUp move between items, Home and End jump, Escape closes and returns focus to the trigger, Tab leaves, and a pointer down outside closes it.
- Mobile: hamburger opens a full-height green drawer, gold links, large tap targets (56px). The account links close the drawer: **Sign in** and **Sign up** signed out, **Your account** and **Sign out** signed in, one 56px row each.
- Add a floating **WhatsApp** button (bottom-right) for "send us a message and we'll help you choose".

### 6.3 Hero

The home hero is the image slider (§10.1). Up to five images live in the *Home hero* global (admin, **Website → Home hero**); banner alt text comes from each Media record. The same global manages the three photos below the slider, with an optional site-path or HTTP(S) destination per image. The visible heading follows the photo gallery as HTML, not only as text baked into the banner. Do not invent eligible products or portion sizes in banner artwork. Saving the global revalidates both sections. If no image is configured, the built-in kitchen photograph keeps the home page from opening on a blank space.

- A rounded, constrained image banner sits on a white section below the navbar. The contact action sits at the start of the category section, before its heading.
- The white section has 2rem of top space after the deep green navbar; the image panel is inset from the page edges.
- Wide promotional banners preserve their full message with `object-contain`; the fallback kitchen photograph may fill the frame. The first image loads with the document, and later slides load when needed.
- The heading and offer conditions remain available to assistive technology even when the image is decorative.
- Controls sit over the lower edge of the banner: gold dots (44px hit areas around an 8px visible dot), pause/play, and previous/next. A single image shows no controls. Visitors can also swipe or use the arrow keys. Rotation stops on hover, focus, a hidden tab, or a reduced-motion preference.

### 6.4 Category cards (four food types)

- Category images use the local food photos listed in `src/utilities/homeCopy.ts`.
- 4-up grid desktop, 2-up tablet, 1-up mobile (horizontal swipe optional).
- Card: white, 16px radius, 1px line border, tinted icon circle (category tint), H3 title, 2 to 3 line description.
- **Diabetes-conscious card** carries a small inline note: *"Food option, not medical advice."*
- Hover: lift 4px, `--shadow-md`.

### 6.5 Tables (routine, situation and how-it-fits tables from the copy)

- Header row `--green-100`, bold green text. Row dividers `--line`. Zebra optional (`--green-50`).
- 16px radius on the wrapper, `overflow-x: auto` on mobile.
- **On mobile, convert to stacked cards** (label above value) rather than horizontal scroll where there are 3 or fewer columns.

### 6.6 How-it-works steps

The sequence pattern, drawn as one infographic rail rather than a grid of cards (`src/components/StepRail.tsx`): the home page's *How it works* (four steps: Tell us what you need → We plan the week → We cook and deliver → Say if it changes) uses it.

- One `<ol>`; each step a gold circle (`--gold-400`) carrying its number in `--green-900`, bold and `tabular-nums` so the figures line up. The numeral is a reading aid and stays out of the accessibility tree; the list carries the order for a screen reader.
- A dashed `--green-200` track runs through the circle centres, starting and ending half a column in from the edges, so the rail takes any number of steps without a class per count. The circles are opaque and sit over the track, which is what hides the stub of line behind each one.
- From `lg` the rail runs horizontally with a chevron in each gap, breaking the track so the eye is carried left to right. Below that it turns vertical: the circles stack down the left and the track runs from one to the next.
- Under every circle a bold title and its one-line description, centred from `lg` up and capped at 34ch so a line never runs wide.
- The home page sets the rail on the tint band, so it reads as the order drawn out rather than four more cards between two white sections. The rail takes the band colour so its chevrons break the track cleanly.

### 6.7 "What makes us different" list

Six reasons on the white band, drawn as one bento rather than a grid of equal cards (`src/components/home/Benefits.tsx`). The section is bracketed by the four food-type cards above it and the product shelf below, so a third grid of identical boxes would read as filler.

- A three-column grid from `lg` up, in the copy's order: wide, tall, small, small, wide, small (held in `TILES`). The tall tile is one column wide and two rows deep, which lets the two small tiles sit underneath the first wide one; every cell of the three rows is filled, so the block interlocks instead of stacking in bands. Two across on a tablet, one on a phone, where the tiles simply stack.
- Three of the six carry a photograph, and they take the wide and the tall tiles — a photograph is what makes a big tile worth being big. Each is a `next/image` with `fill` under a bottom-dark scrim (`from-green-900/95 via-green-900/60 to-green-900/10`, the same scrim the product card uses), rounded 16px, with cream copy sitting in the bottom third where the scrim is heaviest, so the words clear AA over any part of the picture. Each tile passes its own `sizes`, so a narrow tile never pulls the pixels a wide one needs.
- The other three are plain cards: `--card`, 1px `--line`, 16px radius, `--shadow-sm`, ink copy.
- Every tile leads with its icon in a 44px chip — `--gold-400` with a `--green-900` glyph on the photographed tiles, `--green-100` with a `--green-700` glyph on the plain ones — instead of a number, because the reasons are not a sequence and numbering them implied an order that does not exist.
- Tiles hold a minimum height (14rem, 16rem from `lg`) and pin the icon to the top and the words to the bottom, so the block keeps one rhythm whatever the copy length runs to.
- The icons and the photographs are decorative — the words carry the claim — and stay out of the accessibility tree. The copy lives in `src/utilities/homeCopy.ts` (`BENEFITS`, `BENEFITS_INTRO`), and the photographed reasons avoid the kitchen photo the welcome section above already shows.

### 6.8 FAQ accordion

- Question in bold body type (15px, weight-led per §4 — never the 22px heading size), round icon control right: a plus when closed, a minus when open. Open state: green-50 background. First item open by default.
- Smooth 200ms height transition. Keyboard accessible (`button` with `aria-expanded`).

### 6.9 Notice / disclaimer block

Used for medical, allergy, diabetes, child nutrition and goal disclaimers, wherever a claim is made.

- Background `--gold-100`, 1px `--gold-300` border all round, 16px radius, info icon. (A thick coloured side-stripe was dropped: it read as a generic alert, not as part of the band.)
- Title in bold ("A note on your goals", "Important, from one parent to another").
- Text size at least 16px. **Never use tiny grey print.**

### 6.10 Forms (profile and enquiry)

Fields: Name, Phone, Email (+ message for enquiries); address lines 1 and 2, city, state, pincode and food preference for the account's delivery details.

- Labels above inputs, 16px; inputs 52px tall, 8px radius, 1.5px `--line` border, focus 2px green + soft ring.
- Inline validation, plain-language errors ("Please enter a 10-digit mobile number").
- Address and phone are required on save (never store half an address); the food preference is optional and explains itself in one line under the field.
- Every public form posts without JavaScript: a plain HTML form, server-side validation, and errors answered with one plain sentence.

### 6.11 Final CTA band

- Deep green, centered H2 (cream), one line of copy, gold primary + outlined secondary button.
- Closes about, the products pages and every policy page. **Not on the home page**, which opens with its action in the hero and ends on the FAQ and the footer instead (§10.1).

### 6.12 Footer

- `--green-900`, logo in gold, short tagline, columns: Explore (About us, How it works, FAQ), Policies (Delivery, Refunds, Cancellation, Terms, Privacy), Contact (phone, email, WhatsApp, address).
- The field photograph (`/images/footer-field.jpg`, a green field at first light) runs full-bleed behind the footer with no scrim, anchored to its bottom edge so the crop keeps the crop rows and the sun. The footer's words flip to the light-surface palette to read on it: type in `--green-700`, the logo, icons and column headings in `--gold-600` (never `--gold-400` on a light surface), and the two small-print lines at the very bottom bold in cream so they sit on the green field, not on the sky.
- Every line reads semibold (600): the weight sits on the `<footer>` element, so the tagline, link labels and address inherit it over the photograph. The column headings (`--text-eyebrow`) and the two small-print lines keep their own heavier weights.
- Small line: *"Our meals are food options and are not a substitute for medical or nutritional advice."*
- The footer is the page's closing breath, taller than a content section: 80px of clear space above and below the columns on mobile, 112px on desktop, with the small print in its own quieter band below the hairline.
- Policies must be a visible footer group (the copy promises published terms).

### 6.13 Sign-in and account pages

Utility screens, not campaign pages. The four account screens drop the site header and footer and fill exactly one viewport with no page scroll, so the menu, the pill and the WhatsApp button do not compete with a password field; the content pages keep them. They reuse the Button and list primitives.

**Sign in (`/sign-in`), Sign up (`/sign-up`), Forgot password (`/forgot-password`), Reset password (`/reset-password`)**

All four share one frame and fill exactly one viewport (`h-dvh`, `overflow-hidden`): the kitchen's food is the backdrop and everything a person types sits on a cream sheet in front of it. From `lg` the photograph (`/images/hero-table.jpg`) fills the whole viewport under a `green-900` scrim that darkens from the left, and the sheet docks to the right, inset 16px from the top, right and bottom edges, with rounded corners and a soft shadow, 32rem wide (35rem from `xl`). The logo, linked home, sits in a cream pill at the photograph's top left; one quiet *"Back home"* link sits at the top of the sheet. Below `lg` the photograph shrinks to a short strip (160px; 144px under `short`, 80px under `shorter`) carrying the logo and the *"Back home"* link in cream, and the sheet rises 24px over its lower edge with rounded top corners, so a phone opens on food rather than on a bare form. The sheet scrolls on its own when a form is taller than the room left (sign-up on a small phone), never the page. On a phone the form starts at the top of the sheet; from `lg` it centres while there is room. The two-halves split with a flat cream half was replaced by this sheet in November 2026: it kept the photograph off phones entirely. The photograph carries, along its bottom left and clear of the sheet, the gold eyebrow *"Your account"* (`--gold-400` is allowed here, on the dark scrim), the Fraunces line *"Your details, always in reach"*, one paragraph of context and three short reassurance points as cream chips; these are desktop only.


- The shrink rules: two height variants, `short` (under 66rem tall) and `shorter` (under 44rem), drop the fields from 52px to 44px, tighten the gaps, the divider and the half's padding, and shrink the intro. The threshold is set by the tallest form: sign-up with Google switched off needs about 1040px of viewport before the roomy spacing fits without a scroll. The form column centres itself while there is room and starts from the top once there is not, so a scroll never hides the heading; if even that cannot fit, a phone in landscape say, the column scrolls on its own rather than the page, so nothing becomes unreachable.
- The photograph half is presentational only. It is never the way into anything: the form is. Its headline is a `p`, not a heading, so each screen's real `h1` stays first in reading order.
- Exactly one primary action per section: the email and password form. Its submit button is a pill at least 44px tall, and it is the only primary control in the form half.
- Fields carry a leading Lucide icon in `--ink-400` — mail on the address, lock on the password — and every password field carries a show/hide toggle: a 44px button, `aria-pressed`, with a label that changes between *"Show password"* and *"Hide password"*.
- Google is the second way in: a **Continue with Google** button carrying the four-colour Google mark, styled `secondary` and sitting below an "or" divider, so the frame never shows two competing primaries. When `GOOGLE_CLIENT_ID` is unset there is no divider and no button at all, only one plain line under the form saying which way in is available (*"Google sign in is not switched on yet. Use your email address and password."*); an "or" with nothing on the other side reads as a broken promise.
- Both sign-in and sign-up render the same form. Only the copy differs — signing in with Google creates the account if it does not exist, so the two screens are one flow seen from two directions. Sign-in is headed *"Your account, in one place"* and says *"Sign in to keep your details with us and to reach the kitchen faster."*; sign-up is headed *"One account with the kitchen"* and says the account saves your delivery details and food preference for next time. The brand half's title is *"Your details, always in reach"* (copy in `src/components/CustomerAuth/copy.ts`).
- Sign-up carries one extra field: a native `<select>` labelled **Food preference (optional)** — no preference, vegetarian, vegan, eggetarian, non-vegetarian — with one line under it (*"The kitchen reads this, and you can change it later."*) explaining the kitchen reads it. It is a native select, not the Radix one, because this form must keep posting without JavaScript. Sign-in never shows it.
- Password rules are stated up front rather than revealed as errors: a hint under the password field reading *"At least 10 characters."* on both account screens, and again on reset.
- One quiet line under a hairline below the form, reading like small print rather than a notice: *"We use your email address to keep your account and to send you messages about your orders. Nothing else."*
- Each account screen links to the other with one quiet line — *"New to UNAVE? **Sign up**"* and *"Already have an account? **Sign in**"* — so neither is a dead end.
- A forgotten password is one quiet link opposite the password label on sign-in: *"Forgot your password?"*.
- Errors are one plain line above the form, never a full red banner: *"That sign-in didn't finish. Please try again."* Use the neutral error tone, not the destructive color on a button, because nothing was destroyed. Every failure lands on `/sign-in`, whichever screen started the attempt, because signing in works for a customer who has never signed in before.
- Field errors are the exception: a rejected email or short password is reported under the field it belongs to, in `--error`, with `role="alert"` and `aria-invalid`, and the field border and focus ring repaint. The rules are one shared Zod schema (`src/auth/password/schema.ts`) used by both the browser and the Payload endpoints, so the two can never disagree about what is acceptable. The form carries `noValidate`, so the browser's own `required` and `type="email"` checks cannot swallow the submit event and hide Zod's messages; a field stays quiet while it is first typed in, is checked when it loses focus, and from then on its message follows every keystroke and clears as soon as the value is right. Every public form that takes typed input does this through `src/utilities/useLiveValidation.ts`, which adds `noValidate` only after hydration so the native checks still apply with JavaScript off.

**Account (`/account`)**

- Heading is the customer's own greeting, then one line of context: *"Your details, in one place, and how to reach the kitchen."*
- One tab row under the heading holds the page's three views: **Details**, **Delivery** and **Orders**. Each tab is an icon and one word in a 44px pill; the current one fills `--green-900` with cream text and is marked `aria-current`. The tabs are real links carrying `?tab=` rather than a script, the first view being the plain `/account`, so a view can be shared or bookmarked, it stays open while the delivery form saves, and the page works without JavaScript. The row is a compact pill group rather than a full width bar, and it scrolls sideways rather than wrapping on a narrow phone. Only the chosen panel renders, so the page is one piece of work at a time instead of three stacked cards.
- **Details** is read only: name, email, sign-in method and the member-since date, plus one quiet line telling a Google-only customer to use *"Forgot your password?"* to set a password.
- **Delivery** is the one editable view: phone number, address lines 1 and 2, city, state and pincode, then a **Food preference** select beside the pincode. Address and phone are required on save (never store half an address); the preference is optional and explains itself in one line under the field. One **Save details** primary action, per-field errors under the field they belong to from the shared Zod schema (`src/utilities/customerProfile.ts`), and one quiet green *Saved* line when it lands ("Saved. We use these details when you order."). Autofill uses the standard `tel`, `address-line1`, `postal-code` hints.
- **Orders** is the paid order list described in §6.15, read only when that view is open, and always for the customer the session names. Each row ends with the two request buttons, so stopping or pausing a plan happens where the order is.
- Two columns from `lg`: the tab row and its panel in the main column, and a 20rem sidebar carrying a **Need a hand?** card linking to *About the kitchen* and *Message us*, with one quiet line pointing at Sign out in the header's menu.
- **Sign out** is not a control on this page. It lives in the header's account menu, so there is one control in one place rather than two competing ones.

These screens are `noindex, nofollow` and are never cached.

### 6.14 About and contact pages

**About (`/about`)** — static content in a server component, copy in `src/utilities/aboutCopy.ts`:

- Hero: the deep green band with swoosh, gold-accented headline, one CTA to `/contact`, three trust chips. The kitchen photograph (`/images/kitchen.jpg`) runs full-bleed behind it and loads with `priority` as the page's one above-the-fold image.
- Story: `Why we started UNAVE`, three short paragraphs on a cream band, with the morning-prep photograph beside them from `lg` up (rounded 16px, real alt text — it is content, not decoration; the hero band photos stay decorative with empty alts because the words carry the meaning). Because the story mentions cooking around diabetes, the gold notice block (§6.9, shared `Notice` component) sits directly below it.
- Values: `What we stand for`, four icon cards on the tint band.
- How we work: three numbered steps on white, ending on the promise that a person who cooks here answers.
- Final CTA band: green, one primary (`Message us on WhatsApp`) and one secondary (`Message us`).

**Contact (`/contact`)** — `force-dynamic` (it reads the query string for the form's answer), copy in `src/utilities/contactCopy.ts`:

- Hero: the same green band; the headline comes first and the line naming the brand and the city sits under it inside the `h1`, never as an eyebrow above. When the footer global holds a WhatsApp number, the hero carries one gold **Message us on WhatsApp** button, full width on a phone — the page's connect action. The CTA-band photograph (`/images/band-cta.jpg`) sits behind it, `priority` loaded.
- **Layout**: the form comes first, on a white panel (24px radius, `--shadow-lg`) that rises into the band's lower edge, so a server error or the sent state is seen without hunting. From `lg` it takes 7 of 12 parts and **Ways to reach us** and **Where we deliver** run beside it; below that they follow it. With neither, the panel sits alone at 48rem.
- **Ways to reach us**: one divided list, not a card grid, of up to three ways (WhatsApp, Call the kitchen, Email) built from the footer global's contact group — the same place the footer's contact column reads, so the kitchen edits the details once. Each row is one large link: a green round icon chip, the title, the raw number or address, a plain note, and a verb CTA line (`Message us on WhatsApp`, `Call the kitchen`, `Write to us`). WhatsApp links go through `whatsappHref` and carry the filled glyph (§6.1). Only configured ways render; with none the whole list disappears and the form is the way. The address, if set, is a quiet line under the list.
- **Send a message**: the enquiry form (§6.10 fields: name, phone optional, email, message), a plain HTML `method="post"` form that works without JavaScript. Labels above inputs; the auth screens' field styles, 52px tall, with an `--ink-400` border and `--ink-600` placeholder so both meet AA on white. One primary action (`Send message`, the 52px pill), with *"We use these details only to answer you, and never pass them on."* beside it, under it on a phone.
- The form's honeypot is visually hidden and skipped by keyboard and screen readers; a script that fills it gets the success redirect and sends nothing.
- On `?sent=1` the panel's form is replaced by the confirmation state: a success-toned check, `Thank you — we have it`, the reply promise, and the WhatsApp CTA again. On `?error=` the form renders one plain sentence (`contactError` maps the endpoint's codes), never a field-by-field wall.

Enquiries are stored in the `enquiries` collection (staff read in the admin, one row per message, an `Answered` checkbox to triage) and the kitchen is emailed through `sendSystemMail` with the enquirer's address as reply-to. A failed or unconfigured mail never fails the enquiry.

### 6.15 Store (products, checkout, orders)

Added with the products and payments feature (spec 0007). Copy lives beside each page (`productsCopy.ts`, `productsCategoryCopy.ts`, `cartCopy.ts`, `checkout/copy.ts`, `order-placed/copy.ts`); money is always shown through the shared `formatPaise` paise formatter, never hand formatted. The store pages read live data on every request, so nothing in this section is ever cached.

- **Products (`/products`)** — indexed and listed in the sitemap (a search or filtered view stays `noindex`, §6.19), and laid out like a category page: the green hero band over a photograph, breadcrumbs, gold-accented headline, and one primary pill (*Browse the products*, anchored to the grid). The grid is the one product card used everywhere products are listed (`ProductCard`, `src/components/Store/ProductCard.tsx`; the home page's Best sellers and *More from the kitchen* use it too): a white card with a soft shadow, a square photo on a soft green frame, the name (the card's one link and tab stop; the photo opens the same page), the price it leads with in green-700 — the flat price for a one-time product or a combo, or the cheapest per-day rate (*From ₹59 a day*, floored to whole rupees so the lead never promises more precision than the totals carry) for a plan, with the struck-through old price and a gold-100 *N% OFF* pill when a one-time product is on offer — and **Add to cart** (primary) and **Buy now** (secondary, straight to checkout) as small pills pinned to the card's foot, so a row keeps its buttons level. Both are plain POST forms to `/api/cart/add`, so they work without JavaScript; with it, Add to cart stays on the page and confirms with a check and *Added*. The audience (Kids, Adults, Special), a combo's item count and a gold **Paused** pill ride small on the photo's top-left; a paused product keeps its price and has no buttons. The card lifts 4px on hover. The photo is the product record's `image`; when the kitchen has not uploaded one, the card falls back to a branded placeholder (`/images/product-placeholder.jpg`, the gold wordmark on deep green), so a card is never a blank box. Shelves and the related row run 2 / 3 / 4 columns; Best sellers runs 2 / 3 / 5. The gold notice block (§6.9) sits under the grid explaining what *paused* means: a paused product keeps its place in every sort rather than being hidden, and every sort leads with the products to buy. A one-time product carries no kind label; meal plans and combos keep theirs. Above the grid sit the range tiles (All and the three categories), and nothing else: the shelf's filter bar (search, filters, price and sort) never shows on this page, not even for a search from the header. A search (`?q=`) opens like a category page over the same photograph: a *Search* breadcrumb, *Results for “podi”* as the gold-accented headline, a lead line that says how many products matched (or, when none did, says so and points to the ranges and WhatsApp with no button to an empty grid), *Browse the results* as the one pill, and the three shelves offered as links under the grid. Meal-plan and article matches sit as quiet link lists under the grid too. Above the cards one quiet line says where in the shelf the page sits (*Showing 1–12 of 30 products*); twelve products to a page, with the blog's numbered pager (§10.4) under them. All of it reads and writes the address, so any view of the shelf can be linked, bookmarked and reloaded (§6.19). Two empty states, so the words never lie — one when the filters matched nothing, offering *Clear all*, and one when the shelf has nothing on it, a quiet card with a **Message us on WhatsApp** secondary action, never a dead end. The ordering questions, beside a photograph, close the page.
- **Product page (`/products/<slug>`)** — two columns from `md`. **Left** (7 of 12 columns from `lg`): the photo gallery (`ProductGallery`), one large square photo in a soft rounded frame with a medium shadow and, when there is more than one photo, a strip of thumbnails beside it (along the bottom on a phone); pointing at, focusing or choosing a thumbnail shows that photo, the active one ringed in gold, and a caption names what is on show. The gallery is pinned (`md:sticky`); a paused product carries a gold **Paused** chip on the photo. **Right**, in reading order: the category chip (a light green link to that category's page) and audience chip; the name as the page heading in green-900 at 36px extra-bold (28px on a phone); one quiet line with its kind, subcategory and availability (*Available to order* with a green dot, or *Paused for now*); a combo's saving (*Bought separately* struck through and a *You save* pill) when the combo really is cheaper; then, behind a hairline, the buy panel — the price shown once at 34px extra-bold (a plan's per-day rate with its total under it, or a one-time product's flat price with the old price struck through and an *N% OFF* pill), every duration as a full-width radio row carrying its name, days, total and per-day rate (native radios, so every duration renders without JavaScript, and choosing is comparing), the full width **Add to cart** pill posting to `/api/cart/add`, and the secondary **Message us on WhatsApp** pill. Then **What you get** (the check-marked points) and, on a combo, **Included in this combo (n)**. On a phone everything stacks, gallery first. The breadcrumb ends with the product's own name as the current page.
- **Benefits, under the description.** When the kitchen has written any (up to six in the admin), they take their own deep green band (`--green-900`), the one dark moment between the white product section and the tint *More from the kitchen* band. A centred cream title, *Benefits of <product>*, carries the product's name in `--gold-400` (gold as text only ever on green) and the gold swash under it. Each benefit sits behind a 1px gold rule at 35% and leads with a small filled gold sparkle (decoration only), then its title in cream extra-bold, sentence case as typed, and an optional single line in cream at 80%. The columns follow the count so rows fill: one stands alone, centred, with no rule; two and four pair up (four runs four across from `lg`); three, five and six run in threes from `lg`; a phone stacks them (`src/components/Store/ProductDetail/Benefits.tsx`).
- **A combo shows what is inside it with pictures.** In the right column each item is a row: its own photo at 64px (the branded placeholder when it has none), its name, its kind and duration (*Meal plan · One week, 5 days*) and an arrow; the row links to the item's own page. Every item photo also joins the gallery after the combo's own photo, captioned with the item's name, so a combo with no photo of its own still opens on real food when its items have photos. The route reads a combo at depth 2 so its items' photos arrive with it; every other product keeps the lighter depth 1 read.
- **Under the columns, full width:** **Product description** (the rich text) with the combo's notice and the paused notice, beside a **Product details** table built only from the record's own fields — kind, category, type, audience, pack size, number of items. When there is no description and no notice, the table takes the reading width alone. Nothing on the page is invented: no ratings, no review counts, no delivery promises. Then, on its own tint band, **More from the kitchen**: up to three related products from the same category, newest first, this one left out. Anyone can look, no account asked for, and live data means a price the kitchen edits is here the moment it saves. A product slug can never be one of the three category values (spec 0008, AC-7), so `/products/<slug>` and `/products/<category>` share the one route without ever colliding. A paused product still renders in full with its durations and prices readable and nothing to add.

Design guide for the UNAVE Cloud Kitchen website. Derived from the brand logo (deep forest green + warm gold, rounded sans wordmark, swan/bird swoosh mark) and the website page content (Home, Gym & Fitness, Healthy Food, Children).

---

## 1. Brand Essence

**What UNAVE is:** A cloud kitchen that cooks only healthy food: Healthy, Nutrition, Diet and Diabetes-conscious meals. Orders happen by message — WhatsApp, phone, email or the contact form — on a schedule the kitchen agrees with each customer.

**Personality:** Calm, trustworthy, fresh, warm, honest. Nothing loud, nothing clinical.

**Voice (from copy):** Plain, friendly, reassuring. Short sentences. Speaks "from one parent to another" rather than like a brand. Never makes medical or result promises ("We don't promise weight loss or muscle gain").

**Design principles**

1. **Calm over clever.** Generous whitespace, few elements per section. The brand sells relief from daily planning.
2. **Fresh and natural.** Green dominates, gold accents. Photography of real, simply cooked food.
3. **Honest and clear.** What we cook, where we deliver, terms and disclaimers are visible, never hidden. Design should make the "fine print" readable.
4. **Easy to act.** One primary action per section: *Message us on WhatsApp*. Browsing the plans and sending a message need no account and no form-fighting. Buying a plan is the one thing that asks for an account, and only at checkout, so the kitchen knows who ordered and where to deliver. Signing in otherwise buys convenience only (a saved profile, the order list), never access.
5. **Soft, rounded, friendly.** Echoes the rounded letterforms and curved swoosh of the logo.

---

## 2. Logo

- **Mark:** Gold swan/bird swoosh forming a "U" curve (the "U" of UNAVE and a bowl/plate shape).
- **Wordmark:** "UNAVE" in all caps, rounded geometric sans, wide letter-spacing.
- **Primary lockup:** Mark stacked above wordmark, gold on deep green (as supplied).
- **Horizontal lockup (header):** Mark left, wordmark right. Create from the supplied artwork.

**Usage rules**

| Rule | Spec |
| --- | --- |
| Clear space | At least the height of the "U" letter on all sides |
| Min size (mark + wordmark) | 120px wide on web, 80px for mark alone |
| Favicon / app icon | Mark only, gold on green rounded square |
| On light backgrounds | Deep green (`--green-700`) mark and wordmark |
| On dark backgrounds | Gold (`--gold-400`) mark and wordmark |
| Don't | Stretch, recolor outside the palette, add shadows or outlines, or place where the mark cannot be read |

---

## 3. Color

### 3.1 Brand palette (sampled from logo)

| Token | Hex | Use |
| --- | --- | --- |
| `--green-700` (Brand Green) | `#1A4B36` | Primary brand, header, footer, headings on light, primary buttons |
| `--gold-400` (Brand Gold) | `#F1C361` | Accent, CTA on dark, highlights, icons |

### 3.2 Extended palette

| Token | Hex | Use |
|---|---|---|
| `--green-900` | `#0F2E21` | Footer base, deep overlays |
| `--green-800` | `#143B2A` | Hover on dark surfaces |
| `--green-600` | `#256349` | Hover on primary buttons, links |
| `--green-500` | `#3A7D5F` | Icons, secondary accents |
| `--green-200` | `#CFE3D8` | Borders on tinted sections |
| `--green-100` | `#E6F0EA` | Tinted section backgrounds, table header |
| `--green-50` | `#F3F8F5` | Subtle surfaces |
| `--gold-600` | `#B8892A` | Gold text on light (AA-safe) |
| `--gold-500` | `#D9A93F` | Gold hover on dark |
| `--gold-300` | `#F6D88F` | Soft highlight |
| `--gold-100` | `#FCF1D6` | Notice/disclaimer background |
| `--cream` | `#FAF7EF` | Page background (warm off-white) |
| `--white` | `#FFFFFF` | Cards |
| `--ink-900` | `#1B2620` | Body text |
| `--ink-600` | `#4A5A52` | Secondary text |
| `--ink-400` | `#7C8A83` | Captions, placeholders |
| `--line` | `#E4E0D2` | Dividers and card borders |

### 3.3 Semantic colors

| Purpose | Color |
| --- | --- |
| Success (saved, sent) | `#2E8B57` on `#E6F4EC` |
| Error | `#B3261E` on `#FBE9E7` |
| Warning / medical note | `#8A5A00` on `--gold-100` |
| Info | `--green-700` on `--green-100` |

### 3.4 Category colors (four food types)

Subtle tints for category cards and tags. Always pair color with an icon and label.

| Category | Accent | Tint |
| --- | --- | --- |
| Healthy food | `#3A7D5F` | `#E6F0EA` |
| Nutrition food | `#D9A93F` | `#FCF1D6` |
| Diet food | `#5B8C85` | `#E4F0EE` |
| Diabetes-conscious | `#8A6D3B` | `#F4EBDD` |

### 3.5 Contrast rules

- Gold `#F1C361` on green `#1A4B36` is about 6:1. Use for text and buttons on dark.
- **Never use gold as text on white or cream.** Use `--gold-600` or green.
- Body text: `--ink-900` on cream or white.
- Minimum WCAG AA (4.5:1 body, 3:1 large text and UI).

### 3.6 Background rhythm

Alternate sections to keep pages calm and scannable:

1. Hero: deep green with gold CTA
2. Cream
3. White / green-50
4. Cream
5. Green-100 (notice or highlight)
6. Final CTA: deep green
7. Footer: `--green-900` over the field photograph (§6.12)

---

## 4. Typography

The site sets headings in Fraunces, a soft, warm serif, and body text and UI in Inter, a neutral sans that stays legible at small sizes. Hierarchy comes from the existing size and weight scale.

| Role | Font | Fallback |
| --- | --- | --- |
| Headings | **Fraunces** (variable weights, normal and italic), soft serif | `Georgia, "Times New Roman", serif` |
| Body / UI | **Inter** (variable weights), neutral sans | `system-ui, -apple-system, "Segoe UI", sans-serif` |
| Wordmark | Use supplied logo artwork only, never retype | n/a |

Load via `next/font` with `display=swap` on the site and Google Fonts for the Payload admin. Include real fallback stacks.

### Type scale

Sizes are fixed, not fluid: one small size per role, identical on every viewport, so no page or section ever reads bigger than another (`globals.css`). Heading hierarchy is weight-led — the display size, H1, H2 and H3 all sit at 22px, and hierarchy comes from weight, colour and the italic gold phrase, never from size jumps between screens. The one exception is the home hero's own display line and sub-line (`--text-hero`, `--text-hero-lead`), which lead the whole site and read larger than every page heading.

| Style | Size | Line height | Weight | Notes |
| --- | --- | --- | --- | --- |
| Hero display (home hero H1) | 34px mobile / 52px desktop | 1.1 | 700 | The one size above the scale; one phrase may be italic gold |
| Hero sub-line | 17px mobile / 19px desktop | 1.5 | 400 | Cream at 85% over the hero photograph |
| Display (page hero H1) | 22px | 1.3 | 700 | Same size as every heading; one phrase may be italic gold |
| H1 | 22px | 1.3 | 700 | |
| H2 | 22px | 1.3 | 700 | Section titles |
| H3 | 22px | 1.35 | 600 | Card titles, semibold |
| Lead / hero sub-line | 16px | 1.55 | 400 | `--ink-600` or cream on green |
| Body | 15px | 1.65 | 400 | Max width 65ch |
| Small / caption | 13px | 1.5 | 500 | |
| Button | 15px | 1 | 700 | Not uppercase |
| Eyebrow / label | 11px | 1.2 | 700 | Uppercase, 0.12em tracking, gold-600 |

Tailwind's built-in `text-sm` (13px), `text-base` (15px) and `text-lg` (16px) are remapped onto the same scale in `globals.css`, so a stray default utility never reintroduces a size the contract doesn't have.

**Rules**

- Sentence case everywhere. Reserve ALL CAPS for the wordmark and eyebrow labels.
- Hero headlines can emphasize one phrase in gold (e.g. "planned for your *whole month*").
- Keep line length 45 to 75 characters.
- Hierarchy is weight-led: never make a heading outrank another by size — use weight (700 vs 600) or colour. The home hero's display line is the single exception, sized above every page heading on purpose.
- Section headings use a short two-tone green and gold underline aligned to the heading, centered when the heading is centered.

---

## 5. Layout and Spacing

**Grid:** 12 columns, max container 1200px, 24px gutters (16px mobile). Content-heavy text blocks max 720px.

**Spacing scale (4px base):** 4, 8, 12, 16, 24, 32, 48, 64, 96, 128.

| Context | Value |
| --- | --- |
| Section vertical padding | 96px desktop / 56px mobile |
| Card padding | 24px to 32px |
| Gap between cards | 24px |
| Heading to paragraph | 16px |
| Paragraph to paragraph | 16px |

**Breakpoints:** 480 (small phone), 768 (tablet), 1024 (laptop), 1280 (desktop). Design **mobile-first**; most users arrive from WhatsApp and phone links.

**Radius:** Soft and rounded to echo the logo.

| Token | Value | Use |
| --- | --- | --- |
| `--r-sm` | 8px | Inputs, tags |
| `--r-md` | 16px | Cards |
| `--r-lg` | 24px | Hero image, large panels |
| `--r-pill` | 999px | Buttons, chips |

**Elevation (soft, green-tinted):**

- `--shadow-sm`: `0 1px 3px rgba(26,75,54,.08)`
- `--shadow-md`: `0 8px 24px rgba(26,75,54,.10)`
- `--shadow-lg`: `0 16px 40px rgba(26,75,54,.14)`

---

## 6. Components

### 6.1 Buttons

| Variant | Light bg | Dark (green) bg |
| --- | --- | --- |
| **Primary** | bg `#1A4B36`, text cream, hover `#256349` | bg `#F1C361`, text `#1A4B36`, hover `#D9A93F` |
| **Secondary** | 2px green border, green text, hover green-50 | 2px gold border, gold text, hover rgba(gold, .12) |
| **Text link** | Green, underline on hover, arrow icon | Gold |

- Pill shape, 52px tall (44px min on mobile), padding 0 28px. A **small** size exists for tight surfaces, 44px tall with 20px padding and `--text-caption`-scale type — the smallest pill the design allows, used on the product cards (§6.15).
- Focus ring: 3px `--gold-400` with 2px offset (on light: 3px `--green-500`).
- One primary button per section. Pair with one secondary.
- **WhatsApp actions.** Every "message the kitchen" button opens WhatsApp through one helper, `whatsappHref` in `src/utilities/whatsapp.ts`, which reads the number from the footer global, sends digits only to `wa.me`, and prefills the opening line. The button carries the filled WhatsApp glyph (`WhatsAppIcon`, in `src/components/WhatsAppIcon`) and reads **Message us on WhatsApp**. When the footer holds no number yet, the button falls back to the contact page and reads **Message us**.
- **Standard CTA labels (from copy):** Message us on WhatsApp, Message us, Contact us, Talk to us, Ask us a question, How it works, Common questions.

### 6.2 Header / Navigation

- Sticky, and transparent while the page sits at the top: the band that opens a page runs up behind it, so the bar has no fill of its own there and its words turn cream and gold over a dark band, or stay green over cream. Once the page scrolls it becomes a solid `--green-900` bar with a gold wordmark, gold links, cream text and a 1px `--green-800` bottom edge. A page that opens on a photograph or a green field marks that band `.opening-band` (`src/app/(frontend)/globals.css`), which pulls the band up behind the bar and hands the bar's own height back as padding, so nothing inside the band moves.
- Above it, a slim `--gold-400` announcement strip: one or more CMS-managed messages move across the strip in bold deep green text, with gold fades at both edges and a dismiss control at the right. The marquee pauses on hover and lays all messages out in a static row while a link has keyboard focus; under reduced motion it always shows the static row. It pins together with the bar so the bar sits directly under it.
- Left: horizontal logo. Center/right: the menu links from the **Website → Header** global — today Home · About · Contact, seven at most (the seventh is the cart link staff add in Site chrome; on desktop the search link reads as a pill-shaped search field beside the menu and actions, and the cart stays in the right-hand action group with its live count; on mobile the search link fills a second row under the logo and actions; the field suggests up to six matches as you type, grouped, in a combobox with a *See all results* row at the foot, and without JavaScript it is a plain form that opens `/products?q=`). **About** also sits in the footer's Explore column; the header and footer are Payload globals, so the live list is whatever they hold. Desktop links carry the animated `.header-link` underline (a 2px pill in `currentColor`, wiping in from the left over 200ms on hover or focus) which stays on the link for the page you are on (`aria-current="page"`); in the drawer the current page's row turns cream over a soft wash. The cart's count badge zooms in whenever it changes.
- The bar's controls hovers use a soft wash of the text colour itself (`hover:bg-current/10`), so the same class reads green on the cream bar and gold on the dark one; the scrolled bar lifts on a green-tinted shadow, and every control yields a little while pressed (design.md §9). All of it is switched off under `prefers-reduced-motion`.
- Right: no primary pill — the page's own calls to action carry the primary weight, so the bar never competes with them. It holds the account links: signed out, a quiet **Sign in** (icon only on the narrowest screens) and a **Sign up** beside it from the `sm` breakpoint up. Signed in, that control becomes an account menu — the customer's first name (or **Your account** when Payload holds no name) plus a chevron that turns when the menu is open, opening a small panel that names who is signed in and carries **Your account** and **Sign out**. These are code, never CMS copy, because they reflect session state. Sign out is a quiet form post to `/api/customers/logout`, so it also works without JavaScript and revokes the session row.
- The menu is keyboard complete: ArrowDown/ArrowUp move between items, Home and End jump, Escape closes and returns focus to the trigger, Tab leaves, and a pointer down outside closes it.
- Mobile: hamburger opens a full-height green drawer, gold links, large tap targets (56px). The account links close the drawer: **Sign in** and **Sign up** signed out, **Your account** and **Sign out** signed in, one 56px row each.
- Add a floating **WhatsApp** button (bottom-right) for "send us a message and we'll help you choose".

### 6.3 Hero

The home hero is the image slider (§10.1). Up to five images live in the *Home hero* global (admin, **Website → Home hero**); banner alt text comes from each Media record. The same global manages the three photos below the slider, with an optional site-path or HTTP(S) destination per image. The visible heading follows the photo gallery as HTML, not only as text baked into the banner. Do not invent eligible products or portion sizes in banner artwork. Saving the global revalidates both sections. If no image is configured, the built-in kitchen photograph keeps the home page from opening on a blank space.

- A rounded, constrained image banner sits on a white section below the navbar. The contact action sits at the start of the category section, before its heading.
- The white section has 2rem of top space after the deep green navbar; the image panel is inset from the page edges.
- Wide promotional banners preserve their full message with `object-contain`; the fallback kitchen photograph may fill the frame. The first image loads with the document, and later slides load when needed.
- The heading and offer conditions remain available to assistive technology even when the image is decorative.
- Controls sit over the lower edge of the banner: gold dots (44px hit areas around an 8px visible dot), pause/play, and previous/next. A single image shows no controls. Visitors can also swipe or use the arrow keys. Rotation stops on hover, focus, a hidden tab, or a reduced-motion preference.

### 6.4 Category cards (four food types)

- Category images use the local food photos listed in `src/utilities/homeCopy.ts`.
- 4-up grid desktop, 2-up tablet, 1-up mobile (horizontal swipe optional).
- Card: white, 16px radius, 1px line border, tinted icon circle (category tint), H3 title, 2 to 3 line description.
- **Diabetes-conscious card** carries a small inline note: *"Food option, not medical advice."*
- Hover: lift 4px, `--shadow-md`.

### 6.5 Tables (routine, situation and how-it-fits tables from the copy)

- Header row `--green-100`, bold green text. Row dividers `--line`. Zebra optional (`--green-50`).
- 16px radius on the wrapper, `overflow-x: auto` on mobile.
- **On mobile, convert to stacked cards** (label above value) rather than horizontal scroll where there are 3 or fewer columns.

### 6.6 How-it-works steps

The sequence pattern, drawn as one infographic rail rather than a grid of cards (`src/components/StepRail.tsx`): the home page's *How it works* (four steps: Tell us what you need → We plan the week → We cook and deliver → Say if it changes) uses it.

- One `<ol>`; each step a gold circle (`--gold-400`) carrying its number in `--green-900`, bold and `tabular-nums` so the figures line up. The numeral is a reading aid and stays out of the accessibility tree; the list carries the order for a screen reader.
- A dashed `--green-200` track runs through the circle centres, starting and ending half a column in from the edges, so the rail takes any number of steps without a class per count. The circles are opaque and sit over the track, which is what hides the stub of line behind each one.
- From `lg` the rail runs horizontally with a chevron in each gap, breaking the track so the eye is carried left to right. Below that it turns vertical: the circles stack down the left and the track runs from one to the next.
- Under every circle a bold title and its one-line description, centred from `lg` up and capped at 34ch so a line never runs wide.
- The home page sets the rail on the tint band, so it reads as the order drawn out rather than four more cards between two white sections. The rail takes the band colour so its chevrons break the track cleanly.

### 6.7 "What makes us different" list

Six reasons on the white band, drawn as one bento rather than a grid of equal cards (`src/components/home/Benefits.tsx`). The section is bracketed by the four food-type cards above it and the product shelf below, so a third grid of identical boxes would read as filler.

- A three-column grid from `lg` up, in the copy's order: wide, tall, small, small, wide, small (held in `TILES`). The tall tile is one column wide and two rows deep, which lets the two small tiles sit underneath the first wide one; every cell of the three rows is filled, so the block interlocks instead of stacking in bands. Two across on a tablet, one on a phone, where the tiles simply stack.
- Three of the six carry a photograph, and they take the wide and the tall tiles — a photograph is what makes a big tile worth being big. Each is a `next/image` with `fill` under a bottom-dark scrim (`from-green-900/95 via-green-900/60 to-green-900/10`, the same scrim the product card uses), rounded 16px, with cream copy sitting in the bottom third where the scrim is heaviest, so the words clear AA over any part of the picture. Each tile passes its own `sizes`, so a narrow tile never pulls the pixels a wide one needs.
- The other three are plain cards: `--card`, 1px `--line`, 16px radius, `--shadow-sm`, ink copy.
- Every tile leads with its icon in a 44px chip — `--gold-400` with a `--green-900` glyph on the photographed tiles, `--green-100` with a `--green-700` glyph on the plain ones — instead of a number, because the reasons are not a sequence and numbering them implied an order that does not exist.
- Tiles hold a minimum height (14rem, 16rem from `lg`) and pin the icon to the top and the words to the bottom, so the block keeps one rhythm whatever the copy length runs to.
- The icons and the photographs are decorative — the words carry the claim — and stay out of the accessibility tree. The copy lives in `src/utilities/homeCopy.ts` (`BENEFITS`, `BENEFITS_INTRO`), and the photographed reasons avoid the kitchen photo the welcome section above already shows.

### 6.8 FAQ accordion

- Question in bold body type (15px, weight-led per §4 — never the 22px heading size), round icon control right: a plus when closed, a minus when open. Open state: green-50 background. First item open by default.
- Smooth 200ms height transition. Keyboard accessible (`button` with `aria-expanded`).

### 6.9 Notice / disclaimer block

Used for medical, allergy, diabetes, child nutrition and goal disclaimers, wherever a claim is made.

- Background `--gold-100`, 1px `--gold-300` border all round, 16px radius, info icon. (A thick coloured side-stripe was dropped: it read as a generic alert, not as part of the band.)
- Title in bold ("A note on your goals", "Important, from one parent to another").
- Text size at least 16px. **Never use tiny grey print.**

### 6.10 Forms (profile and enquiry)

Fields: Name, Phone, Email (+ message for enquiries); address lines 1 and 2, city, state, pincode and food preference for the account's delivery details.

- Labels above inputs, 16px; inputs 52px tall, 8px radius, 1.5px `--line` border, focus 2px green + soft ring.
- Inline validation, plain-language errors ("Please enter a 10-digit mobile number").
- Address and phone are required on save (never store half an address); the food preference is optional and explains itself in one line under the field.
- Every public form posts without JavaScript: a plain HTML form, server-side validation, and errors answered with one plain sentence.

### 6.11 Final CTA band

- Deep green, centered H2 (cream), one line of copy, gold primary + outlined secondary button.
- Closes about, the products pages and every policy page. **Not on the home page**, which opens with its action in the hero and ends on the FAQ and the footer instead (§10.1).

### 6.12 Footer

- `--green-900`, logo in gold, short tagline, columns: Explore (About us, How it works, FAQ), Policies (Delivery, Refunds, Cancellation, Terms, Privacy), Contact (phone, email, WhatsApp, address).
- The field photograph (`/images/footer-field.jpg`, a green field at first light) runs full-bleed behind the footer with no scrim, anchored to its bottom edge so the crop keeps the crop rows and the sun. The footer's words flip to the light-surface palette to read on it: type in `--green-700`, the logo, icons and column headings in `--gold-600` (never `--gold-400` on a light surface), and the two small-print lines at the very bottom bold in cream so they sit on the green field, not on the sky.
- Every line reads semibold (600): the weight sits on the `<footer>` element, so the tagline, link labels and address inherit it over the photograph. The column headings (`--text-eyebrow`) and the two small-print lines keep their own heavier weights.
- Small line: *"Our meals are food options and are not a substitute for medical or nutritional advice."*
- The footer is the page's closing breath, taller than a content section: 80px of clear space above and below the columns on mobile, 112px on desktop, with the small print in its own quieter band below the hairline.
- Policies must be a visible footer group (the copy promises published terms).

### 6.13 Sign-in and account pages

Utility screens, not campaign pages. The four account screens drop the site header and footer and fill exactly one viewport with no page scroll, so the menu, the pill and the WhatsApp button do not compete with a password field; the content pages keep them. They reuse the Button and list primitives.

**Sign in (`/sign-in`), Sign up (`/sign-up`), Forgot password (`/forgot-password`), Reset password (`/reset-password`)**

All four share one frame and fill exactly one viewport (`h-dvh`, `overflow-hidden`): the kitchen's food is the backdrop and everything a person types sits on a cream sheet in front of it. From `lg` the photograph (`/images/hero-table.jpg`) fills the whole viewport under a `green-900` scrim that darkens from the left, and the sheet docks to the right, inset 16px from the top, right and bottom edges, with rounded corners and a soft shadow, 32rem wide (35rem from `xl`). The logo, linked home, sits in a cream pill at the photograph's top left; one quiet *"Back home"* link sits at the top of the sheet. Below `lg` the photograph shrinks to a short strip (160px; 144px under `short`, 80px under `shorter`) carrying the logo and the *"Back home"* link in cream, and the sheet rises 24px over its lower edge with rounded top corners, so a phone opens on food rather than on a bare form. The sheet scrolls on its own when a form is taller than the room left (sign-up on a small phone), never the page. On a phone the form starts at the top of the sheet; from `lg` it centres while there is room. The two-halves split with a flat cream half was replaced by this sheet in November 2026: it kept the photograph off phones entirely. The photograph carries, along its bottom left and clear of the sheet, the gold eyebrow *"Your account"* (`--gold-400` is allowed here, on the dark scrim), the Fraunces line *"Your details, always in reach"*, one paragraph of context and three short reassurance points as cream chips; these are desktop only.


- The shrink rules: two height variants, `short` (under 66rem tall) and `shorter` (under 44rem), drop the fields from 52px to 44px, tighten the gaps, the divider and the half's padding, and shrink the intro. The threshold is set by the tallest form: sign-up with Google switched off needs about 1040px of viewport before the roomy spacing fits without a scroll. The form column centres itself while there is room and starts from the top once there is not, so a scroll never hides the heading; if even that cannot fit, a phone in landscape say, the column scrolls on its own rather than the page, so nothing becomes unreachable.
- The photograph half is presentational only. It is never the way into anything: the form is. Its headline is a `p`, not a heading, so each screen's real `h1` stays first in reading order.
- Exactly one primary action per section: the email and password form. Its submit button is a pill at least 44px tall, and it is the only primary control in the form half.
- Fields carry a leading Lucide icon in `--ink-400` — mail on the address, lock on the password — and every password field carries a show/hide toggle: a 44px button, `aria-pressed`, with a label that changes between *"Show password"* and *"Hide password"*.
- Google is the second way in: a **Continue with Google** button carrying the four-colour Google mark, styled `secondary` and sitting below an "or" divider, so the frame never shows two competing primaries. When `GOOGLE_CLIENT_ID` is unset there is no divider and no button at all, only one plain line under the form saying which way in is available (*"Google sign in is not switched on yet. Use your email address and password."*); an "or" with nothing on the other side reads as a broken promise.
- Both sign-in and sign-up render the same form. Only the copy differs — signing in with Google creates the account if it does not exist, so the two screens are one flow seen from two directions. Sign-in is headed *"Your account, in one place"* and says *"Sign in to keep your details with us and to reach the kitchen faster."*; sign-up is headed *"One account with the kitchen"* and says the account saves your delivery details and food preference for next time. The brand half's title is *"Your details, always in reach"* (copy in `src/components/CustomerAuth/copy.ts`).
- Sign-up carries one extra field: a native `<select>` labelled **Food preference (optional)** — no preference, vegetarian, vegan, eggetarian, non-vegetarian — with one line under it (*"The kitchen reads this, and you can change it later."*) explaining the kitchen reads it. It is a native select, not the Radix one, because this form must keep posting without JavaScript. Sign-in never shows it.
- Password rules are stated up front rather than revealed as errors: a hint under the password field reading *"At least 10 characters."* on both account screens, and again on reset.
- One quiet line under a hairline below the form, reading like small print rather than a notice: *"We use your email address to keep your account and to send you messages about your orders. Nothing else."*
- Each account screen links to the other with one quiet line — *"New to UNAVE? **Sign up**"* and *"Already have an account? **Sign in**"* — so neither is a dead end.
- A forgotten password is one quiet link opposite the password label on sign-in: *"Forgot your password?"*.
- Errors are one plain line above the form, never a full red banner: *"That sign-in didn't finish. Please try again."* Use the neutral error tone, not the destructive color on a button, because nothing was destroyed. Every failure lands on `/sign-in`, whichever screen started the attempt, because signing in works for a customer who has never signed in before.
- Field errors are the exception: a rejected email or short password is reported under the field it belongs to, in `--error`, with `role="alert"` and `aria-invalid`, and the field border and focus ring repaint. The rules are one shared Zod schema (`src/auth/password/schema.ts`) used by both the browser and the Payload endpoints, so the two can never disagree about what is acceptable. The form carries `noValidate`, so the browser's own `required` and `type="email"` checks cannot swallow the submit event and hide Zod's messages; a field stays quiet while it is first typed in, is checked when it loses focus, and from then on its message follows every keystroke and clears as soon as the value is right. Every public form that takes typed input does this through `src/utilities/useLiveValidation.ts`, which adds `noValidate` only after hydration so the native checks still apply with JavaScript off.

**Account (`/account`)**

- Heading is the customer's own greeting, then one line of context: *"Your details, in one place, and how to reach the kitchen."*
- One tab row under the heading holds the page's three views: **Details**, **Delivery** and **Orders**. Each tab is an icon and one word in a 44px pill; the current one fills `--green-900` with cream text and is marked `aria-current`. The tabs are real links carrying `?tab=` rather than a script, the first view being the plain `/account`, so a view can be shared or bookmarked, it stays open while the delivery form saves, and the page works without JavaScript. The row is a compact pill group rather than a full width bar, and it scrolls sideways rather than wrapping on a narrow phone. Only the chosen panel renders, so the page is one piece of work at a time instead of three stacked cards.
- **Details** is read only: name, email, sign-in method and the member-since date, plus one quiet line telling a Google-only customer to use *"Forgot your password?"* to set a password.
- **Delivery** is the one editable view: phone number, address lines 1 and 2, city, state and pincode, then a **Food preference** select beside the pincode. Address and phone are required on save (never store half an address); the preference is optional and explains itself in one line under the field. One **Save details** primary action, per-field errors under the field they belong to from the shared Zod schema (`src/utilities/customerProfile.ts`), and one quiet green *Saved* line when it lands ("Saved. We use these details when you order."). Autofill uses the standard `tel`, `address-line1`, `postal-code` hints.
- **Orders** is the paid order list described in §6.15, read only when that view is open, and always for the customer the session names. Each row ends with the two request buttons, so stopping or pausing a plan happens where the order is.
- Two columns from `lg`: the tab row and its panel in the main column, and a 20rem sidebar carrying a **Need a hand?** card linking to *About the kitchen* and *Message us*, with one quiet line pointing at Sign out in the header's menu.
- **Sign out** is not a control on this page. It lives in the header's account menu, so there is one control in one place rather than two competing ones.

These screens are `noindex, nofollow` and are never cached.

### 6.14 About and contact pages

**About (`/about`)** — static content in a server component, copy in `src/utilities/aboutCopy.ts`:

- Hero: the deep green band with swoosh, gold-accented headline, one CTA to `/contact`, three trust chips. The kitchen photograph (`/images/kitchen.jpg`) runs full-bleed behind it and loads with `priority` as the page's one above-the-fold image.
- Story: `Why we started UNAVE`, three short paragraphs on a cream band, with the morning-prep photograph beside them from `lg` up (rounded 16px, real alt text — it is content, not decoration; the hero band photos stay decorative with empty alts because the words carry the meaning). Because the story mentions cooking around diabetes, the gold notice block (§6.9, shared `Notice` component) sits directly below it.
- Values: `What we stand for`, four icon cards on the tint band.
- How we work: three numbered steps on white, ending on the promise that a person who cooks here answers.
- Final CTA band: green, one primary (`Message us on WhatsApp`) and one secondary (`Message us`).

**Contact (`/contact`)** — `force-dynamic` (it reads the query string for the form's answer), copy in `src/utilities/contactCopy.ts`:

- Hero: the same green band; the headline comes first and the line naming the brand and the city sits under it inside the `h1`, never as an eyebrow above. When the footer global holds a WhatsApp number, the hero carries one gold **Message us on WhatsApp** button, full width on a phone — the page's connect action. The CTA-band photograph (`/images/band-cta.jpg`) sits behind it, `priority` loaded.
- **Layout**: the form comes first, on a white panel (24px radius, `--shadow-lg`) that rises into the band's lower edge, so a server error or the sent state is seen without hunting. From `lg` it takes 7 of 12 parts and **Ways to reach us** and **Where we deliver** run beside it; below that they follow it. With neither, the panel sits alone at 48rem.
- **Ways to reach us**: one divided list, not a card grid, of up to three ways (WhatsApp, Call the kitchen, Email) built from the footer global's contact group — the same place the footer's contact column reads, so the kitchen edits the details once. Each row is one large link: a green round icon chip, the title, the raw number or address, a plain note, and a verb CTA line (`Message us on WhatsApp`, `Call the kitchen`, `Write to us`). WhatsApp links go through `whatsappHref` and carry the filled glyph (§6.1). Only configured ways render; with none the whole list disappears and the form is the way. The address, if set, is a quiet line under the list.
- **Send a message**: the enquiry form (§6.10 fields: name, phone optional, email, message), a plain HTML `method="post"` form that works without JavaScript. Labels above inputs; the auth screens' field styles, 52px tall, with an `--ink-400` border and `--ink-600` placeholder so both meet AA on white. One primary action (`Send message`, the 52px pill), with *"We use these details only to answer you, and never pass them on."* beside it, under it on a phone.
- The form's honeypot is visually hidden and skipped by keyboard and screen readers; a script that fills it gets the success redirect and sends nothing.
- On `?sent=1` the panel's form is replaced by the confirmation state: a success-toned check, `Thank you — we have it`, the reply promise, and the WhatsApp CTA again. On `?error=` the form renders one plain sentence (`contactError` maps the endpoint's codes), never a field-by-field wall.

Enquiries are stored in the `enquiries` collection (staff read in the admin, one row per message, an `Answered` checkbox to triage) and the kitchen is emailed through `sendSystemMail` with the enquirer's address as reply-to. A failed or unconfigured mail never fails the enquiry.

### 6.15 Store (products, checkout, orders)

Added with the products and payments feature (spec 0007). Copy lives beside each page (`productsCopy.ts`, `productsCategoryCopy.ts`, `cartCopy.ts`, `checkout/copy.ts`, `order-placed/copy.ts`); money is always shown through the shared `formatPaise` paise formatter, never hand formatted. The store pages read live data on every request, so nothing in this section is ever cached.

- **Products (`/products`)** — indexed and listed in the sitemap (a search or filtered view stays `noindex`, §6.19), and laid out like a category page: the green hero band over a photograph, breadcrumbs, gold-accented headline, and one primary pill (*Browse the products*, anchored to the grid). The grid is the one product card used everywhere products are listed (`ProductCard`, `src/components/Store/ProductCard.tsx`; the home page's Best sellers and *More from the kitchen* use it too): a white card with a soft shadow, a square photo on a soft green frame, the name (the card's one link and tab stop; the photo opens the same page), the price it leads with in green-700 — the flat price for a one-time product or a combo, or the cheapest per-day rate (*From ₹59 a day*, floored to whole rupees so the lead never promises more precision than the totals carry) for a plan, with the struck-through old price and a gold-100 *N% OFF* pill when a one-time product is on offer — and **Add to cart** (primary) and **Buy now** (secondary, straight to checkout) as small pills pinned to the card's foot, so a row keeps its buttons level. Both are plain POST forms to `/api/cart/add`, so they work without JavaScript; with it, Add to cart stays on the page and confirms with a check and *Added*. The audience (Kids, Adults, Special), a combo's item count and a gold **Paused** pill ride small on the photo's top-left; a paused product keeps its price and has no buttons. The card lifts 4px on hover. The photo is the product record's `image`; when the kitchen has not uploaded one, the card falls back to a branded placeholder (`/images/product-placeholder.jpg`, the gold wordmark on deep green), so a card is never a blank box. Shelves and the related row run 2 / 3 / 4 columns; Best sellers runs 2 / 3 / 5. The gold notice block (§6.9) sits under the grid explaining what *paused* means: a paused product keeps its place in every sort rather than being hidden, and every sort leads with the products to buy. A one-time product carries no kind label; meal plans and combos keep theirs. Above the grid sit the range tiles (All and the three categories), and nothing else: the shelf's filter bar (search, filters, price and sort) never shows on this page, not even for a search from the header. A search (`?q=`) opens like a category page over the same photograph: a *Search* breadcrumb, *Results for “podi”* as the gold-accented headline, a lead line that says how many products matched (or, when none did, says so and points to the ranges and WhatsApp with no button to an empty grid), *Browse the results* as the one pill, and the three shelves offered as links under the grid. Meal-plan and article matches sit as quiet link lists under the grid too. Above the cards one quiet line says where in the shelf the page sits (*Showing 1–12 of 30 products*); twelve products to a page, with the blog's numbered pager (§10.4) under them. All of it reads and writes the address, so any view of the shelf can be linked, bookmarked and reloaded (§6.19). Two empty states, so the words never lie — one when the filters matched nothing, offering *Clear all*, and one when the shelf has nothing on it, a quiet card with a **Message us on WhatsApp** secondary action, never a dead end. The ordering questions, beside a photograph, close the page.
- **Product page (`/products/<slug>`)** — two columns from `md`. **Left** (7 of 12 columns from `lg`): the photo gallery (`ProductGallery`), one large square photo in a soft rounded frame with a medium shadow and, when there is more than one photo, a strip of thumbnails beside it (along the bottom on a phone); pointing at, focusing or choosing a thumbnail shows that photo, the active one ringed in gold, and a caption names what is on show. The gallery is pinned (`md:sticky`); a paused product carries a gold **Paused** chip on the photo. **Right**, in reading order: the category chip (a light green link to that category's page) and audience chip; the name as the page heading in green-900 at 36px extra-bold (28px on a phone); one quiet line with its kind, subcategory and availability (*Available to order* with a green dot, or *Paused for now*); a combo's saving (*Bought separately* struck through and a *You save* pill) when the combo really is cheaper; then, behind a hairline, the buy panel — the price shown once at 34px extra-bold (a plan's per-day rate with its total under it, or a one-time product's flat price with the old price struck through and an *N% OFF* pill), every duration as a full-width radio row carrying its name, days, total and per-day rate (native radios, so every duration renders without JavaScript, and choosing is comparing), the full width **Add to cart** pill posting to `/api/cart/add`, and the secondary **Message us on WhatsApp** pill. Then **What you get** (the check-marked points) and, on a combo, **Included in this combo (n)**. On a phone everything stacks, gallery first. The breadcrumb ends with the product's own name as the current page.
- **Benefits, under the description.** When the kitchen has written any (up to six in the admin), they take their own deep green band (`--green-900`), the one dark moment between the white product section and the tint *More from the kitchen* band. A centred cream title, *Benefits of <product>*, carries the product's name in `--gold-400` (gold as text only ever on green) and the gold swash under it. Each benefit sits behind a 1px gold rule at 35% and leads with a small filled gold sparkle (decoration only), then its title in cream extra-bold, sentence case as typed, and an optional single line in cream at 80%. The columns follow the count so rows fill: one stands alone, centred, with no rule; two and four pair up (four runs four across from `lg`); three, five and six run in threes from `lg`; a phone stacks them (`src/components/Store/ProductDetail/Benefits.tsx`).
- **A combo shows what is inside it with pictures.** Each item is a row card: its own photo at 96px (the branded placeholder when it has none), its name, its kind and duration (*Meal plan · One week, 5 days*), and an arrow; the whole row links to that item's own page. When the combo has no photo of its own but two or more of its items do, the main frame becomes a collage of those photos — two side by side, three as one tall and two stacked, four as a grid — instead of the placeholder. The route reads a combo at depth 2 so its items' photos arrive with it; every other product keeps the lighter depth 1 read.
- Below the columns, on its own tint band, the rest of the same shelf appears as cards under a **More from the kitchen** heading: up to three related products from the product's own category, newest first, this one left out. On a phone the photo comes first, then the reading column, then the related band. Anyone can look, no account asked for, and live data means a price the kitchen edits is here the moment it saves. A product slug can never be one of the three category values (spec 0008, AC-7), so `/products/<slug>` and `/products/<category>` share the one route without ever colliding, and every product page is listed in the sitemap. A paused product still renders in full with its durations and prices readable and nothing to add, plus the paused notice.
- **Product category pages (`/products/[category]`)** — one page per category (ready to cook, ready to eat, fresh from produce), served by one dynamic route, reusing the products page's green band and card grid. The shelf is the same one `/products` renders (§6.19), so the page carries the same search, filters, sort and pages — with the category pinned: the page *is* the category, so it is never offered as a filter and the address can never widen the shelf past the page it is on. Both empty states (an empty category, or a filter that matches nothing) are centered cards under the controls.
- **Header cart control** — always present. Staff may add a link to `/cart` in Site chrome to choose its label and its place in the drawer, and the header recognises that address and renders the live line count beside the label; a header with no such link still shows the control with the default `Cart` label. On the desktop bar it is presented in the right-hand action group, beside the search control, rather than in the middle of the menu; the mobile drawer keeps it as a row of its own (appending one when the menu list has none). The count reads the cart cookie, which is readable by JavaScript on purpose and carries nothing private, so adding a line updates it instantly with no request. Without JavaScript the label still links to the cart; only the number waits for hydration.
- **Cart (`/cart`)** — `noindex, nofollow`, and no account needed to look. The cookie names a product and a duration per line; every title, day count and price is read from the live product records here. Each line is a row with the product title, duration and days, its price, and a quiet **Remove** pill that posts to `/api/cart/remove`, so the page works without JavaScript. The total sums the usable lines under a rule, and one primary **Go to checkout** pill sits beside a quiet *Keep browsing products* link. An empty cart is one card with a **Browse the products** pill, never a dead end. A line whose product left the menu, is paused or lost its duration is marked **No longer available**, excluded from the total, and blocks checkout until it is removed; the sentence above the list says so.
- **Checkout (`/checkout`)** — `noindex, nofollow`, signed in customers only; the guard carries the checkout address through sign in, and the cart cookie survives the round trip untouched. Two columns from `lg`: the form (name, phone, address, city, state, pincode, food preference, optional note) prefilled from the saved profile but editable for this order alone, and a summary card listing every line with its duration, days and price, and the **To pay** total. Under the total, when staff have written one in **Website → Delivery areas → Checkout delivery note**, a small green-50 panel with a green-200 border and 8px corners, headed *Delivery Note* (truck icon in green-700, text in ink) carries it with its line breaks kept; an empty note shows nothing. One primary action: **Pay for the order**, which opens the Razorpay popup for the whole basket. An empty cart, including an old shared link, shows one plain sentence and a **Browse the products** pill; a stale line shows one sentence and a **Review your cart** pill, never an empty form. Gateway messages appear as one plain line in the gold tone, never a red banner.
- **Order placed (`/order-placed/[id]`)** — `noindex, nofollow`, owner only. The confirmation leads on a deep green band (`--green-900`): a 64px gold-400 disc with a green-900 check, *Your order is confirmed* in cream extra-bold (40px, 28px on a phone), one honest sentence about what happens next in cream at 80%, and three outlined cream pills with the order number, the paid date (Indian time) and the amount paid in gold. The white receipt card rises over the band's lower edge (`--shadow-md`, 16px radius): every line in the snapshot with its price, the amount paid large in green-900, then a green-50 panel with a green **Paid** pill, how it was paid (only what Razorpay sent, e.g. *Visa debit card ending 0153* or *UPI · name@bank*) and the payment id as the receipt. Beside it from `lg`, below it on a phone: *Delivering to* (the address as entered at checkout) and *What happens next*, three steps with the first already ticked. Back to the account is a quiet link, *Browse the products* the primary. An order row exists only once a payment is captured, so this page has no pending state.
- **Account orders list** — the account's **Orders** view (§6.13), in a card with its own heading, newest first. Each row: the amount as a link to the receipt, a green **Paid** pill, every product and duration as one plain sentence, and the payment id. No delivery date appears here: the kitchen sets the start day itself and tells the customer by message, so a date the customer cannot act on does not belong on the row.
- **Cancellation and pause requests** — every order row ends with two quiet secondary pills, **Request cancellation** and **Request to pause**, each opening its own modal. The modal is a native `<dialog>`, so the browser supplies the focus trap, the Escape key and the inert page behind it, and only the scrim is ours (`.request-dialog::backdrop`). It holds the heading, one line of context, a required **Reason** textarea, one primary **Send request** and one quiet **Not now**; a pause adds **Pause from** and **Resume on** date fields, and the resume day has to come after the pause day. Nothing about the order changes: a paid row is the receipt, so the ask is written as its own row in `order-requests` for the kitchen to answer and mark handled. The rules are one Zod schema (`src/utilities/orderRequest.ts`), run in the browser and again in the server action, which reads the customer from the session and proves the order is theirs. One open request is allowed per order and kind: while it waits, the button becomes a pale gold pill reading *Cancellation requested* or *Pause requested*, and a repeat sends nothing. On success the dialog itself confirms (*Request sent*, then **Close**).

### 6.16 Admin panel (Payload)

The admin is a staff tool rather than a customer surface, and it wears the brand without pretending to be the site. It is themed in one file, `src/app/(payload)/custom.scss`, by overriding Payload's own variables instead of rewriting its components:

- **Colour** — Payload's neutral `--color-base-*` scale becomes the UNAVE warm greys, from cream white at `0` to green black at `1000`. Payload reverses that one scale for dark mode, so light and dark are branded by the same definition. Green carries `success`, gold carries `warning`, and errors stay a warm brick that reads on white and on deep green.
- **Type** — Fraunces and Inter load from Google Fonts in `custom.scss`, which points Payload's `--font-body` at Inter and `--font-serif` at Fraunces. (A provider component registered under `admin.components.providers` cannot reliably resolve through the dev import map, so the stylesheet route is the one the admin actually wears.)
- **Shape** — `--style-radius-s/m/l` are 6/10/16px, tighter than the site's pills, because the admin is a working tool.
- **Brand moments** — sign in is the deep green band with a gold-edged card and Fraunces headings, the sidebar is green tinted with uppercase groups and a gold bar on the active item, and enabled primary buttons are green in light mode and gold in dark. The dashboard opens with a short UNAVE welcome and four desk links (Orders, Enquiries, Products, Customers) rather than Payload's template instructions, and three desk widgets sit above the collection cards: orders paid today (with the rupee total), open customer requests (cancellations and pauses), and messages still to answer. The widgets are Payload's experimental modular dashboard (`admin.dashboard` in `src/payload.config.ts`) — server components in `src/components/Admin/Widgets` that query through the local API and wear Payload's `card` class, so the `custom.scss` theme colours them for free. Staff can rearrange or resize them; the configured layout is only the first visit. "Today" is measured from midnight IST, the kitchen's day, not the server's own timezone. The header's top-right slot holds the staff chip (`src/components/Admin/UserMenu`) — `admin.avatar` points at it — with a menu offering *Account* and *Sign out*; Payload's stock default there is a gravatar image with no fallback, which renders as an empty box whenever gravatar.com is unreachable. The sidebar's bottom controls carry no user control (`logout.Button` is the empty `src/components/Admin/NoSidebarLogout`, replacing Payload's bare log-out icon) — one user control, top-right, is the rule. Payload UI components imported inside admin customs come from the `@payloadcms/ui` root, never subpaths — the root barrel inlines its own providers, so subpath imports hold different context objects and hooks like `useConfig` come back empty. An order opens on a plain summary rather than form inputs (`src/components/Admin/OrderSummary`): every line read by its kind — single item, size, combo, meal plan, or a built subscription with its picks under their option groups and a **Trial** tag — then the customer, the delivery and any pause or cancellation requests. Only values the order holds are shown, never placeholders. The payment sits in the sidebar above **Deliveries start on**, the one field staff can edit: what Razorpay sent when the payment was confirmed (method, UPI id, card network, type and last four digits, bank or wallet, bank reference, fee and GST, payer email and phone), the Razorpay order and payment ids, and the paid time. The order keeps those details in its `payment` group, written once by the browser return or the webhook; it never keeps a card's IIN or the cardholder's name.
- **Money** — staff read and type rupees. `RupeeField` (with `RupeeCell` for list columns) shows rupees and still stores paise, so the database and the gateway are never touched.

### 6.17 The 404 page

The page lives at `src/app/(frontend)/not-found.tsx`, outside the `(site)` group, so it draws its own header and footer — an unmatched URL must never land somewhere with no way back. It wears the shared opening band (§6.3): deep green with the swoosh, a gold uppercase eyebrow (*Error 404*), a Fraunces headline with the gold italic phrase (*This page is not on the menu*), and one lead line that says what happened and that the kitchen is still open. One primary pill (*Browse the products*) sits beside one quiet secondary (*Back to the home page*); no account is needed anywhere on it, and every link leads somewhere that sells.

### 6.18 Home photo row

The photo section directly under the home hero replaces the text trust strip. It uses three food photographs from `GALLERY`, with no heading, captions or overlays. Images use descriptive alt text and sit in three columns on desktop, two on tablet and one on mobile, with rounded corners.

### 6.19 Product shelf controls (search, filters, sort, pages)

Added 2026-11-11. `/products` and the three category pages render one shared shelf (`src/components/Store/ProductShelf.tsx`), so a filter behaves the same on all four shelves; the rules live in `src/utilities/productShelf.ts` and the words in `src/utilities/productsCopy.ts`.

- **Everything lives in the address.** Search, filters, price, sort and page together are `?q=&category=&audience=&type=&subcategory=&from=&to=&sort=&page=2`, so any view of the shelf can be linked, bookmarked, reloaded and shared, the back button steps through the views, and the page works with JavaScript off. A parameter the parser cannot believe is dropped rather than raising an error page, and any change except the page itself starts the shelf over at page one.
- **The bar.** No card: the controls sit directly above the grid as one slim search bar, so the shelf stays the page's subject. Left to right it is the search field, the facet selects, the price range, the sort and the two actions, all in one plain `GET` form that wraps only when the screen is narrow. The facets are `<select>`s rather than a stack of pill links: each carries its name as a visible inline label and as its `aria-label`, and leads with *All*, so a facet is one control and every parameter has exactly one home. A choice is applied with *Apply* rather than on change, so the bar needs no JavaScript and no second copy of a parameter can fall out of step with the visible choice. The search, the sort and both price boxes carry their names as `aria-label` only (the price pair a labelled group), which keeps the row to a line, and every target stays at least 44px.
- **One primary action**, *Apply* (a 44px pill); *Clear all* is a quiet link beside it that returns to the bare shelf.
- **Facets.** Category (the three values) and Audience (Kids, Adults, Special). A category page pins its own category and never offers it as a choice. Each category page's "All" tile takes its icon from **Website → Category pages** in the admin, falling back to a grid icon. A homepage subcategory tile sets the hidden `subcategory` slug filter on that category shelf; it stays in the address, result count and pagination, and is preserved when visible controls are applied. *Clear all* removes it with the other filters.
- **Price.** Two number inputs, rupees a day, inclusive at both ends, reading the same number the card leads with: a plan's cheapest per-day rate, or a one-time item's own price. That number is stored on the product as `fromPrice`, in paise, written by a `beforeChange` hook on every save, so the database can filter and sort on it. A product with no price at all — which the admin cannot create — is left out of a price-filtered shelf.
- **Search.** One forgiving index over the site's products, meal plans, published articles and pages, built from the name, the points (the check-marked list), the description, the category and the audience. It tolerates typos and partial words, and ranks by where the words match: a name counts most, then points, category and audience, then the description. Products that are paused or unavailable are never indexed. A search left on the default sort is shown in relevance order; choosing another sort overrides it.
- **Sort.** Newest first (the default), price low to high, price high to low, name A–Z. Every sort keeps a paused product under the ones to buy. A product with no computable price would sort last among the cheap and first among the dear; no such product exists in a valid catalogue.
- **Pages.** Twelve products to a page, numbered, reusing the blog's pager (§10.4) so the site keeps one pagination language: first, last, the current page and one either side, gaps where numbers are skipped, each a 44px target and a real link. A page number past the end steps back to the last real page rather than showing an empty shelf.
- **Words.** A quiet line above the grid says where in the shelf the page sits (*Showing 1–12 of 30 products*). Two empty states, so the words never lie: filters that matched nothing (*Nothing matches those filters*, with *Clear all* and the WhatsApp action), and a shelf holding nothing at all (the products page's own empty card).
- **Search engines.** The filtered views are addressable but not indexable: the canonical always points at the clean shelf, and a search or filter in force sets `noindex, follow`, so the catalogue never becomes dozens of near identical pages. Paging is left alone — those are the same products, linked.

## 7. Iconography and Illustration

- **Style:** Rounded line icons, 2px stroke, round caps and joins (Lucide or Phosphor "regular").
- **Colors:** Green strokes on light, gold on dark, optional tinted circle (48px) behind.
- **Meal slot icons:** Sun/sunrise (Breakfast), bowl or plate (Lunch), moon (Dinner), all three together (Full-day).
- **Category icons:** Leaf (Healthy), apple or wheat (Nutrition), clipboard-plate (Diet), drop with check (Diabetes-conscious). Avoid medical symbols such as stethoscopes or syringes.
- **Decorative motif:** The logo swoosh, used large, cropped, at low opacity behind hero and CTA bands. Also used as a soft section divider curve.

---

## 8. Photography and Imagery

- Natural light, top-down and 45° shots, simple ceramic or steel tiffin ware, real Indian home-style food (dal, rice, sabzi, millets, salads, idli, etc.). Fresh, not styled to the point of fake.
- Warm color grading that harmonizes with green and gold. Avoid cold blue tones.
- Show **portions that look satisfying**, not tiny "diet" plates.
- Children page: bright, friendly, tiffin box on a school table; if people appear, use real-looking families. No close-up faces of minors without proper consent.
- Gym page: meal box beside a gym bag or dumbbell. No body-transformation or before/after imagery (the copy promises no specific results).
- All images: WebP/AVIF, `loading="lazy"` below the fold, explicit width/height, meaningful `alt` text.
- Overlay `rgba(15,46,33,.55)` when text sits on photos.

---

## 9. Motion

- Subtle and quick: 150 to 250ms, `ease-out`. Cards lift on hover, buttons darken, accordions slide.
- Section reveal: fade up 12px on scroll, once.
- Hero swoosh: slow 12s gentle float (optional).
- The header adds: the menu underline's 200ms wipe, a 300ms drawer slide whose rows cascade in at 45ms steps (menu, then account rows, then the button), a 150ms zoom on the account menu, a 200ms pop on the cart badge, the announcement marquee with a dismiss control and a 2px link-arrow nudge on hover, and a press yield (`scale(.97)`) on the header's controls. Every motion is switched off under `prefers-reduced-motion`.
- The hero banner slider cross-fades over 700ms and advances every 7 seconds while idle. It pauses on hover, focus, a hidden tab or the pause button; it never auto-rotates under `prefers-reduced-motion`, and the controls remain usable.
- Respect `prefers-reduced-motion`: disable all non-essential animation.

---

## 10. Page Blueprints

### 10.1 Home

1. Hero image slider (§6.3): up to five wide banner images edited in the admin under Website → Home hero; it uses the built-in kitchen photograph when no images have been uploaded
2. Three food photographs (§6.18): editable in Website → Home hero → Images below the slider, with an optional destination link per photo; a three-column grid, two columns on tablet and stacked on mobile, followed by the visible heading as HTML
3. Browse our current selection: a centered heading above live subcategories shown in a five-column compact grid on mobile; from 640px, 160px square cards wrap in a centered flex grid with no horizontal scrolling. Each card uses a green line icon and a centered gold serif label. Only categories present in the Subcategories collection appear. The intro and available-meal count are omitted. Cream, so the page keeps its cream and white rhythm.
4. Best sellers: up to fifteen available products marked **Featured** in the admin, newest first. The section sits on the tint band with the standard section spacing and a responsive grid: five columns on desktop (three rows at the maximum), three on tablet and two on mobile. It never fills gaps with unfeatured products. Each white card has a soft green shadow and inset rounded square photo; the title uses its natural height and the current price follows closely in `--gold-600`, with any old price and discount beside it. A filled green **Add to cart** button with a 44px target, shopping-bag icon and inline confirmation is followed by a bordered **Buy now** button. Buy now adds through the same validated cart endpoint and redirects to checkout; the checkout guard carries signed-out visitors through sign-in without losing the basket. The empty confirmation line stays visually hidden so Buy now has only the card's 8px bottom inset beneath it. No star rating is shown because product records have no rating data. One-time products may show a pack size and, when the old price exceeds the current price, the old price and a discount percentage rounded down from paise; omit the badge below 1%. Meal plans keep their per-day lead price and show neither old price nor pack size. If nothing is featured and available, the section stays visible with a *See every product* link instead.
5. What customers say: show only real, approved and attributed quotes; omit the section while none are available.
6. FAQ (5 questions, a tile accordion)
7. Footer (§6.12). The home page deliberately has no closing CTA band of its own: its product shelf carries an action, so the page ends on the questions and the footer's own contact column does the closing. The other pages keep the band (§6.11).

### 10.2 Brand-source pages (Gym & Fitness, Healthy Food, Children)

The brand copy source describes three more pages. None of them is built. If one is added later, start from its blueprint in the brand source document and strip every ordering, plan or payment reference — the site takes orders by message.

### 10.3 Supporting pages

Sign in, Sign up, Forgot password, Reset password, Account, Contact. The header and footer still promise a menu page that does not exist yet (deferred in the scope).

**Policies (Delivery, Refunds, Cancellation, Terms, Privacy).** These five are CMS documents in the `pages` collection, so the kitchen edits their words in the admin without a deploy. Every page under `/[slug]` opens with the shared green band (§6.3), taking the page title as its headline and the hero's lead line as the band's sub line, then flows as content blocks in a two thirds column and closes with a message call to action. The copy commits to only what is true by design: requests go through the account page or by message, refunds return to the original payment method, and a box that has entered cooking cannot be cancelled. No delivery timings, zones or cut off times are promised; those are confirmed when an order is placed. The pages were created in the dev database on 2026-11-02 and the sitemap picks them up automatically.

### 10.4 Blog

1. Index (`/blog`) and its paged URLs: the shared green band hero, then the range line (*Showing 1 to 12 of 15 blog posts*), the Grid / List switch whose choice is a query string (`?view=list`) so it can be shared and survives without JavaScript, then the cards three-up, two-up, one-up, or one per row in list view, then the numbered pager: first, last, the current page and one either side, each a 44px target, the current page set as text rather than a link.
2. Article (`/blog/[slug]`): the green band hero, carrying the post's categories as the eyebrow, the title in Fraunces and the byline, on the post's own photograph, and running up behind the dark green navbar. Below it the post's photograph again, this time as the article's picture, 3:2 at 48rem with real alt text, then the body and the related posts. A post with no photograph still gets the band, just without the picture.

---

## 11. Content and Tone Rules for UI Copy

- Write like a helpful neighbor: short, warm, specific.
- Say what's included and what isn't. Be upfront about limits ("we'll tell you honestly what we can and cannot do").
- **Never claim to treat, cure, or guarantee** results. Diabetes-conscious and children content must always carry the medical disclaimer nearby.
- Avoid hype words: "miracle", "detox", "burn fat", "guaranteed".
- Prefer plain Indian-English food terms (tiffin, home-style, sabzi) where natural.
- Buttons use verbs: Start, Browse, Compare, Choose, Message.

---

## 12. Accessibility

- WCAG 2.2 AA minimum.
- All interactive elements at least 44x44px; visible focus on every control.
- Semantic HTML landmarks (`header`, `nav`, `main`, `footer`), one `h1` per page, logical heading order.
- Do not rely on color alone for categories, state or errors.
- Form fields have associated labels, `aria-describedby` for errors, correct `autocomplete` attributes (`name`, `tel`, `email`, `street-address`).
- Tables use `th` with `scope`; accordions use proper ARIA.
- Text resizable to 200% without breaking layouts.
- Respect `prefers-reduced-motion` and `prefers-color-scheme` (light theme is the default; dark mode is optional and should use `--green-900` surfaces with cream text).

---

## 13. Performance and Technical Notes

- Mobile-first, target LCP under 2.5s on 4G (many users are on mid-range Android phones in India).
- Self-host or preload the two font families, with only the weights used.
- Inline critical CSS for the hero; lazy-load images below the fold.
- No account, no app install: the enquiry form is one short form that posts without JavaScript.
- SEO: unique `title` and meta description per page, `Restaurant`/`FoodEstablishment` and `FAQPage` structured data, Open Graph image using the logo on green.

---

## 14. Design Tokens (CSS)

```css
:root {
  /* Brand */
  --green-900: #0F2E21;
  --green-800: #143B2A;
  --green-700: #1A4B36;
  --green-600: #256349;
  --green-500: #3A7D5F;
  --green-200: #CFE3D8;
  --green-100: #E6F0EA;
  --green-50:  #F3F8F5;

  --gold-600: #B8892A;
  --gold-500: #D9A93F;
  --gold-400: #F1C361;
  --gold-300: #F6D88F;
  --gold-100: #FCF1D6;

  /* Neutrals */
  --cream:   #FAF7EF;
  --white:   #FFFFFF;
  --ink-900: #1B2620;
  --ink-600: #4A5A52;
  --ink-400: #7C8A83;
  --line:    #E4E0D2;

  /* Semantic */
  --success: #2E8B57;
  --error:   #B3261E;
  --warning: #8A5A00;

  /* Type */
  --font-heading: "Fraunces", Georgia, "Times New Roman", serif;
  --font-body: "Inter", system-ui, -apple-system, "Segoe UI", sans-serif;

  /* Shape */
  --r-sm: 8px;
  --r-md: 16px;
  --r-lg: 24px;
  --r-pill: 999px;

  /* Elevation */
  --shadow-sm: 0 1px 3px rgba(26, 75, 54, .08);
  --shadow-md: 0 8px 24px rgba(26, 75, 54, .10);
  --shadow-lg: 0 16px 40px rgba(26, 75, 54, .14);

  /* Spacing */
  --space-1: 4px;  --space-2: 8px;   --space-3: 12px;
  --space-4: 16px; --space-5: 24px;  --space-6: 32px;
  --space-7: 48px; --space-8: 64px;  --space-9: 96px;
}
```

### Tailwind mapping (optional)

```js
// tailwind.config.js
theme: {
  extend: {
    colors: {
      green: { 50:'#F3F8F5',100:'#E6F0EA',200:'#CFE3D8',500:'#3A7D5F',600:'#256349',700:'#1A4B36',800:'#143B2A',900:'#0F2E21' },
      gold:  { 100:'#FCF1D6',300:'#F6D88F',400:'#F1C361',500:'#D9A93F',600:'#B8892A' },
      cream: '#FAF7EF',
      ink:   { 900:'#1B2620',600:'#4A5A52',400:'#7C8A83' },
    },
    fontFamily: {
      heading: ['Fraunces','Georgia','serif'],
      body: ['Inter','system-ui','sans-serif'],
    },
    borderRadius: { sm:'8px', md:'16px', lg:'24px' },
  },
}
```

---

## 15. Do and Don't

**Do**

- Keep green and gold as the only brand colors; let cream and white give breathing room.
- Show delivery areas and policies clearly and early.
- Place medical disclaimers where the claim is made.
- Use real food photography and rounded shapes.

**Don't**

- Use bright reds/oranges typical of fast-food branding; this is the opposite of UNAVE's positioning.
- Show calorie-counting or "before/after" imagery.
- Put gold text on light backgrounds.
- Hide refund or delivery information.
- Require an account, or imply that one is needed, to browse the site or to send a message. Signing in is optional and only ever saves a customer's details. The one exception is paying for a product: checkout asks the customer to sign in, and `/products` and every page before it must never say or imply otherwise.
- Use stock medical imagery for the diabetes-conscious category.

---

## 16. Open Items to Confirm with the Client

1. Additional typeface choices, if any; Fraunces and Inter are used site-wide and the existing type-size scale is unchanged.
2. Delivery areas and timings.
3. Photography source (shoot vs. licensed) and menu dish list.
4. Whether to include a Hindi/Tamil language toggle.
5. Allergy handling process, to be stated on the menu page.
