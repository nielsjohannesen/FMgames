# Pricing game: connecting your Google Sheet

This connects the pricing game to a Google Sheet in your own Google account.
Every price a group submits is then added to the sheet automatically, and the
scoreboard page reads it from there. You do this once; it takes about 15 minutes.

## 1. Create the sheet

1. Go to https://sheets.google.com and create a **blank spreadsheet**.
2. Give it a name, e.g. *Pricing game results*.

## 2. Add the script

1. In the sheet, open the menu **Extensions → Apps Script**. A new tab opens
   with a code editor containing a few lines (`function myFunction() …`).
2. Delete everything in the editor.
3. Open the file `tools/pricing-sheet.gs` from this repository
   (on GitHub: open the file and click the **Copy raw file** button), and
   paste it into the editor.
4. Click the **Save** icon (or press Ctrl+S / Cmd+S).

## 3. Publish it as a web app

1. In the Apps Script tab, click the blue **Deploy** button (top right) →
   **New deployment**.
2. Click the gear icon next to *Select type* and choose **Web app**.
3. Fill in:
   - *Description*: anything, e.g. `pricing game`
   - *Execute as*: **Me**
   - *Who has access*: **Anyone**
4. Click **Deploy**.
5. Google asks you to **Authorize access**. Choose your account. You may see a
   warning that *Google hasn't verified this app*: that is normal for your own
   scripts. Click **Advanced → Go to (your project name) (unsafe)** and then
   **Allow**. The script can only touch this one spreadsheet.
6. Copy the **Web app URL** it shows. It looks like
   `https://script.google.com/macros/s/AKfy…/exec`.

## 4. Send the URL to Claude

Send the URL in the chat. Claude puts it in `pricing-game/model.js`
(`SHEET_URL`), tests it, and opens a pull request. After merging, the game
starts sending results.

## Using it in class

- **Scoreboard:** `https://nielsjohannesen.github.io/FMgames/pricing-game/scoreboard.html`
  (not linked from anywhere, so keep it to yourself). It refreshes every 10 seconds.
  Pick *Profit after Round 2* at the break. *Show prices* adds each group's prices.
  Hovering over a group shows its round-by-round details.
- **Preview** the scoreboard any time with made-up data:
  `…/pricing-game/scoreboard.html?demo`
- **Before each class:** click **Start new class** on the scoreboard (you can give
  it a name, e.g. *Afternoon class*). The scoreboard then shows only submissions
  from that moment on. Nothing is deleted: earlier classes stay in the sheet, and
  you can look at them again with the **Class** menu. The start times are stored
  in a *Classes* tab in your sheet, so this works on any computer, and a scoreboard
  that is already open switches to the new class by itself.
- **Pause before round 4:** groups play rounds 1–3 at their own pace. After
  round 3 they see *Please wait — your instructor will open round 4 shortly*
  instead of the price box (they can still look at and copy their data; the new
  unit cost is not shown yet). The scoreboard shows how many groups are waiting.
  When the discussion is over, click the green **Open round 4** button: all
  groups continue within a few seconds. Groups that only finished round 2 play
  round 3 and go straight on.
- **Group codes:** use the same slips (groups 1–15) in every class. Each group
  can play once per class: entering its number and code on another device
  continues its game where it left off, so starting over to redo choices is
  impossible.
- **Start new class before each class.** This resets the groups (group 1 can start
  a fresh game with the same code) and closes round 4 again. If you forget it, the
  afternoon's group 1 would land in the morning's finished game.
- **Your own test group:** group **999**, code **AAAA**. It can start over any
  time and never appears on the scoreboard.

## Updating the script

When Claude changes `tools/pricing-sheet.gs`, update the copy in your sheet like this.
The web-app address stays the same, so nothing else needs to change.

1. Open your sheet → **Extensions → Apps Script**.
2. Select all the code in the editor and delete it.
3. Paste in the new version of `tools/pricing-sheet.gs` (on GitHub: open the file
   and click **Copy raw file**). Click **Save**.
4. Click **Deploy → Manage deployments**. Click the **pencil** icon (Edit).
5. Under **Version**, choose **New version**. Click **Deploy**.
   (If Google asks you to authorize again, allow it as before.)

Do **not** use *Deploy → New deployment*: that creates a different address.

## Things to know

- If the sheet can't be reached, waiting groups keep waiting and see a
  "connection problem" note; they continue as soon as the connection is back.
- **What is collected:** time, group number, round, price, unit cost, the ten
  shop quantities, and a random ID for the browser session. No names or other
  personal data.
- **Who can see the data:** the sheet itself is private to you. However, anyone
  who knows the web-app URL can read the submissions (group numbers and prices),
  and the URL is visible in the game's code. Someone could in principle also send
  made-up rows; the scoreboard recalculates sales from the prices, so made-up
  sales figures have no effect.
