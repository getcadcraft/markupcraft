#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * Pages > Extract pages keeps a sheet's scale and typed name, also when nothing is drawn on it. The page carried both into the new
 * PDF, but they were read back only when the file had a markup on it. Runs what the page command runs (the file written as Save
 * writes it, the pages taken out, the new PDF opened), so files extracted by earlier versions are covered too: they are the same.
 * Run: node bin/test-markupcraft-extract-keeps.mjs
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

let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const N = (s) => PDFLib.PDFName.of(s);

let loads = 0;   // how often opening a file asked for pdf-lib: the page fetches it only for the files that need it
const env = { pdfjs, pdfLib: async () => { loads++; return PDFLib; }, docOptions: { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts').replaceAll('\\', '/') + '/' } };   // pdf.js wants the trailing "/", on Windows too
/** A file opened by itself, with the store the page keeps for it. */
async function open(bytes, name = 'set.pdf') {
  const rec = await reader.openPdf(env, new Uint8Array(bytes), { fileId: 'f', name });
  const store = new Store();
  store.load(rec.markups, rec.calibrations, rec.sheetNames, rec.layers, rec.columns);
  return { rec, store };
}
/** The file written as bake() in files-ui.js does it. */
async function bake({ rec, store }, opts = {}) {
  const pages = rec.pages.map((pg) => ({ index: pg.index, markups: store.onSheet(pg.key), cal: store.calibrations.get(pg.key) || null, calCleared: !store.calibrations.get(pg.key), badge: 0, sheetName: store.sheetNames.get(pg.key) || null }));
  const renamed = rec.pages.some((pg) => store.sheetNames.get(pg.key)?.number);
  const labels = renamed ? rec.pages.map((pg) => store.sheetNames.get(pg.key)?.number || pg.label || String(pg.index + 1)) : null;
  return (await writer.writeMarkedUp(PDFLib, rec.bytes, { pages, removeRefs: rec.removeRefs, labels, ...opts })).bytes;
}
const extract = async (file, idx) => pagesM.extractPages(PDFLib, await bake(file), idx);
const scale = (file, i) => file.store.calibrations.get('f:' + i)?.label ?? null;
const title = (file, i) => file.rec.pages[i].title;

const quarter = units.presetCalibration(`1/4" = 1'-0"`, 48, 'ft-in'), half = units.presetCalibration(`1/2" = 1'-0"`, 24, 'ft-in');
const NAME = { number: 'A-102', title: 'Second floor plan' };
const plain = await (async () => {
  const d = await PDFLib.PDFDocument.create();
  for (let i = 0; i < 3; i++) d.addPage([1224, 792]);
  d.setProducer('Some other program');
  return d.save({ useObjectStreams: false });
})();
/** The set with a scale and a typed name on sheet 2, and nothing drawn. */
async function named(bytes = plain) {
  const f = await open(bytes);
  f.store.change('scale', (tx) => tx.setCalibration('f:1', quarter));
  f.store.change('name', (tx) => tx.setSheetName('f:1', NAME));
  return f;
}

// ---- nothing drawn on the sheet
const first = await named();
const taken = await extract(first, [1]);
{
  const got = await open(taken, 'set (pages 2).pdf');
  ok(scale(got, 0) === quarter.label && Math.abs(got.rec.calibrations['f:0'].mmPerPt - quarter.mmPerPt) < 1e-9 && got.rec.calibrations['f:0'].unit === 'ft-in', 'the extracted sheet has its scale', got.rec.calibrations);
  ok(title(got, 0) === 'A-102 — Second floor plan' && got.rec.pages[0].from === 'manual' && got.rec.pages[0].sheetNo === 'A-102', 'and its typed number and title', got.rec.pages[0]);
  ok(got.rec.markups.length === 0 && got.rec.removeRefs.size === 0 && got.rec.notes.length === 0 && got.rec.pages[0].annotMode === 'enable', 'nothing else is read into it', got.rec.notes);

  // opened and saved: they used to be dropped from the file here
  const saved = await open(await bake(got));
  ok(scale(saved, 0) === quarter.label && title(saved, 0) === 'A-102 — Second floor plan', 'saved and opened again, both are there', { scale: scale(saved, 0), title: title(saved, 0) });
  // extracted once more from the extracted file
  const twice = await open(await extract(got, [0]));
  ok(scale(twice, 0) === quarter.label && title(twice, 0) === 'A-102 — Second floor plan', 'extracted again from that file, both are there', { scale: scale(twice, 0), title: title(twice, 0) });
}
{
  const got = await open(await extract(first, [2, 1, 0]));
  ok(scale(got, 0) === null && scale(got, 1) === quarter.label && scale(got, 2) === null, 'several pages: only the sheet that had a scale has one', got.rec.calibrations);
  ok(got.rec.pages.map((p) => p.from).join() === 'file,manual,file', 'several pages: only the sheet that was named has the name', got.rec.pages.map((p) => p.title));
}
for (const [what, set] of [['a scale alone', (tx) => tx.setCalibration('f:0', half)], ['a title alone', (tx) => tx.setSheetName('f:0', { number: '', title: 'Roof' })]]) {
  const f = await open(plain);
  f.store.change('set', set);
  const got = await open(await extract(f, [0]), 'one.pdf');
  ok(what === 'a scale alone' ? scale(got, 0) === half.label && title(got, 0) === 'one — page 1' : scale(got, 0) === null && title(got, 0) === 'Roof', what + ' comes along', { scale: scale(got, 0), title: title(got, 0) });
}

// ---- with a markup on the sheet, as before
{
  const f = await named();
  f.store.change('draw', (tx) => tx.add(makeMarkup({ sheet: 'f:1', type: 'rect', rect: [100, 100, 300, 200], author: 'Ann' })));
  const got = await open(await extract(f, [1]));
  ok(got.rec.markups.length === 1 && scale(got, 0) === quarter.label && title(got, 0) === 'A-102 — Second floor plan', 'with a markup: the markup, the scale and the name', { n: got.rec.markups.length, scale: scale(got, 0), title: title(got, 0) });
}

// ---- a scale that was removed stays removed
{
  const f = await open(await bake(first));
  ok(scale(f, 1) === quarter.label, 'the saved set has the scale');
  f.store.change('remove the scale', (tx) => tx.setCalibration('f:1', null));
  let got = await open(await extract(f, [1]));   // the /VP it was saved with is still on the page
  ok(scale(got, 0) === null && title(got, 0) === 'A-102 — Second floor plan', 'a scale removed before extracting stays removed, the name stays', { scale: scale(got, 0), title: title(got, 0) });
  f.store.undo();
  got = await open(await extract(f, [1]));
  ok(scale(got, 0) === quarter.label, 'the removal undone: the scale comes along', scale(got, 0));
  f.store.change('no name', (tx) => tx.setSheetName('f:1', null));
  got = await open(await extract(f, [1]), 'one.pdf');
  ok(scale(got, 0) === quarter.label && title(got, 0) === 'one — page 1', 'a name taken away stays away', title(got, 0));
}

// ---- files of other programs
/** A page scale another program wrote (/VP with a /Measure), and an annotation of the given kind. */
async function foreign(subtype, scaled = true) {
  const d = await PDFLib.PDFDocument.load(plain, { updateMetadata: false }), c = d.context, s = PDFLib.PDFString;
  const pg = d.getPage(1);
  const fmt = (U, C) => c.obj([c.obj({ Type: 'NumberFormat', U: s.of(U), C, D: 100, F: 'D' })]);
  if (scaled) pg.node.set(N('VP'), c.obj([c.obj({ Type: 'Viewport', BBox: [0, 0, 1224, 792], Measure: c.obj({ Type: 'Measure', Subtype: 'RL', R: s.of('1:50'), X: fmt('mm', 17.6389), D: fmt('mm', 1), A: fmt('sq mm', 1) }) })]));
  if (subtype) pg.node.set(N('Annots'), c.obj([c.register(c.obj({ Type: 'Annot', Subtype: subtype, Rect: [100, 100, 300, 120], F: 4, C: [1, 1, 0], ...(subtype === 'Highlight' ? { QuadPoints: [100, 120, 300, 120, 100, 100, 300, 100] } : {}) }))]));
  return d.save({ useObjectStreams: false });
}
/** The label of the scale stored on a page the standard way, or null. */
const viewport = async (bytes, i) => {
  const vp = (await PDFLib.PDFDocument.load(bytes, { updateMetadata: false })).getPage(i).node.lookup(N('VP'));
  return vp?.lookup(0).lookup(N('Measure')).lookup(N('R')).decodeText() ?? null;
};
for (const kind of [null, 'Highlight', 'Square']) {
  const f = await open(await foreign(kind)), what = 'another program\'s sheet with ' + (kind ? 'a ' + kind : 'no annotation');
  f.store.change('name', (tx) => tx.setSheetName('f:1', NAME));
  const bytes = await extract(f, [1]), got = await open(bytes);
  ok(await viewport(bytes, 0) === '1:50' && scale(f, 1) === '1:50' && scale(got, 0) === '1:50', what + ': its own scale stays on the page, and the sheet shows the scale it showed', { was: scale(f, 1), scale: scale(got, 0) });
  ok(title(got, 0) === 'A-102 — Second floor plan', what + ': the typed name comes along', title(got, 0));
  ok(got.rec.markups.length === f.rec.markups.length && got.rec.pages[0].annotMode === f.rec.pages[1].annotMode, what + ': its annotations are read and drawn as they were', { was: f.rec.markups.length, n: got.rec.markups.length });
}

// ---- a damaged extracted file that pdf.js can still show opens, as it did before
{
  const d = await PDFLib.PDFDocument.load(await extract(first, [0, 1]), { updateMetadata: false });
  d.getPage(0).node.delete(N('Type'));   // pdf-lib then finds one page, the second, where pdf.js finds both
  const got = await open(await d.save({ useObjectStreams: false })).catch((e) => ({ error: e.message }));
  ok(got.rec?.pages.length === 2, 'a damaged extracted file opens, with all its pages', got.error);
  ok(!!got.rec && scale(got, 0) === null && title(got, 0) === 'set — page 1' && got.rec.notes.length === 1, 'no sheet gets the scale or the name of another, and a note says something was not read', got.rec?.calibrations);
}

// ---- pdf-lib is fetched only for a file that needs it
{
  loads = 0;
  await open(plain); await open(await foreign('Highlight', false));
  ok(loads === 0, 'an ordinary PDF opens without it', loads);
  await open(taken);
  ok(loads === 1, 'an extracted one is read with it, once', loads);
}

// ---- the other ways pages become a PDF of ours
{
  const set = await bake(await open(plain));
  const ins = await open((await pagesM.insertPages(PDFLib, set, taken, 1)).bytes);
  ok(ins.rec.pages.length === 4 && scale(ins, 1) === quarter.label && title(ins, 1) === 'A-102 — Second floor plan', 'an extracted sheet inserted in another set', { scale: scale(ins, 1), title: title(ins, 1) });
  const rep = await open((await pagesM.replacePages(PDFLib, set, taken, 0)).bytes);
  ok(rep.rec.pages.length === 3 && scale(rep, 0) === quarter.label && title(rep, 0) === 'A-102 — Second floor plan', 'an extracted sheet put in the place of another', { scale: scale(rep, 0), title: title(rep, 0) });
  const flat = await open(await bake(first, { flatten: 'all' }));
  ok(scale(flat, 1) === quarter.label && title(flat, 1) === 'A-102 — Second floor plan', 'a flattened copy', { scale: scale(flat, 1), title: title(flat, 1) });
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
