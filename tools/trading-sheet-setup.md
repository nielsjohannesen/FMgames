# Trading game: connecting your Google Sheet

The trading game uses its **own** Google Sheet, separate from the pricing game.
The sheet is the "exchange": it hands out valuations, keeps every student's
portfolio, confirms trades once both sides have recorded them, and feeds the
price board. You do this once; it takes about 15 minutes.

## 1. Create the sheet

1. Go to https://sheets.google.com and create a **blank spreadsheet**.
2. Give it a name, e.g. *Trading game*.

## 2. Add the script

1. In the sheet, open **Extensions → Apps Script**.
2. Delete everything in the editor.
3. Open `tools/trading-sheet.gs` in this repository (on GitHub: open the file and
   click **Copy raw file**) and paste it into the editor.
4. Click **Save**.

## 3. Publish it as a web app

1. Click **Deploy → New deployment**.
2. Click the gear icon next to *Select type* and choose **Web app**.
3. Fill in: *Description* `trading game`, *Execute as* **Me**, *Who has access* **Anyone**.
4. Click **Deploy** and **Authorize access** (on *Google hasn't verified this app*:
   **Advanced → Go to … (unsafe) → Allow**; the script can only touch this sheet).
5. Copy the **Web app URL** (`https://script.google.com/macros/s/…/exec`).

## 4. Send the URL to Claude

Claude puts it in `trading-game/model.js` (`SHEET_URL`), tests it and opens a pull
request. After merging, the game is live.

## Using it in class

- **Student page:** `https://nielsjohannesen.github.io/FMgames/trading-game/`
- **Price board** (for the class monitor; not linked from anywhere):
  `https://nielsjohannesen.github.io/FMgames/trading-game/board.html`
  Preview it any time with made-up trades: `…/trading-game/board.html?demo`
- **Slips:** each student gets a slip with an **alias** (shown to trading partners)
  and a **secret code** (to log in). Claude makes the printable slips. The same
  slips work in every class; hand out as many as there are students.
- **Before each class:** click **Start new class** on the price board. Everyone then
  logs in afresh and gets a new valuation and portfolio. Nothing is deleted.
- **Valuations** are handed out in log-in order so that they are always spread
  evenly over $30–$50 around $40, however many students log in (63 students =
  three of each value). Students who haven't logged in simply don't count.
- **Start trading / Stop trading:** students can log in and look at their portfolio
  before you open the market; they can only record trades while it is open. The
  time axis starts when you first click Start trading.
- **Sound:** the board plays a short ding for every confirmed trade. Browsers only
  allow sound after a click on the page, so click anywhere on the board (e.g. Start
  trading) once. The *Sound* box switches it off.
- **Scoreboard:** after you click **Stop trading**, a **Show scoreboard** button appears. It
  shows every student's gain or loss as a sorted bar (green = gain, red = loss, grey = no
  change) and names only the top 3. Click **Show price chart** to go back.
- **Debrief:** after Stop trading, the **Debrief** button steps through your class's own
  valuations (no names): unordered → sorted into the supply curve (marginal cost) → the
  demand curve (marginal willingness to pay) → the predicted equilibrium → the potential
  gains from trade → what actually happened. Use **Next/Back** or the arrow keys. Rehearse
  any time with `…/board.html?demo` (Stop trading, then Debrief).
- **Predicted equilibrium:** tick the box to draw the dashed $40 line (for the debrief).
- **Your test traders:** codes **AAAA** (TestA) and **BBBB** (TestB). Log in as both in
  two browsers to try a trade. They never appear on the board and don't use up
  valuations.

## How a trade works

Both students record the trade on their own page: the seller as a sale, the buyer
as a purchase, each naming the other's alias. It only counts once both have
recorded the **same number of shares and the same price**. Until then it is
"waiting" and can be cancelled; if the two versions differ, both see the other's
version and sort it out. Confirmed trades are final. Nobody can sell shares they
don't have or spend more cash than they have.

## Updating the script

If Claude changes `tools/trading-sheet.gs`: open the sheet → **Extensions → Apps
Script**, replace the code with the new version, **Save**, then **Deploy → Manage
deployments → pencil (Edit) → Version: New version → Deploy**. Never use *New
deployment* — that creates a different address.

## Things to know

- **What is collected:** log-in codes and aliases, valuations, and every recorded
  trade. No names.
- **Who can see what:** the sheet is private to you. The web-app address (visible in
  the game's code) lets anyone read the confirmed prices and quantities — never
  codes or aliases. Each student's page only gets that student's own portfolio.
- **Tabs:** *Classes* (class start times), *Players* (who logged in, with valuation),
  *Reports* (every recorded trade, with status waiting / confirmed / cancelled),
  *Trades* (confirmed trades), *Control* (start/stop trading).
