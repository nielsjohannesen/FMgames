// Pricing game — shared model and settings.
// Used by both the game (index.html) and the professor's scoreboard
// (scoreboard.html), so the two can never disagree.

// ── Where results are sent ───────────────────────────────────────────────────
// The address of the professor's Google Sheet web app (see tools/pricing-sheet-setup.md).
// Leave empty to switch logging off: the game then works exactly as before.
const SHEET_URL = 'https://script.google.com/macros/s/AKfycbxoDCrLJJ_wk3MnD2Muj4gnstW09JCFkyoxkHmT9LMH_1t-JaHEHGHXpqVumeP_QNJqpQ/exec';

// ── Demand and costs (calibrate here) ────────────────────────────────────────
const A          = 400;   // demand intercept  (Q = A - B*P + noise)
const B          = 20;    // demand slope
const NOISE_SD   = 40;    // noise = standard normal draw × NOISE_SD, per shop per round
const COST       = 6;     // unit cost at the start (also used for the historical data)
const ROUND_COST = [6, 6, 6, 10, 0, 6];   // unit cost in game rounds 1–6 (cost shocks in rounds 4, 5 and 6)
const FREE_UNITS = [0, 0, 0, 0, 0, 1000]; // units that cost nothing, per round, all shops together
                                          // (round 6: first 1,000 units free, then ROUND_COST each)
const FIXED_COST = [0, 0, 0, 0, 0, 5000]; // one-off expense per round, paid whatever the price (round 6)
const SHOPS      = 10;
const ROUNDS     = 6;
const GATED_ROUNDS = [4];   // groups wait before these rounds until the professor opens them on the scoreboard
                            // ([] = no pause; the pause also needs SHEET_URL and the updated sheet script)
const HIST_P     = [7, 9];   // historical prices shown at the start (up to 3)
const TEST_GROUP = 999;      // the professor's own test group (code AAAA): can start over, not on the scoreboard
const HIST_GROUP = 0;        // historical data is simulated as "group 0", so EVERY group sees the same history
                             // (its seeds cannot collide with real groups 1–999)

// Optimal price = (A/B + cost) / 2:  cost 6 → $13,  cost 10 → $15,  cost 0 → $10
// Round 6: still $13 — the free units and the fixed expense don't change the cost
// of the LAST unit sold (~1,400 units > 1,000 free), so they don't change the best price
// Optimal Q per shop ≈ 140 at cost 6,  profit per shop ≈ $980 per round

const costIn = round => ROUND_COST[round - 1] ?? COST;   // unit cost (beyond any free units) in game round 1..ROUNDS
const freeIn  = round => FREE_UNITS[round - 1] ?? 0;
const fixedIn = round => FIXED_COST[round - 1] ?? 0;
// Total cost of selling `units` (all shops together) in game round `round`
const totalCost = (round, units) => fixedIn(round) + costIn(round) * Math.max(0, units - freeIn(round));

// ── Seeded random numbers ────────────────────────────────────────────────────
// Do not change these during a teaching term: every group's sales depend on them.
function rng32(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function normal(rng) {   // Box-Muller
  let u; do { u = rng(); } while (u === 0);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rng());
}

// Units sold in each shop.  roundIdx 0–2 = historical prices;  3–7 = game rounds 1–5
function simulate(group, roundIdx, price) {
  return Array.from({ length: SHOPS }, (_, shop) => {
    const r = rng32((group * 100 + roundIdx) * 1000 + shop + 1);
    return Math.max(0, Math.ceil(A - B * price + normal(r) * NOISE_SD));   // rounded up
  });
}
