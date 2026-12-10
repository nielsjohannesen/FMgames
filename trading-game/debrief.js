// Trading game debrief: from the class's valuations to supply, demand and the predicted
// equilibrium, in five steps. Shared by the price board (board.html, the class's real
// valuations), the students' page (debrief.html, the demo class) and the PNG export
// (tools/make-debrief-figures.js), so all three always look the same. Needs model.js.
// Steps from the class's valuations to supply, demand and the predicted equilibrium.
// Simple convention (professor's choice): every student offers their SHARES shares and
// wants at most SHARES more, so each valuation is one step SHARES shares wide.
const DB_STEPS = 5;
function equilibrium(vals) {   // vals sorted ascending
  const asc = vals, desc = vals.slice().reverse(), n = vals.length;
  let k = 0;
  while (k < n && desc[k] > asc[k]) k++;   // steps where a buyer values a share more than a seller
  const lo = Math.max(k > 0 ? asc[k - 1] : 0, k < n ? desc[k] : 0);
  const hi = Math.min(k > 0 ? desc[k - 1] : Infinity, k < n ? asc[k] : Infinity);
  return { k, q: k * SHARES, lo, hi: isFinite(hi) ? hi : lo };
}
const priceText = e => e.lo === e.hi ? money(e.lo) : `${money(e.lo)}–${money(e.hi)}`;

// The titles and texts of the steps (professor's wording)
function debriefTexts(vals) {
  const n = vals.length;
  return [
    ['Your valuations', `Each of you received a valuation between ${money(vals[0])} and ${money(vals[n - 1])}.`],
    ['The supply curve', 'Ordering the valuations in ascending order yields the supply curve: at every price, it shows the number of shares held by individuals whose valuation is lower than the price, i.e. the number of shares we expect will be supplied to the market.'],
    ['The demand curve', 'Ordering the valuations in descending order yields the demand curve: at every price, it shows the number of shares that can be bought by individuals whose valuations are higher than the price, i.e. the number of shares we expect will be demanded in the market.'],
    ['Predicted equilibrium', 'The market is in equilibrium at the intersection of the demand and supply curve: the price at which the quantity supplied equals the quantity demanded.'],
    ['Potential gains from trade', 'When the price at which a seller is willing to sell is lower than the price at which a buyer is willing to buy, the difference is a potential gain from trade.']
  ];
}

// Draws step `step` (0-4) of the debrief into `svg`. opts.width/height fix the drawing size
// (default: the element's size); opts.labels = false leaves out the two curve labels.
// opts.dotSize: dot radius as a share of one student's step (default 0.32).
function drawDebrief(svg, vals, step, opts = {}) {
  const DB = svg._db || (svg._db = { sig: null });
  const W = opts.width || svg.clientWidth || 900, H = opts.height || svg.clientHeight || 420;
  const m = { l: 70, r: 24, t: 20, b: 60 };
  const n = vals.length, Q = n * SHARES, e = equilibrium(vals);
  const yLo = 25, yHi = 55;   // price axis $25–$55 (professor, 2026-12-10): steeper curves than from $0
  const x = q => m.l + (W - m.l - m.r) * q / Q, y = p => m.t + (H - m.t - m.b) * (1 - (p - yLo) / (yHi - yLo));

  // The dots are created once per class (and size) and then moved, so steps animate.
  // Each student has two dots: one for supply (blue) and one for demand (red). In step 1
  // both sit at the student's valuation in a fixed random order (the demand dot hidden).
  const sig = [W, H, vals.join(',')].join('|');
  if (DB.sig !== sig) {
    DB.sig = sig;
    let g = '';
    for (let p = yLo; p <= yHi; p += 5)
      g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(p)}" y2="${y(p)}" stroke="var(--grid)"/><text x="${m.l - 10}" y="${y(p) + 7}" text-anchor="end">$${p}</text>`;
    g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(yLo)}" y2="${y(yLo)}" stroke="var(--axis)"/>`;
    g += `<text class="ax-title db-xt" x="${(m.l + W - m.r) / 2}" y="${H - 6}" text-anchor="middle"></text><g class="db-ticks"></g>`;
    const rad = DB.rad = Math.max(3, Math.min(7, (opts.dotSize || 0.32) * (x(SHARES) - x(0))));   // opts.dotSize: radius as a share of a student's step
    const dot = c => `<circle class="vc ${c}" cx="0" cy="0" r="${rad}"/>`;
    g += `<g class="db-area"></g>` + vals.map(() => dot('vs')).join('') + vals.map(() => dot('vd')).join('') + `<g class="db-over"></g>`;
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    svg.innerHTML = g;
    DB.sDots = [...svg.querySelectorAll('circle.vs')];
    DB.dDots = [...svg.querySelectorAll('circle.vd')];
    DB.lastKey = null;
  }
  const key = step + '|' + (opts.labels !== false);
  if (DB.lastKey === key) return;   // nothing new to draw (the board refreshes every few seconds)
  DB.lastKey = key;

  // Where each student's dots go: shuffled (fixed order), ascending (supply) or descending (demand)
  let r = 12345;
  const rand = () => (r = (r * 1103515245 + 12345) % 2147483648) / 2147483648;
  const shuffled = vals.map((_, i) => i);
  for (let i = n - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]; }
  const cx = k => x((k + 0.5) * SHARES);   // a student's dot sits in the middle of their SHARES-wide step
  const place = (el, k, v, fill, op) => {
    el.style.transform = `translate(${cx(k)}px, ${y(v)}px)`; el.style.fill = fill; el.style.opacity = op;
  };
  vals.forEach((v, i) => {   // vals are sorted ascending, so i is the supply position
    const k0 = shuffled.indexOf(i);
    if (step === 0) {
      place(DB.sDots[i], k0, v, 'var(--navy)', 1);
      place(DB.dDots[i], k0, v, 'var(--navy)', 0);
    } else {
      place(DB.sDots[i], i, v, 'var(--supply)', step === 2 ? 0 : 1);              // step 3 shows demand only
      place(DB.dDots[i], step === 1 ? i : n - 1 - i, v, 'var(--demand)', step === 1 ? 0 : 1);
    }
  });

  // Axis: students first, then shares
  svg.querySelector('.db-xt').textContent = step === 0 ? '' :
    step === 1 ? 'Number of shares offered' :
    step === 2 ? 'Number of shares wanted' : 'Number of shares';
  let ticks = '';
  if (step > 0) {
    const tStep = [3, 6, 15, 30, 60, 150, 300].find(s => Q / s <= 12) || 600;
    for (let q = 0; q <= Q; q += tStep)
      ticks += `<line x1="${x(q)}" x2="${x(q)}" y1="${y(yLo)}" y2="${y(yLo) + 5}" stroke="var(--axis)"/><text x="${x(q)}" y="${y(yLo) + 25}" text-anchor="middle">${q}</text>`;
  }
  svg.querySelector('.db-ticks').innerHTML = ticks;

  const asc = vals, desc = vals.slice().reverse();
  // Interpretation labels, from step 4 on: demand above its curve, supply below its curve, both on the left
  const sLabel = `<text class="lbl" x="${x(0) + 6}" y="${y(asc[0]) + 42}" style="fill:var(--supply)">The supply curve traces out the sellers’ marginal cost</text>`;
  const dLabel = `<text class="lbl" x="${x(0) + 6}" y="${y(desc[0]) - 26}" style="fill:var(--demand)">The demand curve traces out the buyers’ marginal willingness to pay</text>`;
  const pMid = (e.lo + e.hi) / 2;
  // the predicted price: one horizontal line across the whole chart (professor's choice: no quantity line)
  const guides = `<line class="guide" x1="${m.l}" x2="${W - m.r}" y1="${y(pMid)}" y2="${y(pMid)}"/>
      <text class="lbl" x="${W - m.r - 6}" y="${y(pMid) + 24}" text-anchor="end">Predicted price: ${priceText(e)}</text>`;
  // A broad see-through band along the best straight line through each row of dots (professor's
  // choice): it reads as the usual straight curve while showing it is only a rough approximation.
  // Same width all along, just wide enough to cover every dot.
  const band = (arr, color) => {
    const pts = arr.map((v, k) => [cx(k), y(v)]), N = pts.length;
    const mx = pts.reduce((a, p) => a + p[0], 0) / N, my = pts.reduce((a, p) => a + p[1], 0) / N;
    const sxx = pts.reduce((a, p) => a + (p[0] - mx) ** 2, 0);
    const b = sxx ? pts.reduce((a, p) => a + (p[0] - mx) * (p[1] - my), 0) / sxx : 0;
    const dist = Math.max(...pts.map(p => Math.abs(p[1] - my - b * (p[0] - mx)))) / Math.hypot(1, b);
    const xa = pts[0][0], xb = pts[N - 1][0];
    return `<line class="band" x1="${xa}" y1="${my + b * (xa - mx)}" x2="${xb}" y2="${my + b * (xb - mx)}"
      style="stroke:${color};stroke-width:${(2 * (dist + DB.rad) + 6).toFixed(1)}"/>`;
  };
  const sBand = band(asc, 'var(--supply)'), dBand = band(desc, 'var(--demand)');
  svg.querySelector('.db-over').innerHTML =
    step === 1 ? sBand : step === 2 ? dBand :
    step >= 3 ? sBand + dBand + `<g class="over">${(opts.labels === false ? '' : sLabel + dLabel) + guides}</g>` : '';

  // Potential gains from trade: between the demand dots (above) and the supply dots (below),
  // up to where the two rows of dots cross
  let area = '';
  if (step === 4 && e.k > 0) {
    const top = [], bot = [];
    for (let k = 0; k < e.k; k++) { top.push(`${cx(k)},${y(desc[k])}`); bot.push(`${cx(k)},${y(asc[k])}`); }
    if (e.k < n) {
      const k = e.k, d0 = desc[k - 1] - asc[k - 1], d1 = desc[k] - asc[k], t = d0 / (d0 - d1);
      top.push(`${x((k - 0.5 + t) * SHARES)},${y(asc[k - 1] + t * (asc[k] - asc[k - 1]))}`);
    }
    area = `<g class="over"><polygon points="${top.concat(bot.reverse()).join(' ')}" fill="var(--surplus)" opacity="0.35"/>
      <text class="lbl" x="${x(0) + 6}" y="${y(pMid) - 32}" style="fill:#047857"><tspan>Potential gains</tspan><tspan x="${x(0) + 6}" dy="23">from trade</tspan></text></g>`;
  }
  svg.querySelector('.db-area').innerHTML = area;
}
