# Acquire · Saxon City

An online implementation of the Avalon Hill board game **Acquire** (C0096), built
from the rulebook: accounts, tables you join by code, and a server-side rules
engine that owns the game state.

Next.js 15 (App Router) · TypeScript · Tailwind CSS v4 · shadcn/ui · lucide-react ·
next-themes · custom i18n (Bahasa Indonesia + English) · PostgreSQL + Prisma ·
Auth.js v5 (credentials) · Zod + React Hook Form.

## Setup

```bash
# 1. PostgreSQL (macOS/Homebrew) — needs your password, so run it yourself
brew install postgresql@16 && brew services start postgresql@16
createdb acquire

# 2. Environment
cp .env.example .env          # then edit DATABASE_URL + AUTH_SECRET
npx auth secret               # writes a fresh AUTH_SECRET into .env

# 3. Schema + data
npm install
npm run db:migrate            # applies prisma/migrations
npm run db:seed               # reference data + a playable demo table

# 4. Run
npm run dev                   # http://localhost:3000
```

Other scripts: `npm run db:studio` (browse data), `npm run db:reset` (drop, migrate
and reseed), `npm run db:deploy` (apply migrations in production).

**End-to-end checks** — with the dev server running and the database seeded:

```bash
python3 scripts-e2e/flow_test.py    # 49 checks: a full turn, error paths, auth, access control
python3 scripts-e2e/round_test.py   #  3 checks: turn order and the round counter
python3 scripts-e2e/merger_e2e.py   # 34 checks: merger resolution and final scoring
python3 scripts-e2e/reference_test.py  # 8 checks: lib/ constants match the seeded tables
```

Stop the dev server before `npm run build` — both write to `.next`, and a build
while `next dev` is running leaves the dev server serving missing chunks.

**Demo accounts** (created by the seed, join code `SAXON1`):
`liz@saxon.city`, `charlie@saxon.city`, `courtney@saxon.city`,
`amanda@saxon.city` — password `acquire123` for all four.

## Backend

State lives in PostgreSQL; the rules engine runs on the server, so a client can
never place an illegal tile, overspend, or buy stock that is not in the tray.

**Endpoints** (`app/api/**/route.ts`)

| Method | Route | Purpose |
| --- | --- | --- |
| `GET/POST` | `/api/auth/[...nextauth]` | Auth.js session, sign in, sign out |
| `POST` | `/api/auth/register` | Create an account (bcrypt, cost 12) |
| `GET` | `/api/games` | Tables the caller has a seat at |
| `POST` | `/api/games` | Create a table (host takes seat 0 + banker) |
| `POST` | `/api/games/join` | Join by six-character code |
| `GET` | `/api/games/:id` | Full table state, other racks hidden |
| `PATCH` | `/api/games/:id` | House rules (open/secret) or abandon |
| `DELETE` | `/api/games/:id` | Abandon the table (host only) |
| `POST` | `/api/games/:id/start` | Shuffle, first-player draw, deal, open turn 1 |
| `POST` | `/api/games/:id/turns/place-tile` | Step 1 — returns NOTHING/GROW/FOUND/MERGE |
| `POST` | `/api/games/:id/turns/found-corporation` | Pick banner + HQ tile, take founder's bonus |
| `POST` | `/api/games/:id/turns/buy-stocks` | Step 2 — max three, tray and funds checked |
| `POST` | `/api/games/:id/turns/skip-buying` | Step 2 — buy nothing |
| `POST` | `/api/games/:id/turns/draw-tile` | Step 3 — refill to six, pass to the left |
| `POST` | `/api/games/:id/turns/discard-unplayable` | Set aside + redraw |
| `GET` | `/api/games/:id/unplayable` | Rack tiles that would merge two safe corps |
| `GET` | `/api/games/:id/end-conditions` | Whether the end may be announced |
| `POST` | `/api/games/:id/mergers/survivor` | Mergemaker breaks a tie for largest |
| `POST` | `/api/games/:id/mergers/payout` | Pay the stockholder bonuses |
| `POST` | `/api/games/:id/mergers/disposal` | Keep / sell / trade defunct stock |
| `POST` | `/api/games/:id/end` | Announce the end: pay out, sell up, score |
| `GET` | `/api/games/:id/end` | Final scoring for a completed table |
| `GET` | `/api/corporations`, `/api/info-card` | Seeded reference data |

Mutations are also exposed as Server Actions (`app/game/actions.ts`,
`app/setup/actions.ts`, `app/(auth)/actions.ts`) so the existing dialogs call them
directly. Every payload is validated with Zod (`lib/validation/*`), and errors come
back as an i18n key the UI toasts in the viewer's language.

**Rules engine** (`lib/server/engine/`) — `board-graph.ts` (adjacency, flood fill,
distance from 1A), `placement.ts` (classify a placement, detect illegal merges of
two safe corporations, unplayable tiles), `bonuses.ts` (stockholder ranking and the
rulebook's tie rounding), `shuffle.ts` (seeded shuffle + join codes).

**Merger resolution** (`lib/server/merger-service.ts`) — survivor choice on a tie,
bonus payout, then keep / sell / trade one defunct corporation at a time in
mergemaker-first seat order; the tiles are absorbed and the turn resumes at "buy
stocks". **Final scoring** (`lib/server/endgame-service.ts`) — bonuses for every
active corporation, sell-up at board price (defunct stock is worthless) and a
frozen `GameResult` + `PlayerScore` ranking.

**Auth** — Auth.js v5 credentials provider, JWT sessions, bcrypt hashes.
`middleware.ts` protects `/setup`, `/game` and `/games`, redirecting to `/login`.

## Pages

| Route | What it shows |
| --- | --- |
| `/` | Landing: hero with a live mid-game board, the three steps of a turn, all seven corporations, box contents, links to every screen |
| `/setup` | 4-step setup wizard — player count (2–6), names & banker, open vs secret holdings + first-time-you-play checklist, draw for first turn (empty → drawn states), deal & start |
| `/game` | The game table: 10 × 10 board, tile rack with per-tile effect hints, 3-step turn tracker, players & holdings, stock market tray with live prices, activity log. Preview switcher for **In play / Empty / Loading (skeleton)** states |
| `/game/merger` | Merger resolution in two steps: rank stockholders & pay bonuses (with the info card row highlighted and all four tie walkthroughs), then keep / sell / trade the defunct stock in mergemaker-first order |
| `/game/end` | Final scoring: winner banner, bonus payouts for every active corporation (including a tie), sell-everything table with worthless defunct corps, final standings |
| `/rules` | Full rulebook reference with sticky table of contents, box contents, filterable game terms, all turn/merger/bonus/end-game sections |
| `/rules/info-card` | The stockholder info card as a full chart plus an interactive price lookup (corporation × size → price and bonuses) |
| `/rules/two-player` | The two-player variant, with a worked example where the stock market tray is a shareholder |
| `/tips` | The rulebook's stock market tips plus a price-growth table per corporation |
| `/login`, `/register` | Email + password, validated with Zod via React Hook Form |
| `/games` | Every table you have a seat at + join by code |
| `/setup/lobby/[id]` | Waiting room: join code, seats filling (polled), host deals |
| `/game/merger` | Live merger: survivor choice, bonus payout, keep / sell / trade |
| `not-found` | 404 styled as an empty board space |

Live vs reference data: every game screen is backed by the database, including the
`/` hero board (your most recent table when signed in, otherwise the seeded demo).
No production code reads `lib/_dummy-data-backup.ts` any more — only `prisma/seed.ts`
does, as its source. `/rules`, `/rules/info-card`, `/rules/two-player` and `/tips`
render rulebook constants from `lib/corporations.ts`, `lib/price-chart.ts` and
`lib/reference.ts`.

Those constants are the canonical rulebook data: the UI renders from them and the
seed loads them into `corporations` / `price_chart_rows`, where the game tables key
off them. `GET /api/corporations` and `GET /api/info-card` expose the seeded copies,
and `scripts-e2e/reference_test.py` asserts the two never drift apart.

Every screen that reads the database has a `loading.tsx` skeleton and an
`error.tsx`, plus a root `global-error.tsx` for failures in the layout itself.

`/game` resolves which table you mean in this order: an explicit `?g=<id>`, a
running game where it is your turn, then the most recent running / lobby /
finished table.

## Languages (i18n)

Bahasa Indonesia is the default; English is the second locale. The 🇮🇩 ID / 🇬🇧 EN
toggle sits in the header (and inside the mobile menu) and switches every string
instantly — no reload, no navigation.

- **Approach:** a custom `LanguageProvider` + `useLanguage()` / `useT()` hook over
  JSON message files. Every page here is already `"use client"` and there is no
  locale routing, so `next-intl` would have forced an `app/[locale]/…` restructure
  for no benefit; a context re-render is what makes switching instant.
- **Messages:** `messages/id.json` and `messages/en.json`, grouped per screen
  (`common`, `nav`, `footer`, `home`, `setup`, `game`, `merger`, `end`, `rules`,
  `infoCard`, `twoPlayer`, `tips`, `notFound`, `corporations`). Both files carry an
  identical key tree, so adding a third language is a copy of one file plus one
  entry in `lib/i18n/config.ts`.
- **Usage:** `t("game.turn.title", { name })` for strings — `{placeholders}` are
  interpolated — and `tRaw<T>("rules.sections")` for list-shaped content (rules
  sections, game terms, tips, setup checklists, tie examples).
- **Persistence:** the choice is stored in `localStorage` under `acquire.locale`
  and applied before the first paint, so it survives reloads and page changes. With
  nothing stored yet, the browser language decides; anything other than `id`/`en`
  falls back to Bahasa Indonesia.
- **Not translated (on purpose):** corporation names (Weave, Etch, Spark, Fern,
  Nest, Bolt, Roam and the spare banners), player names (Liz, Charlie, Courtney,
  Amanda), board tile ids (`6F`), money amounts (kept as `$1,200` with en-US
  grouping so the figures match the printed info card), tier numbers, "Acquire",
  "Saxon City" and the code `C0096`. The `<head>` metadata in `app/layout.tsx` is
  server-rendered and stays in English.

## Structure

```
app/                      one folder per route, every page is "use client"
components/
  board/game-board.tsx    the 10 × 10 gameboard (tiles, HQ buildings, playable/pending states)
  game/                   turn tracker, tile rack, market panel, player panel, activity log,
                          table skeleton + empty state, and the dialogs:
                          found-corporation, buy-stocks, unplayable-tiles, end-game
  language-provider.tsx   locale context, t() / tRaw(), localStorage persistence
  language-switcher.tsx   the ID / EN segmented toggle
  info-card-table.tsx     the stockholder info card table (row/tier highlighting)
  corp-chip.tsx           corporation swatch/chip + money formatter
  site-header.tsx         desktop nav + mobile Sheet nav + theme toggle
  page-shell.tsx          page container and page header
messages/
  id.json / en.json       every user-visible string, grouped per screen
lib/i18n/
  config.ts               locale list, default, storage key, browser detection
  messages.ts             loads both message files and types them
lib/
  corporations.ts         the 7 corporations (tier, colour) + 4 spare banners
  board.ts                tile ids, board helpers (block/tiles/withHq)
  price-chart.ts          the info card transcribed, with quote(tier, size) lookup
  dummy-data.ts           players, board snapshots, activity log, merger scenario,
                          end-game results, setup and reference content
  rules-content.ts        types for the rulebook sections and game terms
```

shadcn/ui components installed: accordion, alert, avatar, badge, button, card, checkbox,
dialog, dropdown-menu, input, label, progress, radio-group, scroll-area, select,
separator, sheet, skeleton, sonner, switch, table, tabs, toggle-group, tooltip. The
screens lean on button, card, dialog, table, badge, input, checkbox, separator, sheet,
accordion, progress, scroll-area, skeleton and sonner.

## Interactions (UI state only)

Selecting a tile in the rack highlights its space on the board; clicking that space
"places" it and advances the turn tracker (founding a corporation opens the
headquarters/banner dialog). The buy-stocks dialog counts to the three-stock limit and
warns when the total exceeds your cash. Merger disposal steppers move stock between
keep / sell / trade. Nothing is stored and no rules are enforced.

## Assumptions

The source document is the rulebook, which describes components and procedures but not
a screen-by-screen spec, so a few things were inferred:

1. **Board size** — the box lists 100 building tiles, so the board is modelled as
   10 columns (1–10) × 10 rows (A–J). Every tile named in the rules (1A, 2B, 6F, 7F,
   9A, 9F) fits this grid, and reading order runs 1A → 10A → 1B, matching "9A is closer
   to 1A than 1B is".
2. **Corporation names** — the rules name only Etch and Bolt in their examples and
   describe seven industries. The other five (Weave, Spark, Fern, Nest, Roam) were
   invented from those industry taglines. Four spare banners (Loom, Vista, Muse,
   Harvest) fill out the 11 banners in the box.
3. **Price tiers** — the info card has three corporation-size columns, split 2 / 3 / 2.
   Bolt sits in the third (most expensive) column so the rulebook's worked example —
   Bolt defunct at 5 tiles paying 7000 / 5000 / 3500 — matches the data exactly. Etch
   and Weave are the first (cheapest) column; Spark, Fern and Nest are the middle tier.
4. **Stock supply** — 25 stock cards per corporation, the number the merger rules
   reference ("It doesn't matter if the total … exceeds twenty-five"). The box lists 168
   stock cards in total; that figure is shown on the rules page as printed.
5. **Player names** — the sample table uses Liz, Charlie, Courtney and Amanda so the
   merger and tie examples on screen read the same as the ones in the rulebook.
6. **Empty / loading states** — the rulebook has no notion of these, so the game table
   carries a preview switcher (In play / Empty / Loading) rather than hiding them behind
   an unreachable code path.
7. **No online play** — the source is a physical rulebook, so there are no accounts,
   lobbies or invitations; banker, holdings visibility and turn order are presented as
   table-side choices.
8. **Indonesian game vocabulary** — the rulebook is English only, so the Indonesian
   translation coins consistent terms: *petak bangunan* (building tile), *korporasi*
   (corporation), *gedung kantor pusat* (headquarters building), *baki bursa saham*
   (stock market tray), *bonus pendiri* (founder's bonus), *pemegang saham utama /
   kedua / ketiga* (primary / secondary / tertiary stockholder), *bubar* (defunct),
   *pemicu merger* (mergemaker).
