# Baseline audit (before the redesign)

Pages: `/` (home), `/book` (booking wizard), `/admin/dashboard`. Screenshots in this folder at 390 px
and 1440 px. Scores use the Impeccable audit scale, 0 (broken) to 4 (excellent).

Measured on the production build (`vite build`, Node server) on an emulated mid-range phone:
4x CPU slowdown, 1.6 Mbps, 150 ms latency.

| Page | LCP | CLS | JS loaded |
|---|---|---|---|
| `/` | **5.1 s** (budget 2.5 s) | 0 | 631 KB raw, about 200 KB gzip |
| `/book` | 0.8 s | 0.002 | same bundle |

The Node server sends assets uncompressed. Compression belongs in nginx (Phase 4 deployment).

## Scores

| Area | `/` | `/book` | `/admin` | Notes |
|---|---|---|---|---|
| Accessibility | 2 | 3 | 3 | Low-contrast grey text on dark navy; destination carousel needs arrow buttons, no swipe hint; carousel images have no alt fallback |
| Performance | 1 | 3 | 3 | Home LCP 5.1 s; one 150 KB gzip main chunk for every page; destination photos hot-linked from external hosts |
| Theming | 2 | 2 | 2 | Website and panel share nothing: neon cyan/purple vs default blue; panel is branded "Bus Reservation", not Beko |
| Responsive | 2 | 3 | 3 | Home: cookie banner covers the search form on mobile; long empty dark band (content only appears on scroll) |
| Anti-patterns | 1 | 2 | 2 | See below |

## What reads as generic or wrong

1. **Hero:** a cyan-to-purple gradient headline, an eyebrow pill above it ("Travel Smart. Travel
   Beko."), a glowing dark grid. This is the 2023–2025 AI landing-page look and says nothing about
   a coach line.
2. **Destinations show places Beko does not serve:** Rome, Florence, Paris, Nice and Marseille,
   with "from €70". The real line stops at 21 Italian cities, from Trieste to Ventimiglia, and
   includes none of them.
3. **The route, the product's most distinctive fact, is hidden:** a faint map in the hero corner
   shows Shkodër → Milano only. The 34-hour journey through five countries, overnight, is never
   explained.
4. **Search form:** an `mm/dd/yyyy` date field (US format for Albanian users) and a "Pick a date"
   error before the user has done anything.
5. **Eyebrow labels** ("DESTINACIONET") above every section heading.
6. **Panel:** default blue, generic icons in tinted squares, six equal KPI cards with no priority.
   "Waiting for confirmation" (the only thing that needs action) looks the same as "Total users".
   Route codes (`DUR-VTM`) are shown more prominently than places. No sense of time ("today",
   "expires in").
7. **The website's dark background shows under the panel** when the panel is shorter than the
   window (the admin root does not fill the height).

## What works and must be kept
- Booking flow logic: destination → departure at the traveller's stop → passengers → review →
  WhatsApp. Times at the traveller's own stop (new, correct).
- Four languages, Albanian first.
- The panel's information architecture: dashboard, journeys, reservations with the hold panel,
  check-in, management, reports.
