# FMgames — Firms & Markets Course Games

## What this is
A collection of interactive games for an MBA course on Firms & Markets,
hosted on GitHub Pages at https://nielsjohannesen.github.io/FMgames/
(served from the `main` branch, repository root).

Plain static HTML/CSS/JS — no build step, no dependencies. Each game is a
single self-contained `index.html`.

## Repository structure
- `index.html` — homepage listing all games with links
- `pricing-game/index.html` — the pricing game (migrated from `nielsjohannesen/first`)
- Future games each get their own subfolder, plus a card on the homepage
- Every game links back to the homepage (`../`) with a "← All games" link

Shared look: navy header, off-white background, white cards. Colours are
CSS variables in `:root` at the top of each file (`--navy`, `--blue`, …).

## The pricing game
Student groups manage 10 shops and try to find the profit-maximising price
over 5 rounds, learning to infer a hidden demand function from noisy sales data.

### Mechanics
- Groups enter a group number at the start (1–999)
- They see historical sales data at 3 pre-set prices ($15, $20, $25)
- Over 5 rounds they set one price → all 10 shops simulate sales independently
- At the end they can copy their results as tab-separated data (pastes into Excel):
  full detail, or a summary for the professor. The TSV format is unchanged from
  the original version — keep it stable, the professor's spreadsheet relies on it
- Two scatter charts (avg units per shop vs price, total profit vs price) with
  hover tooltips; historical points orange, the group's rounds blue and labelled R1–R5
- Prices at or below unit cost ask for confirmation before submitting
- Progress (group + prices entered) is saved in localStorage
  (`fmgames-pricing-v1`), so a refresh doesn't lose the game; "Start over" clears it
- On phones: per-shop columns hidden by default (toggle), Revenue column hidden
  when shop columns are hidden, charts drawn on a narrower canvas

### Demand model (hidden from students)
- Q per shop = 200 − 5×P + noise,  noise ~ N(0, 8)
- Unit cost = $20 per unit
- Profit-maximising price = $30  (yields ~50 units/shop, ~$500 profit/shop/round)
- Noise is seeded by (group number, round, shop) so results are reproducible:
  the same group entering the same prices always gets the same sales

### Parameters to calibrate
All defined at the top of the `<script>` in `pricing-game/index.html`:
- `A`, `B` — demand intercept and slope
- `NOISE_SD` — noise per shop
- `COST` — unit variable cost
- `HIST_P` — the three historical prices shown at the start
- `ROUNDS`, `SHOPS` — number of rounds and shops

### Code structure
- Top: CSS styling
- Middle: HTML shell (`<div id="app">`)
- Bottom: JavaScript — seeded PRNG, simulation, game state `S`, screen
  renderers (`renderStart` / `renderGame` / `renderEnd`), SVG charts
  (`scatter`, `chartsCard`, `wireCharts`), copy-to-clipboard
- State only stores the prices entered; all sales are recomputed from the seed.
  Don't change `simulate()` or the seed formula — that would change every
  group's results

## To do
- Polish the pricing game:
  - Calibrate demand parameters once the professor decides on target price range
  - Tweak student-facing instructions (first draft done: "How it works" list)
  - Option to add fixed costs per shop per round
  - Professor summary page (password-protected or hidden URL)
  - Consider a mailto / Formspree button so students can email results directly
- New games (discussed with professor):
  - A market entry / Cournot competition game
  - A bargaining / negotiation game
  - A production cost / economies of scale game
