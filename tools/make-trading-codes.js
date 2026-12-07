// Printable code slips for the trading game: one slip per student with the
// public alias (shown to trading partners) and the secret log-in code.
//
// Usage:  node tools/make-trading-codes.js [number of slips, default all 80] [output folder]
// Writes trading-game-codes.html and .pdf. Do NOT commit the output.
// The codes come from trading-game/model.js itself, so slips always match the game.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ctx = {}; vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.resolve(__dirname, '../trading-game/model.js'), 'utf8') +
  '\n;this.out = { ALIASES, TEST_TRADERS, codeFor, START_WEALTH, SHARES };', ctx);
const { ALIASES, TEST_TRADERS, codeFor } = ctx.out;
const n = Math.min(ALIASES.length, +(process.argv[2] || ALIASES.length));
const OUT = path.resolve(process.argv[3] || '.') + '/';
const slips = ALIASES.slice(0, n).map((a, i) => [a, codeFor(i)]);
if (new Set(slips.map(s => s[1])).size !== slips.length) throw new Error('Duplicate codes — change CODE_SALT in model.js');

const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Trading Game — slips</title><style>
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;margin:1.2cm;color:#1a2744}
h1{font-size:17px;margin:0 0 4px} p{font-size:11.5px;color:#555;margin:0 0 12px}
.slips{display:grid;grid-template-columns:repeat(3,1fr);border-top:1px dashed #999;border-left:1px dashed #999}
.slip{border-right:1px dashed #999;border-bottom:1px dashed #999;padding:12px 10px;text-align:center;break-inside:avoid;height:3.6cm}
.t{font-size:9.5px;text-transform:uppercase;letter-spacing:.06em;color:#777}
.l{font-size:9.5px;color:#777;margin-top:7px}
.a{font-size:24px;font-weight:700;margin:1px 0 2px}
.c{font-size:20px;font-weight:700;letter-spacing:.22em;font-family:ui-monospace,Menlo,monospace}
.page{break-before:page} table{border-collapse:collapse;font-size:12px} td{padding:2px 14px 2px 0;font-family:ui-monospace,Menlo,monospace}
.cols{columns:4;column-gap:20px}
</style></head><body>
<h1>Trading Game — student slips (keep private)</h1>
<p>Cut along the dashed lines; one slip per student. The same slips work in every class (click <em>Start new class</em> on the price board between classes). Unused slips are fine: valuations are handed out in log-in order.</p>
<div class="slips">${slips.map(([a, c]) => `<div class="slip"><div class="t">Trading Game · Firms &amp; Markets</div>
  <div class="l">Your alias — show this to your trading partners</div><div class="a">${a}</div>
  <div class="l">Your secret code — log in with this, keep it to yourself</div><div class="c">${c}</div></div>`).join('')}</div>
<section class="page"><h1>Overview</h1>
<p>Your own test traders (not on the price board; log in as both in two browsers to try a trade):
${TEST_TRADERS.map(t => `<strong>${t.alias}</strong> code <strong>${t.code}</strong>`).join(' and ')}.</p>
<div class="cols">${slips.map(([a, c], i) => `<div style="font-size:12px;font-family:ui-monospace,Menlo,monospace;padding:1px 0">${String(i + 1).padStart(2, ' ')} ${a.padEnd(8, ' ')} ${c}</div>`).join('')}</div>
</section></body></html>`;

(async () => {
  fs.writeFileSync(OUT + 'trading-game-codes.html', html);
  const b = await chromium.launch(); const p = await b.newPage();
  await p.route(/^https?:/, r => r.abort());   // never contact anything
  await p.goto('file://' + OUT + 'trading-game-codes.html');
  await p.pdf({ path: OUT + 'trading-game-codes.pdf', format: 'A4' });
  await b.close();
  console.log(`${slips.length} slips, first: ${slips.slice(0, 3).map(s => s.join('=')).join(' ')}\nWrote ${OUT}trading-game-codes.pdf`);
})();
