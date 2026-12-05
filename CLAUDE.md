# FMgames — Firms & Markets Course Games

## What this is
A collection of interactive games for an MBA course on Firms & Markets,
hosted on GitHub Pages at https://nielsjohannesen.github.io/FMgames/
(served from the `main` branch, repository root).

Plain static HTML/CSS/JS — no build step, no dependencies. Each game is a
single self-contained `index.html`.

## Repository structure
- `index.html` — neutral placeholder page with NO links to games
- `pricing-game/index.html` — the pricing game (migrated from `nielsjohannesen/first`)
- Future games each get their own subfolder
- `tools/make-pricing-codes.js` — makes the printable group-code slips
  (output is git-ignored; never commit the codes)

Professor's rule: students play one game per class and get the link to that
game directly. The root page must NOT list or link to games, and games don't
link to each other. `noindex` meta tag on every page. It's fine for all games
to be live from the start (no need to hide them on branches).

Shared look: navy header, off-white background, white cards. Colours are
CSS variables in `:root` at the top of each file (`--navy`, `--blue`, …).

## The pricing game
Student groups manage 10 shops and try to find the profit-maximising price
over 5 rounds, learning to infer a hidden demand function from noisy sales data.

### Mechanics
- Groups enter a group number (1–999) AND a 4-character group code at the start.
  Codes are switched OFF for now (`REQUIRE_CODES = false`) while the game is
  being tuned; set it to `true` before using the game in class.
  Codes come from `groupCode(g)` (hash of `CODE_SALT` + group); change
  `CODE_SALT` to issue a new set. The professor gets printable slips from
  `node tools/make-pricing-codes.js <groups> <folder>` (uses the page's own
  function, so slips always match). Codes stop a group restarting under
  another group's number; they are not real security (the salt is public JS)
- They see historical sales data at 2 pre-set prices ($7, $9) — professor's choice
- Over 5 rounds they set one price → all 10 shops simulate sales independently
- MINIMAL INFORMATION MODE (`SHOW_FINANCIALS = false`, professor's choice):
  students see only the price, the unit cost and the units sold in each shop.
  No totals, revenue, profit, "best round" or total-profit box anywhere. One
  "Copy data" button: TSV with Group, Type, Price, Unit Cost, Shop 1..10
  (professor asked to keep the Unit Cost column in the copied data).
  With `SHOW_FINANCIALS = true` the old view returns (totals, revenue, profit,
  end-of-game summary, "Copy all data" + "Copy summary (for professor)" in the
  original TSV formats, which have no unit-cost column)
- Prices at or below unit cost ask for confirmation before submitting
- After each round a one-line confirmation that the price was recorded
- Progress (group + prices entered) is saved in localStorage
  (`fmgames-pricing-v2`), so a refresh doesn't lose the game
- The sales table has a "Unit cost" column after Price (each row's own cost)
- On phones: the first column (round + price) stays fixed while the shop
  columns scroll sideways. (Per-shop toggle only exists when financials are on)

Deliberately NOT included (professor's decision — part of the learning is
making sense of raw data, and choices must feel final):
- no charts, no average-per-shop column, no totals/revenue/profit or other derived hints
- no "Start over" button; there is no way to restart from the page

### Demand model (hidden from students)
- Q per shop = 400 − 20×P + 40×Z, Z ~ N(0, 1), rounded UP to an integer (min 0)
  (taken from the professor's earlier, manually run version of the game)
- Unit cost changes during the game (`ROUND_COST = [6, 6, 6, 10, 0]`; `COST = 6`
  is the starting cost, also used for the historical data). This cost shock is a
  critical part of the game: students are only told costs "may change later";
  the new cost is announced at the start of round 4 and round 5 (amber notice +
  amber unit-cost box)
- Profit-maximising price = (20 + cost) / 2: $13 at cost 6 (~140 units/shop,
  ~$980 profit/shop/round), $15 at cost 10, $10 at cost 0
- Noise is seeded by (group number, round, shop) so results are reproducible:
  the same group entering the same prices always gets the same sales

### Parameters to calibrate
All defined at the top of the `<script>` in `pricing-game/index.html`:
- `A`, `B` — demand intercept and slope
- `NOISE_SD` — noise per shop
- `COST` — starting unit cost; `ROUND_COST` — unit cost in each game round
- `HIST_P` — the historical prices shown at the start (max 3: seeds 0–2 are
  reserved for history, game rounds use seeds 3–7)
- `ROUNDS`, `SHOPS` — number of rounds and shops

### Code structure
- Top: CSS styling
- Middle: HTML shell (`<div id="app">`)
- Bottom: JavaScript — seeded PRNG, simulation, game state `S`, screen
  renderers (`renderStart` / `renderGame` / `renderEnd`), copy-to-clipboard
- State only stores the prices entered; all sales are recomputed from the seed.
  Don't change `simulate()` or the seed formula during a teaching term — that
  would change every group's results

## To do
- Polish the pricing game:
  - Calibrate demand parameters once the professor decides on target price range
  - Tweak student-facing instructions (first draft done: "How it works" list)
  - Discourage restarts: group codes done. A group can still replay under its
    OWN number in a private window / other device — next step discussed:
    log every submission to a Google Sheet so the professor sees all attempts
  - Central collection of all groups' results (currently none — see below)
  - Option to add fixed costs per shop per round
  - Professor overview of all groups (needs a backend, e.g. Google Sheet via
    Apps Script; today results only exist in each group's browser and reach
    the professor only if students copy and send the summary)
- New games (discussed with professor):
  - A market entry / Cournot competition game
  - A bargaining / negotiation game
  - A production cost / economies of scale game
