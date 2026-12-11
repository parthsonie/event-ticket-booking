# DESIGN.md — "Neon Playbill"

> Read before ANY frontend work. Goal: a UI that feels art-directed by a top-tier designer — bold, tactile, a little rebellious — and nothing like a default AI/Tailwind template.
> If a choice isn't covered here, extend the system. Don't improvise a new look.

## 0. What we are deliberately avoiding

The "default AI look" is: dark navy/black page + purple-to-blue gradient + glassy grey cards + Inter font + centred hero. **Do not ship any of that.**
Also banned: plain white page with blue buttons, rainbow gradients with no logic, stock illustrations, unstyled form inputs, generic shadcn-grey screens.

## 1. Concept: Neon Playbill

A **vintage theatre playbill collided with a neon festival poster**.
- Warm **paper** surfaces, enormous expressive type, thick ink outlines, hard offset "sticker" shadows.
- Hot, saturated **neon accents** used like stage lights.
- A cinematic **aurora + grain** hero for the "wow" moment.
- Each event is a **physical ticket** you want to collect.

Design words: **Loud. Tactile. Collectible.** Every screen should have one thing that makes someone say "oh, that's nice".

## 2. Where the ideas come from (researched Dec 2026)

We borrow *ideas and building blocks* from the best UI template/component sites, then make them our own. Verify names and licences on each site before use — libraries change.

| Source | What we take from it | How we use it |
|---|---|---|
| **shadcn/ui** (ui.shadcn.com) | Accessible Radix-based primitives: Dialog, Sheet/Drawer, Table, Calendar/Date-range, Slider, Tabs, Sonner toast, Form | **Base layer** for behaviour + accessibility, fully restyled with our tokens |
| **Magic UI** (magicui.design) — MIT, animated shadcn components | Marquee, Bento grid, Number ticker, Shimmer/animated-border button, Confetti, Border beam | Event ticker strip, stats, primary button shimmer, booking-success confetti |
| **Aceternity UI** (ui.aceternity.com) — motion-rich landing sections | Aurora/background beams, spotlight, 3D/tilt card, hover-border-gradient, text reveal | Hero aurora, ticket-card tilt/spotlight, headline reveal (check licence) |
| **React Bits** (reactbits.dev) | Animated backgrounds and text effects (aurora, grain, tilted card, text shuffle/scroll float) | One standout hero effect + hover text effects (check licence) |
| **21st.dev** | Community marketplace of components and *themes*; great for seeing many variants side by side | Browse ticket/pricing/booking cards for layout inspiration |
| **Motion Primitives / Motion (ex-Framer Motion)** | Subtle in-product motion patterns | Page transitions, list stagger, modal springs |
| **Tailark / HyperUI / Preline** | Clean marketing-section and form layouts in plain Tailwind | Reference for responsive section structure and spacing |
| **Awwwards, Refero, Mobbin** (inspiration only) | Real award-winning layouts and type pairings | Mood-board; never copy code or layouts 1:1 |

### ⚠️ Originality rule (the assessment forbids copied code)

The assessment says submitting code copied from other repositories or developers means rejection. So:
1. **Signature pieces are hand-built by us** (the junior, with AI help): `TicketCard`, `SeatMeter`, `BookingSheet`, `TicketStub` (booking confirmation), `CategoryBadge`, `StatusStamp`. These must not be pasted from any library.
2. Library primitives (shadcn/ui) and **at most 3 small effects** (e.g. marquee, number ticker, confetti) may come from MIT-licensed libraries, **only if** the agent: (a) shows the licence, (b) explains the code line by line, (c) adapts it to our tokens, (d) adds a credit comment on top of the file, (e) lists it in README → "My AI Usage" → "UI inspiration & libraries".
3. Check the licence of every library snippet before use. If the licence is unclear, rebuild the idea from scratch.
4. Never paste whole templates or full-page layouts. When in doubt, ask the developer to confirm with Incubyte.

## 3. Colour system

### 3.1 Palette (tokens → `tailwind.config.ts` + CSS variables)

**Surfaces (paper & ink)**

| Token | Hex | Use |
|---|---|---|
| `paper-50` | `#FBF6EA` | page background (light "Playbill" theme) |
| `paper-100` | `#F3EAD4` | sections, input fill |
| `paper-300` | `#E2D3AE` | borders on paper, dividers |
| `ink-950` | `#100E1B` | text, outlines, stage background (dark theme) |
| `ink-800` | `#1D1A2E` | dark cards |
| `ink-600` | `#4A4566` | secondary text on paper |

**Neon stage lights (accents)**

| Token | Hex | Role |
|---|---|---|
| `tangerine-500` | `#FF5B1F` | primary action, hot highlight |
| `cobalt-600` | `#2340FF` | links, focus, "cool" counterpoint |
| `acid-400` | `#C8F227` | success, available seats, "confirmed" |
| `bubblegum-400` | `#FF7CCB` | playful highlight, theatre category |
| `lilac-300` | `#BBA8FF` | soft backgrounds, conference category |
| `sun-400` | `#FFC93C` | price tags, stars, sports category |
| `signal-600` | `#E5173F` | danger, sold out, cancel |

### 3.2 Colour-grading logic (why these combine)

We use **film colour-grading rules**, not random picks:
- **Complementary punch:** `tangerine` ↔ `cobalt` sit opposite each other on the wheel. Use them as the headline pair (orange buttons on paper, cobalt links/focus).
- **Split-toning for gradients:** shadows lean **cool** (cobalt/lilac), highlights lean **warm** (tangerine/sun/bubblegum). Every gradient runs cool → warm, never warm → random.
- **Analogous support:** tangerine + sun + bubblegum are neighbours — use them together for glow and warmth.
- **Neutral anchor:** all neutrals are *warm tinted* (paper cream and purple-black ink) — never pure `#FFF` or `#000`, never cold grey.
- **60 / 30 / 10:** 60% paper or ink, 30% secondary surfaces/text, 10% neon accents. If a screen looks like confetti, remove colours.
- **One hero colour per screen:** tangerine is the only filled primary button on a view.

### 3.3 Signature gradients & textures

```css
:root {
  /* Aurora hero: cool shadows → warm highlights, soft & blurred */
  --grad-aurora:
    radial-gradient(60rem 38rem at 12% 0%,  rgba(35,64,255,.55), transparent 60%),
    radial-gradient(48rem 34rem at 88% 8%,  rgba(255,124,203,.55), transparent 58%),
    radial-gradient(44rem 30rem at 55% 105%, rgba(255,91,31,.60), transparent 60%),
    radial-gradient(30rem 24rem at 0% 100%, rgba(187,168,255,.45), transparent 60%);
  /* Primary button */
  --grad-spark: linear-gradient(135deg, #FF5B1F 0%, #FFC93C 100%);
  /* Cool → warm ribbon for dividers / progress */
  --grad-ribbon: linear-gradient(90deg, #2340FF, #BBA8FF 35%, #FF7CCB 65%, #FFC93C);
  /* Sticker shadow */
  --shadow-sticker: 6px 6px 0 0 #100E1B;
  --shadow-sticker-hover: 10px 10px 0 0 #100E1B;
}
/* Film grain overlay: 5–7% opacity SVG feTurbulence noise on body::before, pointer-events:none */
```

### 3.4 Category colours (badge + ticket accent)

`concert → cobalt-600` · `conference → lilac-300` · `sports → sun-400` · `theatre → bubblegum-400` · other → `acid-400`.
Colour is never the only signal — always pair with an icon or label.

### 3.5 Themes

- **Playbill (default):** paper background, ink text, sticker shadows, aurora only in the hero.
- **After Hours (toggle):** `ink-950` background, paper text, shadows become coloured glows, aurora across the page at lower intensity. Same accents.
- Contrast: WCAG AA minimum (4.5:1 body, 3:1 large text / UI). Check `tangerine-500` text on `paper-50` — use `ink-950` text on tangerine buttons.

## 4. Typography (no Inter, no Arial)

| Role | Font | Notes |
|---|---|---|
| Display | **Bricolage Grotesque** (variable, 700–800, condensed width when available) | big, quirky, poster-like headlines |
| Editorial accent | **Instrument Serif** (italic) | one italic word per headline for flair |
| UI / body | **Manrope** (400–700) | clean and friendly |
| Codes / prices | **JetBrains Mono** (500–700) | event codes, ticket numbers, prices |

- Hero headline: `clamp(3rem, 9vw, 8rem)`, line-height `0.95`, tracking `-0.03em`, uppercase optional.
- Example: "Find your next **night** out." → *night* in Instrument Serif italic, tangerine, with a hand-drawn underline SVG.
- Scale: 12 / 14 / 16 / 18 / 24 / 32 / 48 / 72 / 128. Use `tabular-nums` for money and counts.
- Load via Google Fonts with `display=swap`.

## 5. Shape, layout, texture

- 8px spacing grid, Tailwind scale only. Max width 1240px. Generous whitespace.
- **Thick outlines:** `border-2 border-ink-950` on cards, buttons, inputs (the playbill/sticker look).
- **Sticker shadows:** hard offset (`--shadow-sticker`) that grows and shifts on hover; buttons press *into* the shadow on click.
- Radii: cards `rounded-3xl`, buttons `rounded-full` or `rounded-2xl`, tags `rounded-full`.
- Section dividers: marquee text strip ("TONIGHT • THIS WEEKEND • SOLD OUT SOON •") in ink with paper text, slowly scrolling.
- Slight, intentional **rotation** (−1.5° to 1.5°) on stickers, stamps and badges. Never rotate body text or form fields.
- Grain overlay + paper texture on backgrounds.

## 6. Signature component: the Collectible Ticket

Each event is a **ticket** with real physical detail (build by hand — see Originality rule).

- Shape: left "body" + right "stub", divided by a **perforation** (dashed line, with semicircle notches cut at top and bottom using CSS `mask`/radial-gradient). Becomes top/bottom on mobile.
- Body: category badge (sticker, slight tilt), event name in Bricolage Grotesque, venue + date with icons, live countdown ("in 3 days") in mono.
- Stub: price in mono on a `sun-400` price tag, **SeatMeter**, Book button, event code stamped vertically in mono (`CODE MAR-27-A`).
- Background colour = category colour at low tint on paper, with an inner ink outline and sticker shadow.
- Hover: lifts, shadow grows, 3D tilt (max 4°) with moving light "spotlight" following the pointer. Off when `prefers-reduced-motion`.
- **SeatMeter:** segmented bar (10 blocks). Acid when plenty, sun under 30%, signal red under 10%. Text "12 seats left".
- **Status stamps:** rotated rubber-stamp look. `SOLD OUT` (signal red) or `STARTED` (ink, greyscale card). Button disabled, label shows the reason, `aria-disabled` set.
- Booking success: ticket **"prints"** out of a slot (slide-down animation), confetti burst, QR-style decorative code (decorative only).

## 7. Page-by-page direction

- **Home / Events:** aurora hero with giant headline; floating search "pill" (ink outline, sticker shadow); category chips as stickers; marquee strip; then a bento-style grid of Collectible Tickets (1 col mobile, 2 at md, 3 at xl; first ticket may span 2 columns as "Featured").
- **Search & filters:** one big search input + filter sheet (category chips, date range calendar, price range slider, venue). Active filters = removable stickers. Debounce 300ms. Result count animates (number ticker).
- **Booking sheet (modal/bottom-sheet):** ticket stepper with big − / + buttons, live total in mono ("2 × ₹1,500 = ₹3,000"), clamped 1…seats left, plain-English errors, confirm button in tangerine.
- **My Bookings:** "wallet" of tickets. Confirmed = full colour; cancelled = torn/dashed, desaturated, "VOID" stamp. Cancel opens a confirm dialog (never one-click).
- **Auth pages:** split layout: left aurora poster with a rotating quote/ticket, right form with floating labels. Show/hide password.
- **Admin:** calmer "backstage" mode — `ink-950` header strip, data table (sticky header, zebra rows in paper-100), slide-over drawer for create/edit, add-seats stepper, delete with named confirmation. Same fonts/colours, fewer effects.
- **404 / empty / error:** playful copy ("This show has left the building."), with a single action.

## 8. Motion (Motion library + CSS)

- Durations: micro 150ms · standard 250ms · large 450ms. Easing `cubic-bezier(.22,1,.36,1)`; springs for modals.
- Hero: slow aurora drift (20–30s loop). Headline words reveal with stagger (60ms).
- Cards: fade-up stagger on load; hover lift + tilt; seat meter fills on view.
- Buttons: press-into-shadow; primary has a shimmer sweep on hover.
- Page transitions: short slide + fade.
- **Always** honour `prefers-reduced-motion: reduce` (disable tilt, drift, confetti, marquee).
- Don't animate everything: one hero motion per screen, subtle elsewhere.

## 9. Responsive & accessibility

- Mobile-first; test 360, 768, 1280 px. Bottom tab bar on mobile (Events, Bookings, Admin, Account).
- Touch targets ≥ 44px; semantic HTML; keyboard operable; visible focus ring (`ring-4 ring-cobalt-600/60`); focus trapped in dialogs; `aria-live` for toasts and errors; real `alt` text.
- Neon-on-paper text is decoration only unless contrast is verified.

## 10. Imagery & icons

- Icons: **Lucide** (stroke 2, matches thick outlines). No emoji as UI icons.
- Event "posters" with no photo: generate an **SVG poster** — category colour field, big initials in Bricolage, halftone dots and grain. No remote images needed.
- Brand: wordmark **"Encore"** (placeholder) with a ticket-notch glyph, set in Bricolage 800.

## 11. Tailwind setup snippet

```ts
// tailwind.config.ts (excerpt)
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        paper: { 50: "#FBF6EA", 100: "#F3EAD4", 300: "#E2D3AE" },
        ink: { 950: "#100E1B", 800: "#1D1A2E", 600: "#4A4566" },
        tangerine: { 500: "#FF5B1F" },
        cobalt: { 600: "#2340FF" },
        acid: { 400: "#C8F227" },
        bubblegum: { 400: "#FF7CCB" },
        lilac: { 300: "#BBA8FF" },
        sun: { 400: "#FFC93C" },
        signal: { 600: "#E5173F" },
      },
      fontFamily: {
        display: ['"Bricolage Grotesque"', "system-ui", "sans-serif"],
        serif: ['"Instrument Serif"', "serif"],
        sans: ["Manrope", "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      boxShadow: {
        sticker: "6px 6px 0 0 #100E1B",
        "sticker-lg": "10px 10px 0 0 #100E1B",
      },
      keyframes: {
        marquee: { to: { transform: "translateX(-50%)" } },
        drift: { "0%,100%": { transform: "translate3d(0,0,0)" }, "50%": { transform: "translate3d(2%,3%,0)" } },
        shimmer: { "100%": { transform: "translateX(100%)" } },
      },
      animation: {
        marquee: "marquee 30s linear infinite",
        drift: "drift 24s ease-in-out infinite",
        shimmer: "shimmer 1.6s infinite",
      },
    },
  },
};
```

## 12. Component rules (junior-friendly code)

- One component per file, PascalCase, ≤ ~120 lines. Split when bigger.
- Shared pieces in `components/ui/`: `Button`, `Input`, `Badge`, `Sticker`, `Modal`, `Toast`, `Skeleton`, `TicketCard`, `SeatMeter`, `StatusStamp`, `Marquee`.
- Repeated class lists live in the component (or a `cva` variant), never copy-pasted.
- Top-of-file comment: what it shows, key props, any library credit.
- Tests (React Testing Library): Book disabled when sold out/started with a visible reason; stepper clamps to 1…seats left; Cancel only when allowed; admin UI hidden for non-admins.
- Teach as you go: after each UI step, explain one design/CSS concept (e.g. "what `mask` does for the ticket notches").

## 13. "Next-level" polish checklist (before saying UI is done)

- [ ] Hero has aurora + grain + a headline with one italic serif word
- [ ] Collectible Ticket has perforation, notches, stamp, seat meter, tilt
- [ ] Sticker shadows and thick outlines used consistently
- [ ] Colours come only from tokens; gradients run cool → warm
- [ ] Marquee strip, number ticker, confetti used (each ≤ once per screen)
- [ ] Loading skeletons, empty, error, sold-out, started states all designed
- [ ] Both themes work (Playbill + After Hours)
- [ ] 360 / 768 / 1280 px look intentional
- [ ] Keyboard, focus, contrast, reduced-motion verified
- [ ] Library snippets credited and listed in README
- [ ] Screenshots captured: hero, search, booking sheet, success ticket, My Bookings, admin, mobile
