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
  full detail, or a summary for the professor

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
  renderers (`renderStart` / `renderGame` / `renderEnd`), copy-to-clipboard

## To do
- Polish the pricing game:
  - Calibrate demand parameters once the professor decides on target price range
  - Add a chart showing price vs. profit as rounds accumulate
  - Tweak student-facing instructions
  - Mobile layout
  - Option to add fixed costs per shop per round
  - Professor summary page (password-protected or hidden URL)
  - Consider a mailto / Formspree button so students can email results directly
- New games (discussed with professor):
  - A market entry / Cournot competition game
  - A bargaining / negotiation game
  - A production cost / economies of scale game
