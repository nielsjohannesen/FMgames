# FMgames — Firms & Markets Course Games

## What this is
A collection of interactive games for an MBA course on Firms & Markets,
hosted on GitHub Pages at https://nielsjohannesen.github.io/FMgames/
(served from the `main` branch, repository root).

Plain static HTML/CSS/JS — no build step, no dependencies. Each game lives in
its own folder (`index.html`, plus shared files where needed).

## Repository structure
- `index.html` — neutral placeholder page with NO links to games
- `pricing-game/index.html` — the pricing game (migrated from `nielsjohannesen/first`)
- `pricing-game/model.js` — demand model, costs, rounds and `SHEET_URL`; shared by
  the game and the scoreboard so they can never disagree
- `pricing-game/scoreboard.html` — professor's live scoreboard (unlinked URL;
  `?demo` shows made-up data)
- `tools/pricing-sheet.gs` — Google Apps Script the professor pastes into a Google
  Sheet; `tools/pricing-sheet-setup.md` — step-by-step setup guide for the professor
- `trading-game/` — the trading game: `index.html` (students), `board.html` (price
  board for the class monitor, unlinked; `?demo`), `model.js` (shared settings),
  `debrief.html` (students' debrief page, unlinked), `animation.html` (the same debrief
  playing by itself like a video, unlinked), `debrief.js` + `debrief.css` (the
  debrief chart, shared by board, students' page and PNG export);
  `tools/trading-sheet.gs` + `tools/trading-sheet-setup.md` (its OWN Google Sheet);
  `tools/make-trading-codes.js` makes the alias + code slips (output git-ignored)
- `tools/make-debrief-figures.js` — clean PNG debrief figures for the professor's PowerPoint
  (output `debrief-figures/`, git-ignored)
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
over 6 rounds, learning to infer a hidden demand function from noisy sales data.

### Mechanics
- Groups enter a group number (1–999) AND a 4-character group code at the start.
  Codes are switched ON (`REQUIRE_CODES = true`, set on 2026-12-06 for use in class).
  Codes come from `groupCode(g)` (hash of `CODE_SALT` + group); change
  `CODE_SALT` to issue a new set. The professor uses ONE set of slips, groups
  1–15 (12 + 3 spares), in every class: `node tools/make-pricing-codes.js 15 <folder>`
  (also accepts named ranges like "Morning:1-12,Afternoon:21-32"; the overview page
  lists the test group; uses the page's own function, so slips always match).
  Codes are not real security (the salt is public JS)
- ONE GAME PER GROUP PER CLASS, ON ANY DEVICE (professor's choice): at the start
  the game asks the sheet (`?status=1&group=N`) which rounds the group already
  submitted in the current class and continues from there ("Welcome back"), on
  any device; starting over is impossible. The script refuses a second
  submission of a round a group already has in this class (`{conflict:true}`);
  the losing device then reloads the group's choices. "Start new class" resets
  everything: a saved game from an earlier class returns to the start screen,
  and outbox items carry `classId`, so late ones from an earlier class are
  dropped (`{stale:true}`). If the sheet can't be reached at the start, the group
  can't start (error message, try again). Old script (no `classId`) → as before
- TEST GROUP `TEST_GROUP = 999`, code AAAA (special case in `groupCode`): always
  starts fresh, has a "Start over" bar, never on the scoreboard, not subject to
  the one-game rule; it does pause like everyone else
- They see historical sales data at 2 pre-set prices ($7, $9) — professor's choice.
  The historical data is the SAME for every group (simulated as `HIST_GROUP = 0`);
  professor's requirement. The professor chose to KEEP this exact draw: averages
  284.2 units/shop at $7 and 212.5 at $9 (true 260 and 220), i.e. a misleadingly
  steep implied slope (−35.85 vs −20) pointing to ~$10.50 instead of $13.
  Don't change `HIST_GROUP`, `HIST_P`, `A`, `B`, `NOISE_SD` or the seed formula
  without asking — any of these would change the history
- Over 6 rounds they set one price → all 10 shops simulate sales independently
- MINIMAL INFORMATION MODE (`SHOW_FINANCIALS = false`, professor's choice):
  students see only the price, the unit cost and the units sold in each shop.
  No totals, revenue, profit, "best round" or total-profit box anywhere. One
  "Copy data" button: TSV with Group, Type, Price, Unit Cost, Shop 1..10
  (professor asked to keep the Unit Cost column in the copied data).
  The button is there from round 1, before any price is chosen, so groups can
  analyse the historical data in a spreadsheet first (professor's intent).
  With `SHOW_FINANCIALS = true` the old view returns (totals, revenue, profit,
  end-of-game summary, "Copy all data" + "Copy summary (for professor)" in the
  original TSV formats, which have no unit-cost column)
- Prices at or below unit cost ask for confirmation before submitting
- After each round a one-line confirmation that the price was recorded
- "How it works" is shown in full on the start screen; in the game it is folded
  (click to open) from round 1 on.
- END OF GAME ONLY (`SHOW_FINAL_PROFIT = true`, professor's choice 2026-12-07): after
  the last price, "Game complete! Your total profit across all 6 rounds is $X", and
  the table gets Revenue, Costs, Profit columns per round (– for history) plus a
  Total row. The end-screen "Copy data" adds Fixed Expense, Revenue, Costs, Profit.
  During the game the minimal-information rules below still apply
- Progress (group + prices entered) is saved in localStorage
  (`fmgames-pricing-v2`), so a refresh doesn't lose the game
- The sales table has a "Unit cost" column after Price (each row's own cost)
- On phones: the first column (round + price) stays fixed while the shop
  columns scroll sideways. (Per-shop toggle only exists when financials are on)

Deliberately NOT included (professor's decision — part of the learning is
making sense of raw data, and choices must feel final):
- no charts, no average-per-shop column, no totals/revenue/profit or other derived
  hints DURING the game (profit is only revealed at the very end, see above)
- no "Start over" button; there is no way to restart from the page

### Demand model (hidden from students)
- Q per shop = 400 − 20×P + 40×Z, Z ~ N(0, 1), rounded UP to an integer (min 0)
  (taken from the professor's earlier, manually run version of the game)
- Unit cost changes during the game (`ROUND_COST = [6, 6, 6, 10, 0, 6]`; `COST = 6`
  is the starting cost, also used for the historical data). This cost shock is a
  critical part of the game: students are only told costs "may change later";
  the new cost is announced at the start of rounds 4, 5 and 6 (amber notice +
  amber unit-cost box)
- ROUND 6 (added 2026-12-07): the first 1,000 units (all 10 shops together,
  `FREE_UNITS`) cost $0, each further unit $6, plus an unexpected one-off expense
  of $5,000 (`FIXED_COST`) paid whatever the price. `totalCost(round, units)` in
  `model.js` is used by the game and the scoreboard. Shown as "$0/$6*" with a
  footnote. Best price is still $13 (~1,400 units > 1,000, so the last unit costs
  $6): the lesson is that sunk/fixed and inframarginal costs don't move the price.
  No below-cost confirmation in round 6. The game reports `cost: 6` (the
  marginal cost) to the sheet, so the sheet script needed no change
- Profit-maximising price = (20 + cost) / 2: $13 at cost 6 (~140 units/shop,
  ~$980 profit/shop/round), $15 at cost 10, $10 at cost 0
- Noise is pseudo-random, seeded by (group number, round, shop):
  seed = (group × 100 + roundIdx) × 1000 + shop + 1. So the same group entering
  the same prices always gets the same sales — also across classes. Professor
  is fine with this and reuses groups 1–12 in every class (decided 2026-12-06).
  The noise draw does not depend on the price

### Results logging and scoreboard
- Each submitted round is POSTed (as text/plain JSON, no CORS preflight) to the
  professor's Google Apps Script web app (`SHEET_URL` in `model.js`). Empty
  `SHEET_URL` = logging off. Fields: game, id (`session-round-random`, unique
  per device), session, group, round, price, cost, sales[10], sentAt, classId
- The game keeps unsent rounds in a localStorage outbox
  (`fmgames-pricing-outbox`) and retries every 15 s / when back online. The
  script ignores repeated submission IDs and rejects malformed data
- A "session" is one group's play-through in a class; a device that continues a
  group's game takes over its session
- Scoreboard reads all rows (GET) every 10 s; uses each group's FIRST session;
  recomputes sales from group + price with `simulate()` (trusts prices, not
  reported numbers); profit uses `costIn(round)`. Round selector "Profit after
  round k" (defaults to the latest round at least half the groups finished),
  "Show prices", hover = round-by-round details
- "Split by round" (default on): each bar is stacked, one segment per round
  (colours --r1..--r6, a validated categorical palette; segments labelled R1..R6
  where wide enough, legend above). Gains stack right from zero, losses left;
  the value label is the net total
- Classes (replaced the old "Today only" filter): "Start new class" button POSTs
  `{action: 'newClass', label}`; the script appends a row to a "Classes" tab.
  GET returns `{rows, classes}`. A class = submissions from its start until the
  next class starts; rows before the first class form a "Before the first class"
  window. The Class menu follows the newest class unless the professor picked an
  older one. Stored in the sheet so it works across computers. If the script is
  the old version (no `classes` in the GET reply), the scoreboard falls back to
  today's submissions and shows a notice asking to update the script
- After changing `tools/pricing-sheet.gs`, the professor must paste it into the
  sheet and redeploy as a NEW VERSION of the existing deployment (steps in the
  setup guide) — the /exec address stays the same
- TESTING: never send test data to the real sheet. `model.js` holds the real
  `SHEET_URL`; local test servers must replace it (regex), and test browsers
  should block requests to script.google.com
- Professor plans a class break after ~20 min of play to discuss strategies,
  with the scoreboard on the projector. Groups should have done at least round 2,
  round 3 if they like (professor wants that flexibility)
- PAUSE before round 4 (`GATED_ROUNDS = [4]` in `model.js`): after round 3 the
  price box is replaced by a "please wait" card (table + Copy data stay). The game
  polls `SHEET_URL?status=1` every 5 s; the script answers
  `{gate: {opened: [rounds opened since the latest class start]}}`. The scoreboard's
  green "Open round 4" button POSTs `{action: 'openRound', round}` (stored in a
  "Control" tab) and shows how many groups of the latest class are waiting, then
  "✓ Round 4 opened at hh:mm". While waiting, the round-4 cost ($10) is NOT
  shown yet (info box shows the old cost); it appears once the round is open. Starting a new class closes it again. Once a game
  has seen the round open, it stays open (saved in localStorage as `opened`).
  Never blocks if `SHEET_URL` is empty or the script is old (no `gate` in reply);
  network errors keep it waiting with a "Connection problem — still trying" line.
  The full GET also returns `control`; old script → button disabled
- Tested locally by running `tools/pricing-sheet.gs` in Node with a fake
  SpreadsheetApp behind a local HTTP server

### Parameters to calibrate
All defined in `pricing-game/model.js`:
- `A`, `B` — demand intercept and slope
- `NOISE_SD` — noise per shop
- `COST` — starting unit cost; `ROUND_COST` — unit cost in each game round;
  `FREE_UNITS`, `FIXED_COST` — free units and one-off expense per round
- `HIST_P` — the historical prices shown at the start (max 3: seeds 0–2 are
  reserved for history, game rounds use seeds 3–8)
- `ROUNDS`, `SHOPS` — number of rounds and shops

### Code structure
- Top: CSS styling
- Middle: HTML shell (`<div id="app">`)
- `model.js` (loaded first): parameters, seeded PRNG, `simulate()`, `costIn()`
- Inline script: display switches, group codes, game state `S`, results outbox,
  screen renderers (`renderStart` / `renderGame` / `renderEnd`), copy-to-clipboard
- State only stores the prices entered; all sales are recomputed from the seed.
  Don't change `simulate()` or the seed formula during a teaching term — that
  would change every group's results

## The trading game (first class of the course)
Students get 3 shares + cash and a private valuation, walk around the room and
trade face to face; the price board on the class monitor shows every confirmed
trade (price vs time since trading started) and dings for each one.

- LOG-IN: slip with a public ALIAS (single fun word, e.g. Otter) and a secret
  4-character CODE (`codeFor(i)`, `ALIASES[i]` in `model.js`; 80 slips; 20 hard
  aliases replaced by simple words on 2026-12-07 (codes unchanged); change
  `CODE_SALT` for new codes). No name prompt (professor's choice). Same slips every
  class; "Start new class" on the board resets everything
- VALUATIONS handed out by the SHEET in log-in order from `VAL_CYCLE` (21 values
  30..50, each once per cycle: 40, then mirror pairs 30&50, 35&45, …), so any number
  of students is balanced around 40; 63 = three of each. Test traders TestA/AAAA
  (v35) and TestB/BBBB (v45) don't use up valuations, can only trade with each
  other, never on the board. `VAL_CYCLE` and the test traders are duplicated in
  `tools/trading-sheet.gs` — keep them in sync
- PORTFOLIO: `SHARES = 3`, cash = `START_WEALTH` (300) − 3 × valuation (professor's
  past manual setup). With whole shares the predicted equilibrium is ~$40–41
  (buyers can afford a 4th share at $40); the board's dashed line says $40
- TRADES: both sides record ("I just sold X shares at $Y per share to ALIAS" /
  "bought … from ALIAS"); the sheet confirms only when both match (opposite sides,
  same shares, same price). One waiting trade per student; it can be cancelled
  until confirmed; a mismatch shows both versions. Confirmed trades are FINAL (no
  undo, professor's choice). No short selling/borrowing, whole shares, price > $100
  asks "are you sure?". Trades only while the professor has trading open
  (Start/Stop trading on the board)
- Student page (simplified 2026-12-07, professor's layout): log-in screen = traders
  illustration (inline SVG) + "Enter the trading game" + code box. Main screen, top
  to bottom: alias + valuation (always shown), "Record a trade", balance sheet
  (Total wealth with gain since start / Cash / X shares × valuation = value), own
  trades, folded "How it works". "Log out" in the header (back to log-in; the
  portfolio stays in the sheet, logging in again continues it). Polls the
  sheet every 2 s while waiting, 15 s otherwise (Apps Script concurrency); re-rendering keeps typed input.
  SPEED (2026-12-07): every Apps Script call costs ~2–3 s (Google's overhead, measured), so
  join/report/cancel replies carry the student's updated page (`view`, same as GET ?me) and
  the page uses it instead of a second GET (old script without `view` → falls back to GET).
  The script reads each tab at most once per request (`rows_` cache, cleared by `append_`
  and after cell edits). Record buttons are enabled before trading starts (the sheet answers
  "Trading has not started yet"), so nobody waits for the 15 s poll after Start trading
  Code + class remembered in localStorage (`fmgames-trading-v1`); a new class sends
  the browser back to log-in
- Board asks again 1 s after each answer (so every ~3–4 s); Web Audio ding per new trade (max 6 per refresh; needs a
  click on the page first). Price axis FIXED to $20–$60 (`PRICE_LO/HI` in
  `model.js`; deliberately wider than the 30–50 valuations so the axis gives no
  hint); prices outside are drawn on the edge as red triangles (▲ above,
  ▼ below) with the legend "Price outside range" (hover shows the price); stats keep the true prices. Thin dotted line joins the
  trades in time order. "Show predicted equilibrium" checkbox does NOT say $40
  (students don't know the valuation distribution); the line label does
- SCOREBOARD (added 2026-12-07): once trading is stopped, the board shows a "Show scoreboard"
  button (toggles with "Show price chart"; hidden again if trading reopens). The board GET
  includes `scores` ONLY when the state is 'closed': every non-test student's gain (wealth at
  own valuation − starting wealth), sorted, with `rank` (ties share a rank) and `alias` only
  for ranks 1–3 with a gain > 0 (professor: just name the top 3). Board draws sorted bars
  (green gain / red loss / grey no change), podium with medals, stats: students, gains,
  losses, no change, total gains from trade. Nothing on the students' phones (professor's
  choice). Old script (no `scores`) → button disabled with a tooltip
- DEBRIEF (added 2026-12-07, wording by the professor): "Debrief" button next to Show
  scoreboard (only once trading is stopped). The board GET then also sends `valuations`
  (non-test, sorted, no aliases). Five steps (Back/Next, arrow keys; stats tiles hidden), titles
  and texts are the professor's exact wording: 1 "Your valuations" (one small navy dot per student, fixed
  shuffle, no x-axis label). DOTS THROUGHOUT (professor, 2026-12-10): no bars or staircase lines;
  each student has a blue supply dot and a red demand dot in the middle of their SHARES-wide step.
  From step 2 on, each row of dots gets a BAND (professor, 2026-12-10): a broad see-through line
  (30% opacity, same width all along, round ends) along the least-squares straight line through
  the dots, just wide enough to cover every dot; it fades in after the dots have sorted. Shows the
  usual straight curve while making clear it is a rough approximation
  Price axis $25–$55, labels every $5 (professor, 2026-12-10, for steeper curves), 2 "The supply curve" (ascending; x axis "Number of shares
  offered"), 3 "The demand curve" (descending; "Number of shares wanted"), 4 "Predicted equilibrium" (both curves + ONE dashed horizontal line across
  the whole chart, labelled "Predicted price: $P"; no quantity line, no dot), 5 "Potential gains from trade" (shaded between the curves up to the crossing,
  QUALITATIVE ONLY, no $ amount). The "what actually happened" step was dropped by the
  professor. Steps 2–3 have no curve labels; from step 4 on: "The demand curve traces out the
  buyers' marginal willingness to pay" (above the demand curve, left) and "The supply curve
  traces out the sellers' marginal cost" (below the supply curve, left).
  Convention (professor's choice): each student supplies SHARES shares and demands at most
  SHARES more, so each valuation is a step 3 shares wide; `equilibrium()` finds the crossing
  (63 balanced students → $40, 90 shares). Dots are created once and moved with CSS
  transforms so steps animate; the 3-s refresh doesn't redraw unless the step or size
  changes. Chart fonts match the professor's PowerPoint slides (Arial, black, 20px, labels not
  bold; 2026-12-10). Colours: supply blue, demand RED (professor's choice), gains green. `?demo`
  works (63 valuations from VAL_CYCLE)
- DEBRIEF IN THREE PLACES (professor, 2026-12-10), all drawn by `drawDebrief(svg, vals, step,
  opts)` in `debrief.js` (texts: `debriefTexts(vals)`), so they always match:
  1. the board (class's real valuations, with titles and texts);
  2. `debrief.html` for students at home, at their own pace (demo class of 63, titles and texts,
     Back/Next + arrow keys, fixed 1000×560 drawing that scales with the page);
     `animation.html` is the same page but plays itself (professor, 2026-12-10): each step stays
     (2.5 s + 0.33 s per word of its text) / 4: 4 times faster, professor 2026-12-10 (~16 s in all), progress bar, Pause/Play, "Play again" at
     the end; Back/Next/arrow keys still work;
  3. `node tools/make-debrief-figures.js [folder]`: PNGs for slides, NO titles/texts, demo
     class, 720×450 at 3× (4:3 slide, chart text ≈18 pt), dots a bit bigger (`dotSize` 0.42):
     1-valuations, 2-supply, 3-demand, 4a-equilibrium (WITHOUT the blue/red curve labels),
     4b-equilibrium-with-labels, 5-gains-from-trade.
  "Potential gains from trade" label is on two lines, above the dashed line, left
  The chart ALWAYS animates, also when the computer asks for reduced motion (the professor's
  computer has that on, so the pages jumped from step to step); only the PNG export turns it off
  (class "static" on the svg). Bump `debrief.css?v=N` in all three pages after CSS changes
- Sheet API: POST actions newClass, start, stop, join {code, alias}, report {code,
  side, shares, price, other}, cancel {code}; GET (board: trades without aliases,
  trader count, trading state), GET ?me=CODE (own portfolio, waiting report incl.
  the partner's mismatching version, aliases in class for autocomplete). Class ids
  are "C<ms>" (never date-like); code column is text-formatted
- `SHEET_URL` in `trading-game/model.js` is set to the professor's trading sheet
  (connected 2026-12-07; live test with TestA/TestB only: 1 share at $40, confirmed;
  each POST takes 2–3 s). Same testing rule as the pricing game: local stand-in
  only; the real sheet may only be touched with the test traders

## To do
- Polish the pricing game:
  - Calibrate demand parameters once the professor decides on target price range
  - Tweak student-facing instructions (first draft done: "How it works" list)
  - Results logging + scoreboard built and connected to the professor's Google
    Sheet (`SHEET_URL` set, tested end to end on 2026-12-05 with a group-999 row).
    This cloud environment ("FMgames") allows script.google.com and
    script.googleusercontent.com so Claude can test against the sheet
  - Option to add fixed costs per shop per round
- New games (discussed with professor):
  - A market entry / Cournot competition game
  - A bargaining / negotiation game
  - A production cost / economies of scale game
