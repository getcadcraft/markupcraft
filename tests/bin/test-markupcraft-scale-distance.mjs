#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * The "Sheet scale" box must not take a real distance too short to show in the chosen unit. It refused only exactly zero:
 * 0.0000000001 set a scale named "Calibrated: 0'-0" over 23.20 in", and every length and area on the sheet then read as
 * zero. A typed distance that would read as zero is refused, with words that say what to type instead. A scale that is
 * already kept in a file is still read as it is. Nor may it take one so long that the scale is past what the reader accepts:
 * the sheet measured with it, was saved, and had no scale when the file was opened again.
 * No browser here: the box's own code runs on a stand-in page.
 * Run: node bin/test-markupcraft-scale-distance.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.join(REPO, 'public_html/assets/apps/markupcraft/dev');
const load = (f) => import(pathToFileURL(path.join(APP, f)).href);
let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };

const i18n = await load('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { t } = i18n;

// A stand-in page: what the app's element builder and the box use, and no more.
const made = [];
function element(tag) {
  const attrs = {}, kids = [];
  const node = {
    tagName: tag.toUpperCase(), className: '', dataset: {}, kids,
    setAttribute(k, v) { attrs[k] = String(v); },
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    append(...c) { kids.push(...c); },
    addEventListener() {},
  };
  if (tag === 'option') node.selected = false;
  let typed;   // what was typed in an <input>, or picked in a <select>
  Object.defineProperty(node, 'value', {
    get() {
      if (typed !== undefined) return typed;
      if (tag === 'option') return attrs.value ?? '';
      if (tag !== 'select') return '';
      const options = kids.flatMap((k) => (k.tagName === 'OPTGROUP' ? k.kids : [k]));
      return (options.find((o) => o.selected) || options[0])?.value ?? '';
    },
    set(v) { typed = String(v); },
  });
  made.push(node);
  return node;
}
globalThis.document = { createElement: element, getElementById: () => null };

const units = await load('units.js');
const model = await load('model.js');
const { mountCalibrate } = await load('calibrate-ui.js');

const SHEET = 'f1:0', PT = 1670.4;   // two points 23.20 in apart on the paper

/** Open the box after two points were picked, `pt` apart on the paper; → what the person can do in it. */
function box(unit = 'ft-in', pt = PT) {
  made.length = 0;
  const store = new model.Store(), said = [], tools = [];
  let open = null;
  const { calibrateDialog } = mountCalibrate({
    ST: { tool: 'calibrate', afterCalibrate: 'measure' }, store, settings: { unit }, curSheet: () => ({ page: { key: SHEET } }),
    status: (s) => said.push(s), dialog: (o) => new Promise((res) => { open = { o, res }; }), renderNav() {}, setTool: (n) => tools.push(n), refreshAll() {},
  });
  const done = calibrateDialog(pt, [[0, 0], [pt, 0]]);
  const byId = (id) => made.find((n) => n.getAttribute('id') === id);
  const dist = byId('mc-dlg-dist'), sel = byId('mc-dlg-unit');
  return {
    store, said, tools, sel,
    /** Type a real distance and choose "Set scale" → the box's complaint, '' when it takes it. */
    type(text, u = unit) { dist.value = text; sel.value = u; return open.o.check('set'); },
    async close(key = 'set') { open.res({ key }); await done; return store.calibrations.get(SHEET) || null; },
  };
}

// The tester's entry, in every unit the box offers: refused, and the words name the zero it would read as.
const ZERO = { 'ft-in': `0'-0"`, ft: `0.00'`, in: '0"', m: '0.000 m', mm: '0 mm' };
for (const [unit, zero] of Object.entries(ZERO)) {
  const b = box(unit);
  ok(b.sel.value === unit, unit + ': the box opens on the unit in use', b.sel.value);
  const msg = b.type('0.0000000001');
  ok(msg === t('cal.too_short', { zero }) && msg.includes(zero) && msg !== 'cal.too_short', unit + ': a distance that reads as ' + zero + ' is refused, and the box says so', msg);
  ok(await b.close() === null && !b.said.length, unit + ': no scale is set from it', b.said);
  ok(units.calibrationFrom(PT, units.parseLength('0.0000000001', unit), unit) === null, unit + ': and the units module makes no scale from it for any other caller');
}

// The edge is what is shown, not a number picked here: the shortest distance that shows is taken, a shorter one is not.
const EDGE = [['ft-in', `1/64"`, `3/64"`, `Calibrated: 0'-0 1/16" over 23.20 in`], ['ft', '0.004', '0.006', `Calibrated: 0.01' over 23.20 in`], ['in', '0.004', '0.006', 'Calibrated: 0.01" over 23.20 in'],
  ['m', '0.0004', '0.0006', 'Calibrated: 0.001 m over 23.20 in'], ['mm', '0.4', '0.6', 'Calibrated: 1 mm over 23.20 in']];
for (const [unit, shorter, shown, label] of EDGE) {
  const b = box(unit);
  ok(b.type(shorter) === t('cal.too_short', { zero: ZERO[unit] }), unit + ': ' + shorter + ' reads as zero and is refused', b.type(shorter));
  ok(b.type(shown) === '', unit + ': ' + shown + ' can be shown and is taken', b.type(shown));
  const cal = await b.close();
  ok(cal?.label === label && cal.unit === unit, unit + ': and the scale is named by what was typed', cal);
}
{
  const b = box('ft-in');
  ok(b.type('0.2 mm') === t('cal.too_short', { zero: `0'-0"` }) && b.type('0.2 mm', 'mm') === t('cal.too_short', { zero: '0 mm' }), 'a unit typed with the number does not change the rule: 0.2 mm reads as zero in feet and inches and in millimeters');
  ok(b.type('2*0.1mm') === t('cal.too_short', { zero: `0'-0"` }), 'a calculation that comes to a distance too short to show is refused the same way', b.type('2*0.1mm'));
}
// With more decimals asked for in Settings a shorter distance can be shown, so it can be typed.
{
  units.setMeasureDecimals(3);
  const b = box('mm');
  ok(b.type('0.2') === '' && (await b.close())?.label === 'Calibrated: 0.200 mm over 23.20 in', 'three decimals: 0.2 mm is shown as 0.200 mm and is taken');
  const c = box('mm');
  ok(c.type('0.0004') === t('cal.too_short', { zero: '0.000 mm' }), 'three decimals: 0.0004 mm still reads as zero and is refused', c.type('0.0004'));
  units.setMeasureDecimals(null);
}
// Fewer decimals only round what is shown: a real dimension is still taken, and measures right.
{
  units.setMeasureDecimals(0);
  for (const [unit, text, mm] of [['m', '0.4', 400], ['ft', '4"', 101.6], ['in', '0.25', 6.35]]) {
    const b = box(unit);
    ok(b.type(text) === '', 'no decimals, ' + unit + ': ' + text + ' is taken', b.type(text));
    const cal = await b.close();
    ok(cal && Math.abs(cal.mmPerPt * PT - mm) < 1e-9, 'no decimals, ' + unit + ': and the scale is what was typed', cal);
  }
  const b = box('m');
  ok(b.type('0.0004') === t('cal.too_short', { zero: '0 m' }) && units.measureDecimals() === 0, 'no decimals: 0.0004 m is still refused, and the setting is left as it was', [b.type('0.0004'), units.measureDecimals()]);
  units.setMeasureDecimals(null);
}

// Too long: the scale would be past what the reader accepts, so the saved file would open with none. Refused in every unit.
for (const unit of Object.keys(ZERO)) {
  const b = box(unit), msg = b.type('99999999999999');
  ok(msg === t('cal.too_long') && msg !== 'cal.too_long', unit + ': a distance the saved file could not keep the scale of is refused, and the box says so', msg);
  ok(units.calibrationFrom(PT, units.parseLength('99999999999999', unit), unit) === null, unit + ': and the units module makes no scale from it for any other caller');
  ok(await b.close('cancel') === null && !b.said.length, unit + ': cancelled there, the sheet has no scale and nothing is said', b.said);
}
{
  const b = box('ft-in');
  ok(b.type('99999999999') === t('cal.too_long') && b.type('99999999999*1ft') === t('cal.too_long') && b.type('99999999 km') === t('cal.too_long'), 'a calculation and another unit typed with the number are refused the same way');
  ok(b.type(`24'-0"`) === '' && (await b.close())?.label === `Calibrated: 24'-0" over 23.20 in`, 'and with the number put right the same box sets the scale');
}
// Two points almost on top of each other make the same scale from a usual distance; farther apart it is taken.
{
  const b = box('ft-in', 0.035);
  ok(b.type("2000'") === t('cal.too_long') && await b.close('cancel') === null, 'two points a hair apart, 2000 feet: refused', b.type("2000'"));
  const c = box('ft-in', 35);
  ok(c.type("2000'") === '' && units.measure(35, await c.close()) === `2000'-0"`, 'two points half an inch apart, 2000 feet: taken, and it measures 2000 feet');
}
// No site plan comes near the limit: 1:100,000 and 1:1,000,000 are set as they were.
for (const [km, ratio] of [['5.08 km', 1e5], ['50.8 km', 1e6]]) {
  const b = box('m', 144);   // two inches on the paper
  ok(b.type(km) === '', '1:' + ratio + ' is taken', b.type(km));
  const cal = await b.close();
  ok(cal && Math.abs(cal.mmPerPt / units.MM_PER_PT / ratio - 1) < 1e-9, '1:' + ratio + ' is the scale set', cal);
}

// What the box did before, it still does.
{
  const b = box('ft-in');
  ok(b.type('0') === t('cal.bad_length') && b.type('abc') === t('cal.bad_length'), 'zero and nonsense: "not a length", as before', b.type('0'));
  const cut = units.parseLengthCalc('4+', 'ft-in');
  ok(b.type('1-2') === t('calc.err.not_positive') && cut.error === 'calc.err.end' && b.type('4+') === t(cut.error, { pos: cut.pos + 1, text: cut.text }), 'a calculation below zero or cut short says why, as before', [b.type('1-2'), b.type('4+')]);
  ok(b.type('') === t('cal.need.two'), 'nothing typed and no scale chosen: asks for one, as before', b.type(''));
  ok(b.type(`24'-0"`) === '', `24'-0" is taken`, b.type(`24'-0"`));
  const cal = await b.close();
  ok(cal?.label === `Calibrated: 24'-0" over 23.20 in` && units.validCalibration(cal) && units.measure(PT / 2, cal) === `12'-0"`, 'the scale is set and half the distance measures 12\'-0"', cal);
  ok(b.said[0] === t('cal.done', { scale: cal.label }) && b.tools[0] === 'measure', 'the status line says so and Length comes back on', [b.said, b.tools]);
  b.store.undo();
  ok(!b.store.calibrations.get(SHEET), 'one undo takes the scale off again');
}

// A scale kept in a file by the released app is not asked: it is read and used as it was saved.
{
  const kept = { mmPerPt: 3.048e-8 / PT, unit: 'ft-in', label: `Calibrated: 0'-0" over 23.20 in` };
  ok(units.validCalibration(kept), 'a scale kept in a file that reads as zero is still a scale when the file is opened');
  const store = new model.Store();
  store.load([], { [SHEET]: kept });
  ok(store.calibrations.get(SHEET)?.label === kept.label && units.measure(PT, store.calibrations.get(SHEET)) === `0'-0"`, 'and it measures as it did', store.calibrations.get(SHEET));
}

// Whatever the box takes comes back from the saved file: 1 mm, 10 mm, 100 mm … between the same two points, each on a sheet of its own.
{
  delete globalThis.document;   // the box's stand-in page: pdf.js would take it for a browser's
  const TOOLS = path.join(REPO, 'tools/markupcraft-test/node_modules');
  if (!fs.existsSync(path.join(TOOLS, 'pdfjs-dist'))) { console.error('Run (cd tools/markupcraft-test && npm install) first.'); process.exit(2); }
  const pdfjs = await import(pathToFileURL(path.join(TOOLS, 'pdfjs-dist/legacy/build/pdf.mjs')).href);
  const PDFLib = await import(pathToFileURL(path.join(REPO, 'public_html/assets/vendor/pdf-lib/current/pdf-lib.esm.js')).href);
  const reader = await load('pdf-read.js'), writer = await load('pdf-write.js');
  for (const unit of ['mm', 'ft-in']) {
    globalThis.document = { createElement: element, getElementById: () => null };
    const set = [];
    for (let k = 0; k <= 14; k++) { const b = box(unit), text = '1' + '0'.repeat(k) + ' mm'; if (b.type(text) === '') set.push([text, await b.close()]); else await b.close('cancel'); }
    delete globalThis.document;
    const doc = await PDFLib.PDFDocument.create();
    for (const s of set) { doc.addPage([1728, 1296]); void s; }
    const { bytes } = await writer.writeMarkedUp(PDFLib, await doc.save(), { pages: set.map(([, cal], index) => ({ index, markups: [], cal })) });
    const back = await reader.openPdf({ pdfjs, pdfLib: PDFLib, docOptions: { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts/') } }, new Uint8Array(bytes), { fileId: 'f1', name: 'set.pdf' });
    const lost = set.filter(([, cal], i) => JSON.stringify(back.calibrations['f1:' + i]) !== JSON.stringify(cal)).map(([text]) => text);
    ok(!lost.length, unit + ': every scale the box takes is on its sheet again when the saved file is opened', lost);
    ok(set.at(-1)[0] === '10000000000 mm', unit + ': the longest of them is ten thousand kilometers over 23.20 in', set.at(-1)[0]);
  }
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
