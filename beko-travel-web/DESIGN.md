# Beko Travel design system

Single source of truth for the website and the staff panel. Mockups in `design/mockups/` show it
applied. Tokens are written in OKLCH with hex fallbacks.

## 1. Words first

**What it is:** a coach line that leaves Albania at six in the evening and arrives in Italy the
morning after next.

**Brand words:** dependable, warm, direct, on time, Albanian.

**Essence:** *overnight line, morning arrival.*

**The one idea:** the route is the brand. A single line drawn across the Adriatic, through five
borders, from Durrës to Ventimiglia. It appears in the hero, the booking timeline, the tickets
and the staff map. Times are the second idea: departure-board figures, always at *your* stop.

**Not:** a startup, a travel marketplace, a neon tech product. No gradients on text, no glowing
grids, no eyebrow labels, no stock "happy traveller" photos, no places Beko does not serve.

## 2. Modes

| Surface | Mode | What ambition looks like |
|---|---|---|
| Website (`/`, `/book`, info pages) | Persuade | One strong moment per page (the route), confident type, warm color |
| Staff panel (`/admin`) | Operate | Precision and restraint: hierarchy by urgency, motion only to explain change |

## 3. Color

Night is the base (the coach travels overnight), Albanian red is the action color, and dawn
amber marks arrivals, times and the route.

| Token | Light | Dark | Use |
|---|---|---|---|
| `--night-900` | | `oklch(0.17 0.03 255)` #0b1424 | Dark page background |
| `--night-800` | | `oklch(0.21 0.035 255)` #121e31 | Dark surfaces, cards |
| `--night-700` | | `oklch(0.27 0.04 255)` #1d2b42 | Raised surfaces, land on dark maps |
| `--paper` | `oklch(0.985 0.004 255)` #f8f9fb | | Light page background (cool, not cream) |
| `--surface` | `oklch(1 0 0)` #ffffff | `--night-800` | Cards |
| `--ink` | `oklch(0.22 0.03 255)` #172235 | `oklch(0.96 0.01 255)` #eef1f6 | Text |
| `--ink-2` | `oklch(0.45 0.03 255)` #5a6578 | `oklch(0.78 0.02 255)` #b7bfcc | Secondary text (≥4.5:1 on its background) |
| `--line` | `oklch(0.91 0.01 255)` #e3e7ee | `oklch(0.32 0.03 255)` #2b3850 | Borders, dividers |
| `--red-600` | `oklch(0.55 0.2 27)` #c8202a | `oklch(0.62 0.2 27)` #e0393f | Primary action, "Book" buttons, selected states |
| `--amber-400` | `oklch(0.80 0.14 75)` #f2b33d | same | The route, times, arrival highlights |
| `--amber-700` | `oklch(0.55 0.12 70)` #9a6a12 | | Amber text on light backgrounds |
| `--sea-500` | `oklch(0.58 0.08 230)` #3f7fa6 | `oklch(0.66 0.08 230)` | Sea, maps, secondary data series |
| `--go-600` | `oklch(0.58 0.14 150)` #2e8b57 | | Seats available, confirmed |
| `--wait-500` | `--amber-400` | | Pending holds, countdowns |
| `--whatsapp` | #25d366 | | WhatsApp buttons only |

Rules:
- Red appears once or twice per screen (the main action). Never as a background for large areas.
- Amber is for the route and for time. A time in amber means "this is when the coach is at your
  stop".
- Dark is the default for the website hero and the staff map; content pages and the panel default
  to light, with a dark theme.

## 4. Typography

One family with a width axis, so headlines feel like transport signage and body text stays calm.

- **Archivo** (Google Fonts, variable: weight 400–900, width 62–125). Supports Albanian (ë, ç).
  - Display: weight 800, width 115, tracking -0.01em. Sizes: 64/72 desktop hero, 40 mobile hero,
    32 section titles, 22 card titles.
  - Body: weight 400/500, width 100, 16 px (17 px on mobile body copy), line-height 1.55.
  - UI labels: weight 600, width 100, 13–14 px, sentence case (no all-caps labels except the
    departure board).
- **Times and numbers:** Archivo with `font-variant-numeric: tabular-nums`, weight 700, width
  110. Times like `18:00` are set large and are the visual anchor of every departure.
- **Departure board** (the only all-caps text): width 125, weight 700, letter-spacing 0.06em, for
  stop codes in tickets and the staff map.

Fallback stack: `Archivo, "Segoe UI", Roboto, system-ui, sans-serif`.

## 5. Space, shape, depth

- 4 px base grid. Spacing scale: 4, 8, 12, 16, 24, 32, 48, 64, 96.
- Radius: 10 px for controls and cards, 999 px only for small status pills and stop dots. No
  2xl/3xl "blob" cards.
- Depth: borders first. One soft shadow for floating layers (dialogs, menus):
  `0 12px 32px -12px oklch(0.2 0.03 255 / 0.35)`. No glows, no glass blur on content.
- Max content width 1200 px; the booking wizard 720 px.

## 6. Components (shared language)

- **Departure row:** big time at your stop (amber on dark, ink on light) → small arrival day and
  time → seats-left meter → price. Tap target ≥ 56 px tall.
- **Journey timeline:** a vertical line with the stops between the traveller's boarding and
  drop-off stops; borders appear as small flag-less markers ("Border MNE"). The night segment is
  shaded.
- **Seats meter:** 10 short bars, filled by availability; turns amber under 12 seats, red at 0.
- **Status pill:** Pending (amber, with countdown), Confirmed (green), Expired/Cancelled (grey).
- **Panel KPI:** number + one-line meaning + what to do ("3 holds expire within an hour →
  Review"). Ordered by urgency, not by entity.

## 7. Motion

Principle: **follow the line.** Motion explains a change of place or state and travels in the
direction of the journey: along the route on maps, forward (left to right, top to bottom) in flows
like the booking steps. Nothing moves without a reason.

| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(0.2, 0.7, 0.2, 1)` | Everything entering |
| `--ease-in-out` | `cubic-bezier(0.6, 0, 0.3, 1)` | Moving between states |
| `--t-fast` | 140 ms | Hover, press |
| `--t-ui` | 240 ms | Step and tab changes, panels |
| `--t-page` | 360 ms | Page transitions |
| `--t-hero` | 2400 ms | The route drawing, once per visit |

- Website: the hero route draws once, stops light up in order, then the coach marker idles at the
  next departure's origin. Page and step transitions slide 16 px in the travel direction plus
  fade. Hover: cards lift 2 px, buttons darken.
- Panel: count-ups (600 ms) and chart entries (400 ms) on first load only, never on refresh.
  Live map markers move continuously but slowly (position estimated each minute). Hold
  countdowns tick without animation.
- Animate only `transform` and `opacity`.
- `prefers-reduced-motion: reduce`: the route is drawn already, no slides (crossfade 120 ms
  only), no count-ups, map markers jump once per minute.

## 8. Voice

Plain and direct, the way the office talks on WhatsApp. Time and place first: "Leaves Shkodër
Thursday 20:35, arrives Milano Friday 19:35." Albanian is the source text; Italian, English,
German translate the meaning, not the words.
