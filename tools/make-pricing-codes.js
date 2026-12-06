// Printable group-code slips for the pricing game.
//
// Usage:  node tools/make-pricing-codes.js <groups> [output folder]
//   <groups>  a number (groups 1..N; default 15), or ranges with optional names,
//             e.g. "Morning class:1-12,Afternoon class:21-32"
// Writes pricing-game-codes.html and .pdf (one page of cut-out slips per range,
// plus an overview). Do NOT commit the output: the codes should stay private.
//
// The codes come from groupCode() in pricing-game/index.html itself, so the
// slips always match what the game accepts.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const spec = process.argv[2] || '15';
const OUT = path.resolve(process.argv[3] || '.') + '/';   // output folder (must exist)
const ranges = /^\d+$/.test(spec)
  ? [{ name: '', from: 1, to: +spec }]
  : spec.split(',').map(part => {
      const m = part.trim().match(/^(?:(.+):)?\s*(\d+)\s*-\s*(\d+)$/);
      if (!m) throw new Error('Cannot read range "' + part + '" (use e.g. "Morning class:1-12")');
      return { name: (m[1] || '').trim(), from: +m[2], to: +m[3] };
    });

(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.route(/^https?:/, r => r.abort());   // never contact the results sheet
  await p.goto('file://' + path.resolve(__dirname, '../pricing-game/index.html'));
  for (const r of ranges) {
    r.codes = await p.evaluate(([a, z]) => Array.from({ length: z - a + 1 }, (_, i) => [a + i, groupCode(a + i)]), [r.from, r.to]);
    console.log(`${r.name || 'Groups'} ${r.from}-${r.to}: ${r.codes.length} codes, first: ${r.codes.slice(0, 3).map(c => c.join('=')).join(' ')}`);
  }
  const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  const section = (r, i) => `<section class="${i ? 'page' : ''}">
    <h1>Pricing Game — group codes${r.name ? ' · ' + esc(r.name) : ''} (keep private)</h1>
    <p>Groups ${r.from}–${r.to}. Cut along the dashed lines and give each group its slip. Students enter the group number and code on the start screen. Codes are not case-sensitive.
       The same slips can be used in every class: each group can play once per class, and <em>Start new class</em> on the scoreboard resets this.</p>
    <div class="slips">${r.codes.map(([g, c]) => `<div class="slip"><div class="t">Pricing Game</div><div class="g">Group ${g}</div><div class="c">${c}</div></div>`).join('')}</div>
  </section>`;
  const testCode = await p.evaluate(() => typeof TEST_GROUP === 'number' ? [TEST_GROUP, groupCode(TEST_GROUP)] : null);
  const overview = `<section class="page"><h1>Overview</h1>${testCode ? `<p>Your own test group: <strong>group ${testCode[0]}, code ${testCode[1]}</strong>
    (can start over any time, never shown on the scoreboard).</p>` : ''}${ranges.map(r => `<h2>${esc(r.name || 'Groups')} (${r.from}–${r.to})</h2>
    <div class="cols">${r.codes.map(([g, c]) => `<div>${String(g).padStart(3, ' ')}  ${c}</div>`).join('')}</div>`).join('')}</section>`;
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Pricing Game — group codes</title><style>
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;margin:1.5cm;color:#1a2744}
h1{font-size:18px;margin:0 0 4px} h2{font-size:14px;margin:14px 0 6px} p{font-size:12px;color:#555;margin:0 0 14px}
.page{break-before:page}
.slips{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px dashed #999;border-left:1px dashed #999}
.slip{border-right:1px dashed #999;border-bottom:1px dashed #999;padding:12px 10px;text-align:center;break-inside:avoid}
.t{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:#777}.g{font-size:15px;font-weight:600;margin:3px 0}
.c{font-size:22px;font-weight:700;letter-spacing:.2em;font-family:ui-monospace,Menlo,monospace}
.cols{columns:5;column-gap:24px} .cols div{font-family:ui-monospace,Menlo,monospace;font-size:12px;padding:2px 0;white-space:pre}
</style></head><body>${ranges.map(section).join('')}${overview}</body></html>`;
  fs.writeFileSync(OUT + 'pricing-game-codes.html', html);
  await p.unroute(/^https?:/);
  await p.goto('file://' + OUT + 'pricing-game-codes.html');
  await p.pdf({ path: OUT + 'pricing-game-codes.pdf', format: 'A4' });
  console.log('Wrote ' + OUT + 'pricing-game-codes.pdf');
  await b.close();
})();
