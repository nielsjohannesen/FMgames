// Printable group-code slips for the pricing game.
// Usage: node tools/make-pricing-codes.js [number of groups, default 100] [output folder]
// Writes pricing-game-codes.html and .pdf. Do NOT commit the output.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const SP = path.resolve(process.argv[3] || '.') + '/';   // output folder (must exist)
const N = +(process.argv[2] || 100);
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + path.resolve(__dirname, '../pricing-game/index.html') + '');
  const codes = await p.evaluate(n => Array.from({ length: n }, (_, i) => groupCode(i + 1)), N);
  console.log('unique codes:', new Set(codes).size, 'of', N, '| first five:', codes.slice(0, 5).join(' '));
  const slips = codes.map((c, i) => `<div class="slip"><div class="t">Pricing Game</div><div class="g">Group ${i + 1}</div><div class="c">${c}</div></div>`).join('');
  const rows = codes.map((c, i) => `<tr><td>${i + 1}</td><td>${c}</td></tr>`).join('');
  const html = `<!DOCTYPE html><html><head><meta charset="UTF-8"><title>Pricing Game — group codes</title><style>
body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;margin:1.5cm;color:#1a2744}
h1{font-size:18px;margin:0 0 4px} p{font-size:12px;color:#555;margin:0 0 14px}
.slips{display:grid;grid-template-columns:repeat(4,1fr);border-top:1px dashed #999;border-left:1px dashed #999}
.slip{border-right:1px dashed #999;border-bottom:1px dashed #999;padding:12px 10px;text-align:center;break-inside:avoid}
.t{font-size:10px;text-transform:uppercase;letter-spacing:.06em;color:#777}.g{font-size:15px;font-weight:600;margin:3px 0}
.c{font-size:22px;font-weight:700;letter-spacing:.2em;font-family:ui-monospace,Menlo,monospace}
.list{break-before:page} table{border-collapse:collapse;font-size:12px;columns:4}
.cols{columns:5;column-gap:24px} .cols div{font-family:ui-monospace,Menlo,monospace;font-size:12px;padding:2px 0}
</style></head><body>
<h1>Pricing Game — group codes (keep private)</h1>
<p>Cut along the dashed lines and give each group its slip. Students enter the group number and code on the start screen. Codes are not case-sensitive.</p>
<div class="slips">${slips}</div>
<div class="list"><h1>Overview</h1><p>Group — code</p><div class="cols">${codes.map((c, i) => `<div>${String(i + 1).padStart(3, ' ')}  ${c}</div>`).join('')}</div></div>
</body></html>`;
  fs.writeFileSync(SP + 'pricing-game-codes.html', html);
  await p.goto('file://' + SP + 'pricing-game-codes.html');
  await p.pdf({ path: SP + 'pricing-game-codes.pdf', format: 'A4' });
  await b.close();
})();
