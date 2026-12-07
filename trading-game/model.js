// Trading game — shared model and settings.
// Used by the student page (index.html), the price board (board.html) and the
// code-slip generator, so they can never disagree.

// ── Where trades are sent ────────────────────────────────────────────────────
// The address of the professor's Google Sheet web app for THIS game
// (see tools/trading-sheet-setup.md). Empty = not connected.
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbwUhwRF2pVmOV4yhz_X8we1CxW_bjrketxHmTD3SKan-hAag5MYrwV0istHG2VxrfRX/exec';

// ── Portfolios ───────────────────────────────────────────────────────────────
const SHARES       = 3;     // shares each student starts with
const START_WEALTH = 300;   // everyone starts with the same wealth at their own valuation:
                            // cash = START_WEALTH − SHARES × valuation
const startCash = v => START_WEALTH - SHARES * v;
const PRICE_WARN = 100;     // prices above this ask "are you sure?"

// ── Private valuations ───────────────────────────────────────────────────────
// Handed out by the sheet in log-in order, from a cycle of 21 that contains every
// value 30..50 exactly once. Each cycle starts at 40 and then adds mirror-image
// pairs (30 & 50, 35 & 45, ...) spread over the range, so after ANY number of
// log-ins the valuations are spread evenly and balanced around 40 — the
// predicted equilibrium price. 63 students = exactly three of each value.
const VAL_CENTER  = 40;
const VAL_OFFSETS = [10, 5, 8, 3, 9, 4, 7, 2, 6, 1];
const VAL_CYCLE   = [VAL_CENTER, ...VAL_OFFSETS.flatMap(o => [VAL_CENTER - o, VAL_CENTER + o])];
const valuationFor = order => VAL_CYCLE[order % VAL_CYCLE.length];   // order = 0 for the first log-in
// Price board range. Deliberately WIDER than the valuations (30–50), so the axis
// doesn't hint at plausible prices; prices outside it are drawn on the edge in red.
const PRICE_LO = 20, PRICE_HI = 60;

// ── Codes and aliases ────────────────────────────────────────────────────────
// Each slip has a secret code (to log in) and a public alias (to name your
// trading partner). Slip i has alias ALIASES[i] and code codeFor(i).
// Change CODE_SALT to issue a completely new set of codes.
const ALIASES = [
  'Otter', 'Falcon', 'Mango', 'Lion', 'Panda', 'Tiger', 'Koala', 'Zebra', 'Lemon', 'Maple',
  'Cedar', 'Robin', 'Eagle', 'Horse', 'Camel', 'Rabbit', 'Dolphin', 'Raven', 'Shark', 'Whale',
  'Penguin', 'Hippo', 'Monkey', 'Puma', 'Rhino', 'Turtle', 'Squid', 'Tapir', 'Walrus', 'Owl',
  'Bear', 'Fox', 'Cobra', 'Dingo', 'Wolf', 'Duck', 'Jaguar', 'Kiwi', 'Lobster', 'Frog',
  'Goat', 'Parrot', 'Sheep', 'Salmon', 'Mouse', 'Apple', 'Banana', 'Cherry', 'Peach', 'Plum',
  'Olive', 'Pepper', 'Ginger', 'Basil', 'Melon', 'Grape', 'Papaya', 'Cocoa', 'Walnut', 'Almond',
  'Rocket', 'Planet', 'Nova', 'Orbit', 'Star', 'Galaxy', 'Breeze', 'Thunder', 'Ocean', 'Canyon',
  'Island', 'Volcano', 'Forest', 'Meadow', 'River', 'Harbor', 'Rainbow', 'Crystal', 'Sun', 'Willow'
];
// The professor's two test traders: never on the price board, don't use up valuations
const TEST_TRADERS = [{ alias: 'TestA', code: 'AAAA', valuation: 35 },
                      { alias: 'TestB', code: 'BBBB', valuation: 45 }];
const isTestAlias = a => TEST_TRADERS.some(t => t.alias === a);

const CODE_SALT     = 'FM-trading-2027';
const CODE_ALPHABET = 'ACDEFHJKMNPRTUVWXY3479';   // no look-alikes (0/O, 1/I/L, 5/S, 2/Z, 8/B)
function codeFor(i) {
  let h = 0x811c9dc5;                               // FNV-1a hash of salt + slip number
  for (const ch of CODE_SALT + ':' + i) { h ^= ch.charCodeAt(0); h = Math.imul(h, 0x01000193) >>> 0; }
  let s = h >>> 0, c = '';
  for (let k = 0; k < 4; k++) {                    // small xorshift generator seeded by the hash
    s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0;
    c += CODE_ALPHABET[s % CODE_ALPHABET.length];
  }
  return c;
}
// Code typed by a student → { alias, test } or null
function traderForCode(code) {
  code = String(code || '').trim().toUpperCase();
  const t = TEST_TRADERS.find(x => x.code === code);
  if (t) return { alias: t.alias, test: true };
  const i = ALIASES.findIndex((_, k) => codeFor(k) === code);
  return i >= 0 ? { alias: ALIASES[i], test: false } : null;
}

// ── Formatting ───────────────────────────────────────────────────────────────
const money = n => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US',
  { minimumFractionDigits: Number.isInteger(Math.round(n * 100) / 100) ? 0 : 2, maximumFractionDigits: 2 });
