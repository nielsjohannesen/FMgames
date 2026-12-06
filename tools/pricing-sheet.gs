/**
 * Firms & Markets — Pricing Game results collector.
 *
 * Paste this whole file into Extensions → Apps Script of a Google Sheet,
 * then deploy it as a web app (see tools/pricing-sheet-setup.md).
 *
 *  - The game sends one row per submitted round (POST).
 *  - The scoreboard's "Start new class" button records the start of a class (POST).
 *  - The scoreboard's "Open round 4" button lets paused groups continue (POST).
 *  - The scoreboard reads everything back (GET). Games ask for their own group's
 *    rounds in the current class (so a group can continue on another device)
 *    and whether the paused round is open (GET with ?status=1&group=N).
 *  - Each group plays once per class: a round a group already submitted in the
 *    current class is not stored again. "Start new class" resets this.
 *
 * Submitted rounds go into a tab called "Submissions", class start times into
 * "Classes", opened rounds into "Control". All are created automatically.
 * Nothing ever needs deleting: the scoreboard shows one class at a time.
 */

const SHEET_NAME = 'Submissions';
const CLASSES_NAME = 'Classes';
const CONTROL_NAME = 'Control';
const SHOPS = 10;
const TEST_GROUP = 999;   // the professor's test group: may play any number of times
const HEADER = ['Received', 'Group', 'Round', 'Price', 'Unit cost']
  .concat(Array.from({ length: SHOPS }, (_, i) => 'Shop ' + (i + 1)))
  .concat(['Browser session', 'Submission ID']);

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);   // several groups may submit at the same moment
  try {
    const d = JSON.parse(e.postData.contents);
    if (d && d.action === 'newClass') {
      const label = typeof d.label === 'string' ? d.label.trim().slice(0, 60) : '';
      classesSheet_().appendRow([new Date(), label]);
      return json_({ ok: true });
    }
    if (d && d.action === 'openRound') {
      if (!isInt_(d.round, 1, 20)) return json_({ ok: false, error: 'bad round' });
      controlSheet_().appendRow([new Date(), 'open round', d.round]);
      return json_({ ok: true });
    }
    const err = check_(d);
    if (err) return json_({ ok: false, error: err });
    const sheet = sheet_();
    // Ignore an exact repeat of a submission that was already stored (retries)
    const last = sheet.getLastRow();
    if (last > 1) {
      const ids = sheet.getRange(2, HEADER.length, last - 1, 1).getValues().flat();
      if (ids.indexOf(d.id) !== -1) return json_({ ok: true, duplicate: true });
    }
    // Sent during an earlier class (e.g. a laptop that was offline): not part of this class
    if (typeof d.classId === 'string' && d.classId !== currentClass_().id) return json_({ ok: true, stale: true });
    // The group already submitted this round in this class (e.g. on another device)
    if (d.group !== TEST_GROUP && groupRounds_(d.group)[d.round]) return json_({ ok: true, conflict: true });
    sheet.appendRow([new Date(), d.group, d.round, d.price, d.cost].concat(d.sales).concat([d.session, d.id]));
    return json_({ ok: true });
  } catch (x) {
    return json_({ ok: false, error: String(x) });
  } finally {
    lock.releaseLock();
  }
}

function doGet(e) {
  // Light request from a game: the current class, which rounds are open in it,
  // and (with &group=N) the rounds this group has already submitted in it.
  if (e && e.parameter && e.parameter.status) {
    const cls = currentClass_();
    const opened = control_().filter(function (c) { return new Date(c.time).getTime() >= cls.since; })
                             .map(function (c) { return c.round; });
    const out = { ok: true, classId: cls.id, gate: { opened: opened } };
    const g = Number(e.parameter.group);
    if (isInt_(g, 1, 999)) {
      const byRound = groupRounds_(g), prices = [];
      while (byRound[prices.length + 1]) prices.push(byRound[prices.length + 1].price);
      out.group = { prices: prices, session: byRound[1] ? byRound[1].session : '' };
    }
    return json_(out);
  }
  return json_({ ok: true, rows: rows_(), classes: classes_(), control: control_() });
}

function rows_() {
  const sheet = sheet_();
  const last = sheet.getLastRow();
  const values = last > 1 ? sheet.getRange(2, 1, last - 1, HEADER.length).getValues() : [];
  return values.map(function (v) {
    return {
      received: v[0] instanceof Date ? v[0].toISOString() : String(v[0]),
      group: Number(v[1]), round: Number(v[2]), price: Number(v[3]), cost: Number(v[4]),
      sales: v.slice(5, 5 + SHOPS).map(Number),
      session: String(v[5 + SHOPS]), id: String(v[6 + SHOPS])
    };
  });
}

// The latest class: its start time (ms) and an id the games remember.
function currentClass_() {
  const starts = classes_().map(function (c) { return new Date(c.started).getTime(); })
                           .filter(function (t) { return !isNaN(t); });
  if (!starts.length) return { since: -Infinity, id: '' };
  const t = Math.max.apply(null, starts);
  return { since: t, id: new Date(t).toISOString() };
}

// A group's submissions in the current class, by round (the first one counts).
function groupRounds_(group) {
  const since = currentClass_().since, byRound = {};
  rows_().forEach(function (r) {
    if (r.group === group && new Date(r.received).getTime() >= since && !byRound[r.round]) byRound[r.round] = r;
  });
  return byRound;
}

function classes_() {
  const cs = classesSheet_(), cl = cs.getLastRow();
  return (cl > 1 ? cs.getRange(2, 1, cl - 1, 2).getValues() : []).map(function (v) {
    return { started: v[0] instanceof Date ? v[0].toISOString() : String(v[0]), label: String(v[1] || '') };
  });
}

function control_() {
  const cs = controlSheet_(), cl = cs.getLastRow();
  return (cl > 1 ? cs.getRange(2, 1, cl - 1, 3).getValues() : []).map(function (v) {
    return { time: v[0] instanceof Date ? v[0].toISOString() : String(v[0]), action: String(v[1]), round: Number(v[2]) };
  });
}

// ── helpers ──────────────────────────────────────────────────────────────────
function check_(d) {
  if (!d || d.game !== 'pricing') return 'unknown game';
  if (!isInt_(d.group, 1, 999)) return 'bad group';
  if (!isInt_(d.round, 1, 20)) return 'bad round';
  if (typeof d.price !== 'number' || !(d.price > 0 && d.price <= 1000)) return 'bad price';
  if (typeof d.cost !== 'number' || !(d.cost >= 0 && d.cost <= 1000)) return 'bad cost';
  if (!Array.isArray(d.sales) || d.sales.length !== SHOPS || !d.sales.every(function (q) { return isInt_(q, 0, 100000); })) return 'bad sales';
  if (typeof d.session !== 'string' || d.session.length > 40) return 'bad session';
  if (typeof d.id !== 'string' || d.id.length > 60) return 'bad id';
  return '';
}
function isInt_(x, lo, hi) { return typeof x === 'number' && Math.floor(x) === x && x >= lo && x <= hi; }

function sheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADER);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, HEADER.length).setFontWeight('bold');
  }
  return sheet;
}

function classesSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CLASSES_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CLASSES_NAME);
    sheet.appendRow(['Class started', 'Name']);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, 2).setFontWeight('bold');
  }
  return sheet;
}

function controlSheet_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(CONTROL_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(CONTROL_NAME);
    sheet.appendRow(['Time', 'Action', 'Round']);
    sheet.setFrozenRows(1);
    sheet.getRange(1, 1, 1, 3).setFontWeight('bold');
  }
  return sheet;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
