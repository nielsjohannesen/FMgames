/**
 * Firms & Markets — Trading Game: the central "exchange".
 *
 * Paste this whole file into Extensions → Apps Script of a NEW Google Sheet,
 * then deploy it as a web app (see tools/trading-sheet-setup.md).
 *
 * The sheet is the single source of truth:
 *  - Students log in with the code on their slip; the sheet hands out private
 *    valuations in log-in order (see VAL_CYCLE) and keeps every portfolio.
 *  - A trade only counts once BOTH sides have reported it with the same number
 *    of shares and price. Until then it is "waiting" and can be cancelled.
 *    Confirmed trades are final.
 *  - The price board starts/stops trading, starts a new class and reads the
 *    confirmed prices (never any codes).
 *
 * Tabs (created automatically): Classes, Players, Reports, Trades, Control.
 * Nothing ever needs deleting: "Start new class" starts afresh.
 */

const SHARES = 3, START_WEALTH = 300;
const VAL_CYCLE = [40, 30, 50, 35, 45, 32, 48, 37, 43, 31, 49, 36, 44, 33, 47, 38, 42, 34, 46, 39, 41];   // same as model.js
const TEST_TRADERS = { TestA: 35, TestB: 45 };   // the professor's test traders (same as model.js)

const TABS = {
  Classes: ['Class started', 'Name'],
  Players: ['Joined', 'Class', 'Code', 'Alias', 'Order', 'Valuation', 'Start cash', 'Start shares', 'Test'],
  Reports: ['Time', 'Class', 'Report', 'From', 'Side', 'Shares', 'Price', 'To', 'Status', 'Trade'],
  Trades:  ['Time', 'Class', 'Trade', 'Seller', 'Buyer', 'Shares', 'Price', 'Test'],
  Control: ['Time', 'Class', 'Action']
};

// ── Requests ─────────────────────────────────────────────────────────────────
function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);   // many students may submit at the same moment
  try {
    CACHE_ = {};
    const d = JSON.parse(e.postData.contents);
    const cls = currentClass_();
    switch (d && d.action) {
      case 'newClass': {
        const label = typeof d.label === 'string' ? d.label.trim().slice(0, 60) : '';
        append_('Classes', [new Date(), label]);
        return json_({ ok: true });
      }
      case 'start': case 'stop':
        append_('Control', [new Date(), cls, d.action]);
        return json_({ ok: true });
      // Student actions also send back the student's updated page (view), so the
      // page needn't ask again — that would take another 2–3 seconds
      case 'join':   return json_(withView_(join_(d, cls), d, cls));
      case 'report': return json_(withView_(report_(d, cls), d, cls));
      case 'cancel': return json_(withView_(cancel_(d, cls), d, cls));
    }
    return json_({ ok: false, error: 'unknown action' });
  } catch (x) {
    return json_({ ok: false, error: String(x) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  CACHE_ = {};
  const p = (e && e.parameter) || {};
  const cls = currentClass_();
  if (p.me) return json_(me_(String(p.me).toUpperCase(), cls));
  // Price board: confirmed trades of the current class (prices only, no codes)
  const trades = rows_('Trades').filter(function (t) { return t.Class === cls && !t.Test; }).map(function (t) {
    return { time: iso_(t.Time), shares: t.Shares, price: t.Price };
  });
  const players = rows_('Players').filter(function (q) { return q.Class === cls && !q.Test; });
  const waiting = rows_('Reports').filter(function (r) { return r.Class === cls && r.Status === 'waiting'; });
  const t = trading_(cls);
  const out = { ok: true, classId: cls, classes: rows_('Classes').map(function (c) { return { started: iso_(c['Class started']), label: String(c.Name || '') }; }),
                trading: t, traders: players.length, waiting: waiting.length, trades: trades };
  if (t.state === 'closed') {   // only once trading has ended
    out.scores = scores_(players, cls);
    // for the debrief: everyone's valuation, sorted (no aliases, no log-in order)
    out.valuations = players.map(function (q) { return Number(q.Valuation); }).sort(function (a, b) { return a - b; });
  }
  return json_(out);
}

// ── Actions ──────────────────────────────────────────────────────────────────
function join_(d, cls) {
  const code = typeof d.code === 'string' ? d.code.trim().toUpperCase() : '';
  const alias = typeof d.alias === 'string' ? d.alias.trim() : '';
  if (!/^[A-Z0-9]{4}$/.test(code) || !/^[A-Za-z]{2,20}$/.test(alias)) return { ok: false, error: 'bad code' };
  const players = rows_('Players').filter(function (q) { return q.Class === cls; });
  if (players.some(function (q) { return q.Code === code; })) return { ok: true };   // already in: continue
  if (players.some(function (q) { return q.Alias === alias; })) return { ok: false, error: 'alias taken' };
  const test = TEST_TRADERS.hasOwnProperty(alias);
  const order = players.filter(function (q) { return !q.Test; }).length;
  const v = test ? TEST_TRADERS[alias] : VAL_CYCLE[order % VAL_CYCLE.length];
  append_('Players', [new Date(), cls, code, alias, test ? '' : order + 1, v, START_WEALTH - SHARES * v, SHARES, test]);
  return { ok: true };
}

function report_(d, cls) {
  const me = player_(d.code, cls);
  if (!me) return { ok: false, error: 'not logged in' };
  const t = trading_(cls);
  if (t.state !== 'open') return { ok: false, error: t.state === 'closed' ? 'Trading has ended.' : 'Trading has not started yet.' };
  const side = d.side === 'sell' || d.side === 'buy' ? d.side : null;
  const qty = d.shares, price = Math.round(Number(d.price) * 100) / 100;
  const other = typeof d.other === 'string' ? d.other.trim().toLowerCase() : '';
  if (!side || !isInt_(qty, 1, 1000) || !(price > 0 && price <= 10000)) return { ok: false, error: 'Please check the number of shares and the price.' };
  const partner = rows_('Players').filter(function (q) { return q.Class === cls && q.Alias.toLowerCase() === other; })[0];
  if (!partner) return { ok: false, error: 'There is no trader called "' + d.other + '" in this class. Check the alias on their slip.' };
  if (partner.Alias === me.Alias) return { ok: false, error: 'You cannot trade with yourself.' };
  if (!!partner.Test !== !!me.Test) return { ok: false, error: 'Test traders can only trade with each other.' };
  const reports = rows_('Reports');
  if (reports.some(function (r) { return r.Class === cls && r.From === me.Alias && r.Status === 'waiting'; }))
    return { ok: false, error: 'You already have a trade waiting for confirmation.' };
  const pf = portfolio_(me, cls);
  if (side === 'sell' && qty > pf.shares) return { ok: false, error: 'You only have ' + pf.shares + ' share' + (pf.shares === 1 ? '' : 's') + '.' };
  if (side === 'buy' && qty * price > pf.cash + 1e-9) return { ok: false, error: 'That costs $' + (qty * price) + ' but you only have $' + pf.cash + ' in cash.' };

  const id = 'R' + (reports.length + 1);
  // Does the partner's waiting report match this one exactly?
  const idx = reports.findIndex(function (r) {
    return r.Class === cls && r.From === partner.Alias && r.To === me.Alias && r.Status === 'waiting' &&
           r.Side !== side && r.Shares === qty && Math.abs(r.Price - price) < 0.005;
  });
  if (idx === -1) {
    append_('Reports', [new Date(), cls, id, me.Alias, side, qty, price, partner.Alias, 'waiting', '']);
    return { ok: true, status: 'waiting' };
  }
  const seller = side === 'sell' ? me : partner, buyer = side === 'sell' ? partner : me;
  const ps = portfolio_(seller, cls), pb = portfolio_(buyer, cls);   // re-check both sides
  if (qty > ps.shares || qty * price > pb.cash + 1e-9) return { ok: false, error: 'The trade is no longer possible with the current portfolios.' };
  const tradeId = 'T' + (rows_('Trades').length + 1);
  append_('Trades', [new Date(), cls, tradeId, seller.Alias, buyer.Alias, qty, price, !!me.Test]);
  append_('Reports', [new Date(), cls, id, me.Alias, side, qty, price, partner.Alias, 'confirmed', tradeId]);
  tab_('Reports').getRange(idx + 2, 9, 1, 2).setValues([['confirmed', tradeId]]);
  delete CACHE_.Reports;
  return { ok: true, status: 'confirmed' };
}

function cancel_(d, cls) {
  const me = player_(d.code, cls);
  if (!me) return { ok: false, error: 'not logged in' };
  const reports = rows_('Reports');
  const idx = reports.findIndex(function (r) { return r.Class === cls && r.From === me.Alias && r.Status === 'waiting'; });
  if (idx === -1) return { ok: true, status: 'none' };   // already confirmed or cancelled
  tab_('Reports').getRange(idx + 2, 9).setValue('cancelled');
  delete CACHE_.Reports;
  return { ok: true, status: 'cancelled' };
}

// One student's view: portfolio, trades, waiting report, and the aliases in class
function me_(code, cls) {
  const players = rows_('Players').filter(function (q) { return q.Class === cls; });
  const me = players.filter(function (q) { return q.Code === code; })[0];
  const base = { ok: true, classId: cls, trading: trading_(cls) };
  if (!me) { base.me = null; return base; }
  const pf = portfolio_(me, cls);
  const reports = rows_('Reports').filter(function (r) { return r.Class === cls; });
  const mine = reports.filter(function (r) { return r.From === me.Alias && r.Status === 'waiting'; })[0];
  let waiting = null;
  if (mine) {
    waiting = { side: mine.Side, shares: mine.Shares, price: mine.Price, other: mine.To, since: iso_(mine.Time) };
    const theirs = reports.filter(function (r) { return r.From === mine.To && r.To === me.Alias && r.Status === 'waiting'; })[0];
    if (theirs) waiting.theirs = { side: theirs.Side, shares: theirs.Shares, price: theirs.Price };   // a mismatch
  }
  base.me = { alias: me.Alias, valuation: me.Valuation, startCash: me['Start cash'], startShares: me['Start shares'],
              cash: pf.cash, shares: pf.shares, trades: pf.trades, waiting: waiting };
  base.roster = players.filter(function (q) { return q.Alias !== me.Alias && !!q.Test === !!me.Test; })
                       .map(function (q) { return q.Alias; });
  return base;
}

function withView_(out, d, cls) {
  const code = typeof d.code === 'string' ? d.code.trim().toUpperCase() : '';
  if (code) out.view = me_(code, cls);
  return out;
}

// Scoreboard: every student's gain (final wealth at their own valuation minus starting
// wealth), largest first. Only the top 3 (with a gain) are named; all others anonymous.
function scores_(players, cls) {
  const pf = {};
  players.forEach(function (q) { pf[q.Alias] = { cash: Number(q['Start cash']), shares: Number(q['Start shares']) }; });
  rows_('Trades').forEach(function (t) {
    if (t.Class !== cls || t.Test) return;
    const amount = t.Shares * t.Price, s = pf[t.Seller], b = pf[t.Buyer];
    if (s) { s.cash += amount; s.shares -= t.Shares; }
    if (b) { b.cash -= amount; b.shares += t.Shares; }
  });
  const list = players.map(function (q) {
    const p = pf[q.Alias], v = Number(q.Valuation);
    const start = Number(q['Start cash']) + Number(q['Start shares']) * v;
    return { alias: q.Alias, gain: Math.round((p.cash + p.shares * v - start) * 100) / 100 };
  }).sort(function (a, b) { return b.gain - a.gain; });
  return list.map(function (x) {
    const rank = 1 + list.filter(function (y) { return y.gain > x.gain + 0.001; }).length;   // ties share a rank
    return rank <= 3 && x.gain > 0 ? { rank: rank, gain: x.gain, alias: x.alias } : { rank: rank, gain: x.gain };
  });
}

// ── Helpers ──────────────────────────────────────────────────────────────────
function portfolio_(p, cls) {
  let cash = Number(p['Start cash']), shares = Number(p['Start shares']);
  const trades = [];
  rows_('Trades').forEach(function (t) {
    if (t.Class !== cls || (t.Seller !== p.Alias && t.Buyer !== p.Alias)) return;
    const sold = t.Seller === p.Alias, amount = t.Shares * t.Price;
    cash += sold ? amount : -amount; shares += sold ? -t.Shares : t.Shares;
    trades.push({ time: iso_(t.Time), side: sold ? 'sell' : 'buy', shares: t.Shares, price: t.Price, other: sold ? t.Buyer : t.Seller });
  });
  return { cash: Math.round(cash * 100) / 100, shares: shares, trades: trades };
}

function player_(code, cls) {
  code = typeof code === 'string' ? code.trim().toUpperCase() : '';
  return rows_('Players').filter(function (q) { return q.Class === cls && q.Code === code; })[0] || null;
}

// Trading state of a class: 'not started', 'open' or 'closed', and when it first opened
function trading_(cls) {
  const c = rows_('Control').filter(function (r) { return r.Class === cls; });
  const first = c.filter(function (r) { return r.Action === 'start'; })[0];
  return { state: c.length ? (c[c.length - 1].Action === 'start' ? 'open' : 'closed') : 'not started',
           startedAt: first ? iso_(first.Time) : null };
}

// The latest class, as an id stored with every row ('' before the first class).
// Not date-like on purpose, so Google Sheets never turns it into a date.
function currentClass_() {
  const starts = rows_('Classes').map(function (c) { return new Date(c['Class started']).getTime(); })
                                 .filter(function (t) { return !isNaN(t); });
  return starts.length ? 'C' + Math.max.apply(null, starts) : '';   // e.g. "C1765099200000"
}

// Each tab is read from the sheet at most once per request (reading is the slow
// part); writing through append_ (or deleting CACHE_[name]) makes the next read fresh.
var CACHE_ = {};
function rows_(name) {
  if (!CACHE_[name]) CACHE_[name] = readRows_(name);
  return CACHE_[name];
}
function append_(name, row) {
  tab_(name).appendRow(row);
  delete CACHE_[name];
}
function readRows_(name) {
  const sheet = tab_(name), head = TABS[name], last = sheet.getLastRow();
  if (last < 2) return [];
  return sheet.getRange(2, 1, last - 1, head.length).getValues().map(function (v) {
    const o = {};
    head.forEach(function (h, i) { o[h] = v[i]; });
    if (name !== 'Classes') o.Class = String(o.Class);
    if (o.Code !== undefined) o.Code = String(o.Code).toUpperCase();
    return o;
  });
}

var SHEETS_ = {};
function tab_(name) {
  if (SHEETS_[name]) return SHEETS_[name];
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(TABS[name]);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, TABS[name].length).setFontWeight('bold');
    // keep class ids and codes as plain text (a code like "7E12" would otherwise become a number)
    if (name !== 'Classes') sheet.getRange('B:B').setNumberFormat('@');
    if (name === 'Players') sheet.getRange('C:C').setNumberFormat('@');
  }
  return (SHEETS_[name] = sheet);
}

function iso_(t) { return t instanceof Date ? t.toISOString() : String(t); }
function isInt_(x, lo, hi) { return typeof x === 'number' && Math.floor(x) === x && x >= lo && x <= hi; }
function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
