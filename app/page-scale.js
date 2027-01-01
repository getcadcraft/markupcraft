/* SPDX-License-Identifier: Apache-2.0 */
/**
 * page-scale.js — the scale a PDF page states the standard way: its measurement viewports (/VP), each with the part of the
 * page it is for (/BBox) and its units (/Measure). Other programs write these, and so does MarkupCraft (pdf-write.js), beside
 * its own exact copy (/MarkupCraftCal), which wins (pdf-read.js). Read from untrusted files. A wrong scale is worse than
 * none: one is used only when it is for the whole sheet and nothing on the page says otherwise.
 * No DOM; the PDF library is passed in.
 */

import { t } from './i18n.js';
import { validCalibration, showsAsZero } from './units.js';

/** How a file spells the units we read → [mm in one, the unit lengths are shown in]. */
const UNIT = new Map([
  [['ft', "'", 'foot', 'feet'], 304.8, 'ft-in'],
  [['in', '"', 'inch', 'inches'], 25.4, 'in'],
  [['m', 'meter', 'meters', 'metre', 'metres'], 1000, 'm'],
  [['cm', 'centimeter', 'centimeters', 'centimetre', 'centimetres'], 10, 'mm'],
  [['mm', 'millimeter', 'millimeters', 'millimetre', 'millimetres'], 1, 'mm'],
].flatMap(([names, mm, unit]) => names.map((name) => [name, [mm, unit]])));
/** The same factor twice, but for the decimals a program cut off. */
const same = (a, b) => Math.abs(a - b) <= 1e-3 * Math.max(a, b);

/** The first entry of a number format array: how much of the largest unit one step is → { C, per: mm in that unit, unit }. */
function largest(list) {
  const f = Array.isArray(list) ? list[0] : null;
  const u = UNIT.get(String(f?.U || '').trim().toLowerCase().replace(/[.\s]/g, ''));
  return u && Number.isFinite(f.C) && f.C > 0 ? { C: f.C, per: u[0], unit: u[1] } : null;
}

/** A /Measure dictionary another program wrote (plain JS) → calibration, when its unit is one we know and it agrees with itself. */
export function calFromMeasure(meas) {
  if (!meas || (meas.Subtype ?? 'RL') !== 'RL') return null;
  const x = largest(meas.X);
  if (!x) return null;
  // /Y: another factor up the page than across it. A sheet has one scale here.
  if (meas.Y) { const y = largest(meas.Y); if (!y || !same(y.C * y.per, x.C * x.per)) return null; }
  // /D: distances, counted in the unit of /X. One that comes to another length says another scale.
  if (meas.D) { const d = largest(meas.D); if (!d || !same(d.C * d.per, x.per)) return null; }
  const cal = { mmPerPt: x.C * x.per, unit: x.unit, label: String(meas.R || t('cal.from_file')).slice(0, 120) };
  return validCalibration(cal) ? cal : null;
}

/** A viewport may stop this far from each edge of the sheet, as part of its side, and still be for all of it: a plotter's margin. */
const MARGIN = 0.05;

const sides = (x0, y0, x1, y1) => [Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)];
/** The part of the page that is shown, unturned: [x0, y0, x1, y1]. */
function shownBox(page) {
  const box = (b) => sides(b.x, b.y, b.x + b.width, b.y + b.height);
  const m = box(page.getMediaBox()), c = box(page.getCropBox());
  const both = [Math.max(m[0], c[0]), Math.max(m[1], c[1]), Math.min(m[2], c[2]), Math.min(m[3], c[3])];
  return both[2] > both[0] && both[3] > both[1] ? both : m;
}

const named = (lib, s) => lib.PDFName.of(s);
/** The viewports of a page that have a /Measure, each with its place in /VP. */
function viewports(lib, page) {
  const vp = page.node.lookup(named(lib, 'VP'));
  if (!(vp instanceof lib.PDFArray)) return [];
  return vp.asArray().map((v, i) => ({ i, dict: page.node.context.lookup(v) }))
    .filter(({ dict }) => dict instanceof lib.PDFDict && dict.lookup(named(lib, 'Measure')) instanceof lib.PDFDict);
}

/**
 * The scale other programs stored on a page (pdf-lib PDFPage).
 * → { cal } the whole sheet is at it; { partly: true } a scale is there, but only for a part of the sheet, or another part
 *   has another one: none is taken, the person is told; {} nothing to use.
 */
export function pageScale(lib, page) {
  const { PDFName, PDFDict, PDFArray, PDFNumber, PDFString, PDFHexString } = lib;
  const get = (dict, k) => dict.lookup(named(lib, k));
  const words = (v) => (v instanceof PDFString || v instanceof PDFHexString ? v.decodeText() : '');
  const number = (v) => (v instanceof PDFNumber ? v.asNumber() : NaN);
  const formats = (dict, k) => {
    const list = get(dict, k);
    if (list === undefined || list === lib.PDFNull) return undefined;
    const f = list instanceof PDFArray && list.size() ? list.lookup(0) : null;
    return f instanceof PDFDict ? [{ U: words(get(f, 'U')), C: number(get(f, 'C')) }] : [];
  };
  const calOf = ({ dict }) => {
    const m = get(dict, 'Measure'), sub = get(m, 'Subtype');
    return calFromMeasure({ Subtype: sub === undefined ? undefined : sub instanceof PDFName ? sub.decodeText() : '', R: words(get(m, 'R')), X: formats(m, 'X'), Y: formats(m, 'Y'), D: formats(m, 'D') });
  };
  try {
    if (page.doc.isEncrypted) return {};   // its words, the units too, are not readable here
    const list = viewports(lib, page);
    // ours, without our own copy beside it: the scale was removed (up to 0.17 that left the viewport in the file)
    if (list.some(({ dict }) => words(get(dict, 'Name')) === 'MarkupCraft')) return {};
    const cals = list.map(calOf), one = cals.find(Boolean);
    if (!one) return {};
    if (cals.some((c) => !c || !same(c.mmPerPt, one.mmPerPt))) return { partly: true };
    const [x0, y0, x1, y1] = shownBox(page), dx = MARGIN * (x1 - x0), dy = MARGIN * (y1 - y0);
    const whole = list.findIndex(({ dict }) => {
      const b = get(dict, 'BBox');
      if (!(b instanceof PDFArray) || b.size() !== 4) return false;
      const v = sides(...[0, 1, 2, 3].map((i) => number(b.lookup(i))));
      return v[0] <= x0 + dx && v[1] <= y0 + dy && v[2] >= x1 - dx && v[3] >= y1 - dy;   // false for what is no number
    });
    if (whole < 0) return { partly: true };
    const cal = cals[whole];
    return showsAsZero(cal.mmPerPt * Math.max(x1 - x0, y1 - y0), cal.unit) ? {} : { cal };   // the whole sheet would read as zero
  } catch { return {}; }
}

/** Take the scale off a page for good: its viewports stay, without their /Measure. (Pages may share a viewport object: copies.) */
export function dropPageScale(lib, page) {
  const gone = viewports(lib, page);
  if (!gone.length) return;
  const list = page.node.lookup(named(lib, 'VP')).asArray().slice();
  for (const { i, dict } of gone) { list[i] = dict.clone(page.node.context); list[i].delete(named(lib, 'Measure')); }
  page.node.set(named(lib, 'VP'), page.node.context.obj(list));
}

const MAX_UNPACKED = 64 << 20;
/** Zlib data → bytes. Throws on anything else. */
async function inflate(data) {
  const from = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
  const parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await from.read();
    if (done) break;
    parts.push(value);
    n += value.length;
    if (n > MAX_UNPACKED) { from.cancel().catch(() => {}); break; }
  }
  const out = new Uint8Array(n);
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}

/** Where `word` starts in the bytes, from `at` on; -1 when it does not. */
function find(bytes, word, at = 0) {
  for (let i = bytes.indexOf(word.charCodeAt(0), at); i >= 0; i = bytes.indexOf(word.charCodeAt(0), i + 1)) {
    let k = 1;
    while (k < word.length && bytes[i + k] === word.charCodeAt(k)) k++;
    if (k === word.length) return i;
  }
  return -1;
}
/** The name /VP with a list, or the number of an object, after it: in a large file the letters alone turn up in its pictures. */
function hasVP(bytes) {
  for (let i = find(bytes, '/VP'); i >= 0; i = find(bytes, '/VP', i + 1)) if (/^(\[|[\0\t\n\f\r ]+[[\d])/.test(String.fromCharCode(...bytes.subarray(i + 3, i + 67)))) return true;
  return false;
}

/**
 * May a page of this PDF have measurement viewports? Asked before the PDF library is fetched, so that only the files that have
 * them wait for it. A page's dictionary is plain text in the file, or packed in an object stream, which is unpacked to look.
 */
export async function mayHaveViewports(bytes) {
  if (hasVP(bytes)) return true;
  for (let i = find(bytes, '/ObjStm'); i >= 0; i = find(bytes, '/ObjStm', i + 1)) {
    let from = find(bytes, 'stream', i);
    const end = from < 0 ? -1 : find(bytes, 'endstream', from);
    if (end < 0) break;
    from += 6;
    if (bytes[from] === 13) from++;
    if (bytes[from] === 10) from++;
    // most writers end the data with a line break of their own, some do not: what fits is the data
    let to = end;
    if (bytes[to - 1] === 10) to--;
    if (bytes[to - 1] === 13) to--;
    let data = null;
    for (const stop of new Set([to, end - 1, end])) { try { data = await inflate(bytes.subarray(from, stop)); break; } catch { /* not there */ } }
    if (!data || hasVP(data)) return true;   // not packed the usual way: the library has to look
  }
  return false;
}
