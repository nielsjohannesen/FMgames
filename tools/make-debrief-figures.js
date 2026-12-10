// Makes clean PNG figures of the trading-game debrief for PowerPoint (no titles or texts),
// from the same drawing code as the price board and the students' page (trading-game/debrief.js),
// with the demo class: 63 students, three at each valuation from $30 to $50.
//
//   node tools/make-debrief-figures.js [output folder]      (default: debrief-figures/)
//
// Needs Playwright with Chromium (npm install playwright && npx playwright install chromium).
// Figures are 720 x 450 points (fits under the title of a 4:3 slide; at 9 inches wide the
// chart text is about 18 pt), saved at 3x resolution with a white background.
const path = require('path'), fs = require('fs');
const { chromium } = require('playwright');

const OUT = path.resolve(process.argv[2] || 'debrief-figures');
const PAGE = 'file://' + path.resolve(__dirname, '../trading-game/debrief.html');
const SIZE = { width: 720, height: 450 };
const FIGURES = [
  ['1-valuations.png', 0, true],
  ['2-supply.png', 1, true],
  ['3-demand.png', 2, true],
  ['4a-equilibrium.png', 3, false],               // without the blue and red curve labels
  ['4b-equilibrium-with-labels.png', 3, true],
  ['5-gains-from-trade.png', 4, true],
];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1000, height: 700 }, deviceScaleFactor: 3, reducedMotion: 'reduce' });
  await page.route(/^https?:/, r => r.abort());   // nothing leaves the computer
  await page.goto(PAGE);
  // keep only a bare chart on a white page
  await page.evaluate(({ width, height }) => {
    document.body.innerHTML = `<svg id="fig" class="db-chart" style="width:${width}px;height:${height}px;background:#fff"></svg>`;
    document.body.style.cssText = 'margin:0;background:#fff';
  }, SIZE);
  for (const [file, step, labels] of FIGURES) {
    await page.evaluate(({ step, labels, size }) => {
      const svg = document.getElementById('fig');
      drawDebrief(svg, VALS, step, Object.assign({ labels, dotSize: 0.42 }, size));   // slightly bigger dots for slides
    }, { step, labels, size: SIZE });
    await page.waitForTimeout(100);
    await page.locator('#fig').screenshot({ path: path.join(OUT, file) });
    console.log('  ' + path.join(OUT, file));
  }
  await browser.close();
})();
