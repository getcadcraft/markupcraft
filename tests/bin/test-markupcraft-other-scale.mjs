#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * A scale another program stored on a page (/VP with a /Measure) is the sheet's scale when the file is opened, as Help says. It was
 * never read: the numbers in it came back empty, and a file with no markups was not looked at. A wrong scale is worse than none, so
 * none is taken from a page with several, from one for only a part of the sheet, or from numbers that make no sense; and one a
 * person removed stays removed, in files saved by version 0.17 too, which left the viewport it had written on the page.
 * Files are saved as files-ui.js does it and opened again; the PDFs are made here.
 * Run: node bin/test-markupcraft-other-scale.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.join(ROOT, 'public_html/assets/apps/markupcraft/dev');
const TOOLS = path.join(ROOT, 'tools/markupcraft-test/node_modules');
if (!fs.existsSync(path.join(TOOLS, 'pdfjs-dist'))) { console.error('Run (cd tools/markupcraft-test && npm install) first.'); process.exit(2); }
const imp = (f) => import(pathToFileURL(path.join(APP, f)).href);
const pdfjs = await import(pathToFileURL(path.join(TOOLS, 'pdfjs-dist/legacy/build/pdf.mjs')).href);
const PDFLib = await import(pathToFileURL(path.join(ROOT, 'public_html/assets/vendor/pdf-lib/current/pdf-lib.esm.js')).href);
const i18n = await imp('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { Store, makeMarkup } = await imp('model.js');
const units = await imp('units.js');
const reader = await imp('pdf-read.js'), writer = await imp('pdf-write.js'), pagesM = await imp('pages.js');
const scaleM = await imp('page-scale.js').catch(() => null);   // not there before this was fixed

let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const near = (a, b) => Math.abs(a - b) <= 1e-6 * Math.abs(b);
const { PDFDocument, PDFName, PDFString } = PDFLib;
const N = (s) => PDFName.of(s);

// ---- the PDFs
const W = 1224, H = 792;
/** One number format as a program writes it. `C`: null leaves it out, a PDF object is written as it is. */
const fmt = (c, U, C, more = {}) => c.obj({ Type: 'NumberFormat', ...(U === null ? {} : { U: PDFString.of(U) }), ...(C === null ? {} : { C }), D: 1000, F: 'D', ...more });
/** A viewport: { box, U, C, R, x, y, d: lists of [U, C], sub, name }; `shared`: its parts are objects of their own, as many programs write them. */
function viewport(c, v, shared = false) {
  const own = (o) => (shared ? c.register(o) : o);
  const list = (l) => c.obj(l.map(([U, C]) => own(fmt(c, U, C))));
  const { U = 'm', C = 0.0176389, R = '1:50', box = [0, 0, W, H], sub = 'RL', name = 'Model' } = v;
  const m = { Type: 'Measure', ...(sub ? { Subtype: sub } : {}), ...(R === null ? {} : { R: PDFString.of(R) }), X: list(v.x || [[U, C]]), ...(v.y ? { Y: list(v.y) } : {}), ...(v.d === null ? {} : { D: list(v.d || [[U, 1]]) }), A: list([['sq ' + U, 1]]) };
  return own(c.obj({ Type: 'Viewport', ...(box ? { BBox: box } : {}), Name: PDFString.of(name), ...(v.measure === null ? {} : { Measure: own(c.obj(m)) }) }));
}
/** A PDF of another program: one page per entry of `sheets`, each a list of viewports or a function (page, context) that does more. */
async function pdf(sheets, { annot = null, pack = false, shared = false, producer = 'Some CAD program' } = {}) {
  const d = await PDFDocument.create(), c = d.context;
  d.setProducer(producer);
  for (const s of sheets) {
    const pg = d.addPage([W, H]);
    if (typeof s === 'function') s(pg, c, d);
    else if (s) pg.node.set(N('VP'), c.obj(s.map((v) => viewport(c, v, shared))));
    if (annot) pg.node.set(N('Annots'), c.obj([c.register(c.obj({ Type: 'Annot', Subtype: annot, Rect: [900, 500, 1100, 600], F: 4, C: [1, 0, 0], ...(annot === 'Highlight' ? { QuadPoints: [900, 600, 1100, 600, 900, 500, 1100, 500] } : {}) }))]));
  }
  return d.save({ useObjectStreams: pack });
}

// ---- opened and saved as the page does it
let loads = 0;   // how often opening a file asked for pdf-lib
const env = { pdfjs, pdfLib: async () => { loads++; return PDFLib; }, docOptions: { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts').replaceAll('\\', '/') + '/' } };
async function open(bytes) {
  const rec = await reader.openPdf(env, new Uint8Array(bytes), { fileId: 'f', name: 'set.pdf', readText: false });
  const store = new Store();
  store.load(rec.markups, rec.calibrations, rec.sheetNames, rec.layers, rec.columns);
  return { rec, store };
}
/** `old`: as version 0.17 wrote it, which knew nothing of a scale that was there when the file was opened. */
async function save({ rec, store }, { old = false } = {}) {
  const pages = rec.pages.map((pg) => { const cal = store.calibrations.get(pg.key) || null; return { index: pg.index, markups: store.onSheet(pg.key), cal, calCleared: !cal, ...(old ? {} : { calRemoved: !cal && !!rec.calibrations[pg.key] }), badge: 0, sheetName: null }; });
  return (await writer.writeMarkedUp(PDFLib, rec.bytes, { pages, removeRefs: rec.removeRefs })).bytes;
}
const cal = (f, i = 0) => f.store.calibrations.get('f:' + i) || null;
const label = (f, i = 0) => cal(f, i)?.label ?? null;
const setScale = (f, v, i = 0) => f.store.change('scale', (tx) => tx.setCalibration('f:' + i, v));
const draw = (f, i = 0) => f.store.change('draw', (tx) => tx.add(makeMarkup({ sheet: 'f:' + i, type: 'measure', pts: [[200, 300], [800, 300]], author: 'Ann' })));
/** What a page of a file holds: the viewports' names and scale labels, and our own copy. */
async function stored(bytes, i = 0) {
  const pg = (await PDFDocument.load(bytes, { updateMetadata: false })).getPage(i), vp = pg.node.lookup(N('VP'));
  return {
    views: vp ? vp.asArray().map((_, k) => { const v = vp.lookup(k); return [v.lookup(N('Name'))?.decodeText() ?? '', v.lookup(N('Measure'))?.lookup(N('R'))?.decodeText() ?? null]; }) : null,
    ours: pg.node.has(N('MarkupCraftCal')),
  };
}
const quarter = units.presetCalibration(`1/4" = 1'-0"`, 48, 'ft-in');

// ---- the report: the sheet has its scale, and measures with it
for (const annot of ['Square', 'Highlight', null]) for (const pack of [false, true]) for (const shared of [false, true]) {
  const what = `${annot ? 'a ' + annot : 'no annotation'}, pages ${pack ? 'packed' : 'plain'}, ${shared ? 'objects of their own' : 'all in one'}`;
  const f = await open(await pdf([null, [{}]], { annot, pack, shared }));
  ok(label(f, 1) === '1:50' && cal(f, 1)?.unit === 'm' && near(cal(f, 1).mmPerPt, 17.6389), 'the stored scale is the sheet\'s scale: ' + what, cal(f, 1));
  ok(units.measureAny(600, cal(f, 1)) === '10.583 m' && units.measureAny(600, cal(f, 0)) === '600 pt (not to scale)', 'lengths are real on that sheet, and on that sheet only: ' + what, units.measureAny(600, cal(f, 1)));
  ok(f.rec.notes.length === 0 && !f.rec.partScales && f.store.dirtySheets.size === 0, 'nothing to say about it: ' + what, f.rec.notes);
}
{
  const f = await open(await pdf([[{}]], { annot: 'Highlight' })), g = await open(await pdf([null], { annot: 'Highlight' }));
  ok(f.rec.markups.length === g.rec.markups.length && f.rec.foreignCount === g.rec.foreignCount && f.rec.pages[0].annotMode === g.rec.pages[0].annotMode, 'a file nobody marked up is read as before, but for its scale', f.rec.markups.length);
}

// ---- units and labels
for (const [U, C, unit, mmPerPt, d] of [
  ['ft', 0.666667, 'ft-in', 203.2001016], ["'", 0.666667, 'ft-in', 203.2001016], ['Feet', 0.5, 'ft-in', 152.4], ['in', 0.5, 'in', 12.7], ['inches', 0.5, 'in', 12.7], ['"', 0.5, 'in', 12.7], ['in.', 0.5, 'in', 12.7],
  ['m', 0.1, 'm', 100], ['Meters', 0.1, 'm', 100], ['cm', 2, 'mm', 20], ['mm', 35.2778, 'mm', 35.2778],
  ['ft', 0.5, 'ft-in', 152.4, [['in', 12]]], ['ft', 0.5, 'ft-in', 152.4, [["'", 1], ['"', 12]]], ['m', 0.1, 'm', 100, [['mm', 1000]]], ['in', 6, 'in', 152.4, [['ft', 0.08333]]], ['m', 0.1, 'm', 100, null],
]) {
  const f = await open(await pdf([[{ U, C, d }]]));
  ok(cal(f)?.unit === unit && near(cal(f).mmPerPt, mmPerPt), `${C} ${U} to a point` + (d ? ', distances in ' + d.map((x) => x[0]) : ''), cal(f));
}
ok(label(await open(await pdf([[{ R: null }]]))) === 'From the file', 'a scale without words says where it is from');
ok(label(await open(await pdf([[{ R: 'x'.repeat(500) }]])))?.length === 120, 'endless words are cut');
ok(label(await open(await pdf([[{ sub: null }]]))) === '1:50', 'a /Measure that does not name its kind is a rectilinear one');

// ---- no scale from numbers that make none
const none = async (what, sheet, opts) => {
  const f = await open(await pdf([sheet], opts));
  ok(cal(f) === null && !f.rec.partScales && f.rec.pages.length === 1, 'no scale: ' + what, cal(f));
};
for (const [what, v] of [
  ['factor 0', { C: 0 }], ['a negative factor', { C: -0.0176389 }], ['no factor', { C: null }], ['a factor that is text', { C: PDFString.of('0.0176389') }],
  ['a factor past what a scale may have', { C: 1e5 }], ['a factor of 40 digits', { C: 1e39 }], ['a factor so small that the whole sheet reads as zero', { C: 1e-9 }],
  ['a unit we do not know', { U: 'parsec' }], ['yards', { U: 'yd' }], ['a unit named like something of the language', { U: 'constructor' }], ['no unit', { U: '' }],
  ['no number formats', { x: [] }], ['another factor up the page than across', { x: [['m', 0.01]], y: [['m', 0.02]] }], ['a broken factor up the page', { y: [['m', 0]] }],
  ['distances that say another scale', { d: [['m', 50]] }], ['distances in a unit we do not know', { d: [['yd', 1]] }], ['distances without a factor', { d: [['m', null]] }], ['positions on the earth', { sub: 'GEO' }],
]) await none(what, [v]);
ok(label(await open(await pdf([[{ x: [['m', 0.01]], y: [['m', 0.0100004]] }]]))) === '1:50' && cal(await open(await pdf([[{ x: [['m', 0.01]], y: [['cm', 1]] }]])))?.unit === 'm', 'the same factor both ways, in other decimals or another unit, is one scale');
for (const [what, put] of [
  ['/VP is a number', (pg) => pg.node.set(N('VP'), PDFLib.PDFNumber.of(5))], ['/VP is empty', (pg, c) => pg.node.set(N('VP'), c.obj([]))],
  ['/VP names an object that is not there', (pg) => pg.node.set(N('VP'), PDFLib.PDFRef.of(900))],
  ['/VP holds no dictionaries', (pg, c) => pg.node.set(N('VP'), c.obj([1, 'x', null, [2]]))],
  ['/Measure is a name', (pg, c) => pg.node.set(N('VP'), c.obj([{ BBox: [0, 0, W, H], Measure: 'RL' }]))],
  ['/X is no list', (pg, c) => pg.node.set(N('VP'), c.obj([{ BBox: [0, 0, W, H], Measure: { Subtype: 'RL', X: 5 } }]))],
  ['a viewport without a /Measure', (pg, c) => pg.node.set(N('VP'), c.obj([viewport(c, { measure: null })]))],
  ['a viewport that holds itself', (pg, c) => { const ref = c.nextRef(), v = c.obj({ BBox: [0, 0, W, H] }); v.set(N('Measure'), ref); c.assign(ref, v); pg.node.set(N('VP'), c.obj([ref])); }],
]) await none(what, put);

// ---- several viewports, and one for a part of the sheet
const DETAIL = { box: [800, 100, 1100, 300], R: '1:5', C: 0.00176389 };
for (const [what, sheet, want] of [
  ['a detail at another scale on top of the sheet\'s', [{}, DETAIL], null], ['the detail listed first', [DETAIL, {}], null], ['two plans side by side at two scales', [{ box: [0, 0, 600, H] }, { ...DETAIL, box: [600, 0, W, H] }], null],
  ['a detail in a unit we do not know', [{}, { ...DETAIL, U: 'yd' }], null], ['a detail with a broken factor', [{}, { ...DETAIL, C: 0 }], null],
  ['one for the left half', [{ box: [0, 0, W / 2, H] }], null], ['one for a corner', [DETAIL], null], ['one that leaves out a title block on the right', [{ box: [20, 20, 1050, 772] }], null],
  ['one without a place', [{ box: null }], null], ['one whose place is no four numbers', [{ box: [0, 0, W] }], null], ['one that lies beside the sheet', [{ box: [W, 0, 2 * W, H] }], null],
  ['two plans at one scale, and no scale for the rest', [{ box: [0, 0, 500, H] }, { box: [700, 0, W, H] }], null],
  ['a detail at the sheet\'s own scale', [{ ...DETAIL, C: 0.0176389, R: 'Detail' }, {}], '1:50'], ['the same scale in another unit', [{}, { ...DETAIL, U: 'mm', C: 17.6389 }], '1:50'],
  ['a detail that states no scale', [{}, { ...DETAIL, measure: null }], '1:50'],
  ['one inside the plotter\'s margin', [{ box: [36, 36, W - 36, H - 36] }], '1:50'], ['one with its corners the other way round', [{ box: [W, H, 0, 0] }], '1:50'], ['one larger than the sheet', [{ box: [-500, -500, 5000, 5000] }], '1:50'],
]) {
  const bytes = await pdf([sheet]), f = await open(bytes);
  ok(label(f) === want && (f.rec.partScales || 0) === (want ? 0 : 1), (want ? 'taken: ' : 'none taken, and said so: ') + what, { label: label(f), said: f.rec.partScales });
  if (!want) { draw(f); ok(JSON.stringify(await stored(await save(f))) === JSON.stringify(await stored(bytes)), 'and the saved file keeps it: ' + what); }
}
ok((await open(await pdf([[{}, DETAIL], [{}], [DETAIL], null]))).rec.partScales === 2, 'it is said for how many sheets');
ok(/^2 sheets .*Calibrate/.test(i18n.t('open.part_scale', { n: 2 })) && /^1 sheet /.test(i18n.t('open.part_scale', { n: 1 })), 'in words that say what to do', i18n.t('open.part_scale', { n: 2 }));

// ---- the page itself
const page = (setup, v = {}) => (pg, c) => { pg.node.set(N('VP'), c.obj([viewport(c, v)])); setup(pg, c); };
for (const turn of [90, 180, 270]) {
  const f = await open(await pdf([page((pg) => pg.setRotation(PDFLib.degrees(turn)))])), g = await open(await pdf([page((pg) => pg.setRotation(PDFLib.degrees(turn)), { box: [0, 0, H, W] })]));
  ok(label(f) === '1:50' && f.rec.pages[0].rotate === turn && label(g) === null && g.rec.partScales === 1, `a page turned ${turn}°: the place of a viewport is on the page as it is stored`, [label(f), label(g)]);
}
{
  const f = await open(await pdf([page((pg, c) => pg.node.set(N('UserUnit'), c.obj(10)))]));
  ok(label(f) === '1:50' && f.rec.pages[0].userUnit === 10 && near(cal(f).mmPerPt, 17.6389), 'a page in units of its own: the factor is for one of those units, as the sheet\'s points are', cal(f));
  const g = await open(await pdf([page((pg) => pg.setMediaBox(-600, 1000, W, H), { box: [-600, 1000, W - 600, H + 1000] })])), h = await open(await pdf([page((pg) => pg.setMediaBox(-600, 1000, W, H))]));
  ok(label(g) === '1:50' && label(h) === null, 'a page that does not start at 0, 0', [label(g), label(h)]);
  const i = await open(await pdf([page((pg) => pg.setCropBox(100, 100, 600, 400), { box: [100, 100, 700, 500] })]));
  ok(label(i) === '1:50', 'a page cut to a part of itself: a viewport for all that is shown');
}

// ---- an own scale wins, and a stored one nobody touched is left alone
{
  const src = await pdf([[{}], [{}]], { annot: 'Square', shared: true });
  const f = await open(src);
  draw(f);
  const once = await save(f), back = await open(once);
  ok(JSON.stringify(await stored(once)) === JSON.stringify({ views: [['Model', '1:50']], ours: false }) && label(back) === '1:50' && back.rec.markups.length === 3, 'marked up and saved: the other program\'s scale is still its own, and still used', await stored(once));
  setScale(f, quarter);
  const own = await save(f), again = await open(own);
  ok(label(again) === quarter.label && near(cal(again).mmPerPt, quarter.mmPerPt) && JSON.stringify(await stored(own)) === JSON.stringify({ views: [['MarkupCraft', quarter.label]], ours: true }), 'a scale a person sets takes its place', await stored(own));
  ok(label(again, 1) === '1:50', 'on that sheet only');
  // our own copy and another program's viewport on one page: pages.js replacePages, or a program that wrote its scale over ours
  const d = await PDFDocument.load(own, { updateMetadata: false });
  d.getPage(0).node.set(N('VP'), d.context.obj([viewport(d.context, {})]));
  ok(label(await open(await d.save())) === quarter.label, 'an own scale wins over the stored one');
}

// ---- a removed scale stays removed
{
  const src = await pdf([[{}], [{}]], { annot: 'Square' });
  const f = await open(src);
  setScale(f, null);
  const bytes = await save(f), back = await open(bytes);
  ok(cal(back) === null && label(back, 1) === '1:50' && !back.rec.partScales, 'another program\'s scale, removed and saved: it is gone, the other sheet keeps its own', [cal(back), label(back, 1)]);
  ok(JSON.stringify(await stored(bytes)) === JSON.stringify({ views: [['Model', null]], ours: false }), 'for other programs too; the viewport itself stays', await stored(bytes));
  ok(cal(await open(await save(back, { old: true }))) === null, 'also after version 0.17 saved it once more');
  f.store.undo();
  ok(label(f) === '1:50' && label(await open(await save(f))) === '1:50', 'the removal undone: it is there');
  // one viewport object for both pages
  const two = await pdf([(pg, c, d) => { d.both = c.register(c.obj([viewport(c, {}, true)])); pg.node.set(N('VP'), d.both); }, (pg, c, d) => pg.node.set(N('VP'), d.both)], { annot: 'Square' });
  const g = await open(two);
  setScale(g, null);
  const gone = await open(await save(g));
  ok(cal(gone) === null && label(gone, 1) === '1:50', 'two pages that share the viewport: removed from the one', [cal(gone), label(gone, 1)]);
}
{
  const f = await open(await pdf([null, null]));
  setScale(f, quarter); setScale(f, quarter, 1);
  const g = await open(await save(f));
  ok(label(g) === quarter.label, 'our own scale comes back');
  setScale(g, null);
  const old = await save(g, { old: true }), was = await stored(old);   // version 0.17 took only its own copy off the page
  const h = await open(old);
  ok(was.views?.[0]?.[1] === quarter.label.replace(/[()\\]/g, '') && !was.ours && cal(h) === null && label(h, 1) === quarter.label, 'a file where version 0.17 removed the scale opens without it', { was, cal: cal(h) });
  draw(h);
  ok(cal(await open(await save(h))) === null && cal(await open(await pagesM.extractPages(PDFLib, await save(h), [0]))) === null, 'and is saved and extracted without it');
  const now = await save(g);
  ok((await stored(now)).views?.[0]?.[1] === null && cal(await open(now)) === null, 'removed now, no other program finds it either', await stored(now));
}

// ---- the other ways a page gets here
{
  const src = await pdf([[{}], null]), plain = await pdf([null, null]);
  ok(label(await open(await pagesM.extractPages(PDFLib, await save(await open(src)), [0]))) === '1:50', 'an extracted sheet brings the scale');
  const ins = await open((await pagesM.insertPages(PDFLib, await save(await open(plain)), src, 1)).bytes);
  ok(label(ins, 0) === null && label(ins, 1) === '1:50' && label(ins, 2) === null, 'inserted in another set', [label(ins, 0), label(ins, 1), label(ins, 2)]);
  const rep = await open((await pagesM.replacePages(PDFLib, await save(await open(src)), plain, 0, { indices: [0] })).bytes);
  ok(label(rep, 0) === '1:50', 'a sheet replaced by one of the same size keeps the scale it had', label(rep, 0));
}

// ---- Studio Live: the scales come with the session, the files as the host opened them
{
  const { createLive } = await imp('live.js'), { pack } = await imp('live-client.js');
  const host = await open(await pdf([[{}]])), live = createLive(host.store, { files: () => [{ id: 'f', name: 'set.pdf', bytes: host.rec.bytes }] });
  const store = new Store(), joiner = createLive(store), told = [];
  joiner.onFiles = (list, pageScales) => told.push(list.length + ' ' + pageScales);
  joiner.load(live.snapshot());
  ok(store.calibrations.get('f:0')?.label === '1:50' && joiner.hash() === live.hash(), 'who joins has the stored scale', [...store.calibrations]);
  joiner.load(pack(live.state()));   // as version 0.17 sends it
  ok(told.join() === '1 true,1 false', 'and knows whether the host reads such scales: one it does not is not one it removed', told);
}

// ---- files we cannot read well
{
  const d = await PDFDocument.load(await pdf([[{}], [DETAIL], [{ R: '1:20' }]]), { updateMetadata: false });
  d.getPage(0).node.delete(N('Type'));   // pdf-lib then finds the pages after it, one place too early
  const f = await open(await d.save({ useObjectStreams: false })).catch((e) => ({ error: e.message }));
  ok(f.rec?.pages.length === 3 && f.store.calibrations.size === 0, 'a damaged file: no sheet gets the scale of another', f.error || [...f.store.calibrations]);
  const e = await PDFDocument.load(await pdf([[{}]]), { updateMetadata: false });
  const plainly = scaleM?.pageScale(PDFLib, e.getPage(0)).cal?.label;
  e.isEncrypted = true;
  ok(plainly === '1:50' && !scaleM.pageScale(PDFLib, e.getPage(0)).cal, 'an encrypted file, whose words are not readable: none');
}

// ---- pdf-lib is fetched only for a file that may have one
for (const [what, bytes, want] of [
  ['an ordinary PDF', await pdf([null], { annot: 'Highlight' }), 0], ['one with packed objects', await pdf([null], { annot: 'Highlight', pack: true }), 0],
  ['one with a scale', await pdf([[{}]]), 1], ['one with a scale in packed objects', await pdf([[{}]], { pack: true }), 1],
  ['one with a longer name that starts the same', await pdf([(pg, c) => pg.node.set(N('VPrint'), c.obj(1))]), 0],
]) { loads = 0; await open(bytes); ok(loads === want, what + (want ? ' is read with it, once' : ' opens without it'), loads); }

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
