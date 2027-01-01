#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * An area keeps every cut-out drawn in it, however many there are and however many corners one has: in the saved file, in a
 * copy, and in a live session. One left out without a word would make the measured area larger.
 * No browser here: the cut-outs go through the app's own drawing module, its markup store, and its PDF writer and reader.
 * Run: node bin/test-markupcraft-cutouts-many.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.join(REPO, 'public_html/assets/apps/markupcraft/dev');
const TOOLS = path.join(REPO, 'tools/markupcraft-test/node_modules');
const load = (f) => import(pathToFileURL(path.join(APP, f)).href);
const pdfjs = await import(pathToFileURL(path.join(TOOLS, 'pdfjs-dist/legacy/build/pdf.mjs')).href);
const PDFLib = await import(pathToFileURL(path.join(REPO, 'public_html/assets/vendor/pdf-lib/current/pdf-lib.esm.js')).href);
const docOptions = { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts').replaceAll('\\', '/') + '/' };   // pdf.js wants the trailing "/", on Windows too
let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + m + (x !== undefined ? ' ' + JSON.stringify(x).slice(0, 300) : '')); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const i18n = await load('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { t } = i18n;
const { Store, makeMarkup, geometryOk } = await load('model.js');
const { mountDraw } = await load('draw-ui.js');
const { writeMarkedUp } = await load('pdf-write.js'), { openPdf, closePdf } = await load('pdf-read.js');
const { makeClip, cleanClip, placeClip } = await load('clip.js'), { createLive } = await load('live.js');
const { measureArea } = await load('units.js'), { cleanHoles } = await load('holes.js');

const KEY = 'f1:0', CAL = { mmPerPt: 25.4 / 72 * 48, unit: 'ft-in', label: '1/4" = 1\'-0"' };
const FLOOR = [[100, 100], [1100, 100], [1100, 1100], [100, 1100]];
const size = (m) => measureArea(m.pts, CAL, m.holes);
/** The markups of a PDF saved with this one on it, and opened again. */
async function reopened(markup) {
  const doc = await PDFLib.PDFDocument.create();
  doc.addPage([1200, 1200]);
  const { bytes } = await writeMarkedUp(PDFLib, await doc.save(), { pages: [{ index: 0, markups: [markup], cal: CAL }] });
  const back = await openPdf({ pdfjs, pdfLib: PDFLib, docOptions }, bytes, { fileId: 'f1', name: 'floor.pdf' });
  await closePdf(back.doc);
  return back.markups;
}

// ---- drawn with the tool: 30 rows of 30 columns to leave out of a floor ----
const store = new Store();
const floor = store.change('add', (tx) => tx.add(makeMarkup({ sheet: KEY, type: 'area', author: 'T', pts: FLOOR }))).id;
const columns = [];
{
  const said = [], none = () => {}, ST = { tool: 'area', sel: new Set(), pending: null, drag: null };
  const draw = mountDraw({
    ST, store, cmp: {}, ui: {}, settings: {}, view: { z: 1, invalidate: none }, envOf: () => ({ cal: CAL }), curKey: () => KEY, status: (s) => said.push(s), setTool: none,
    updateCursor: none, refreshAll: none, refreshSelection: none, styleFor: () => ({}), newMarkup: (type, geom) => ({ type, ...geom }), commitNew: (m) => { ok(false, 'a cut-out became a markup of its own', m); return m; },
  });
  for (let i = 0; i < 900; i++) {
    const x = 115 + Math.PI / 7 + (i % 30) * 32, y = 115 + Math.PI / 7 + Math.floor(i / 30) * 32, pts = [[x, y], [x + 12, y], [x + 12, y + 12], [x, y + 12]];
    columns.push(pts);   // places as clicks give them, with all their digits: together more text than pdf-lib decodes in one go
    await draw.startCutout(store.get(floor));
    ST.pending = { kind: 'poly', pts: [...pts, pts[3]] };   // the last one follows the pointer
    draw.finishPoly();
    if (said.at(-1) !== t('hole.added', { area: size(store.get(floor)).area })) { ok(false, 'cut-out ' + (i + 1) + ' is added', said.at(-1)); break; }
  }
}
const drawn = store.get(floor);
ok(same(drawn.holes, columns), 'all 900 are in the area', drawn.holes?.length);

// ---- saved, and opened again ----
{
  const back = await reopened(drawn), m = back[0];
  ok(back.length === 1 && m?.type === 'area' && m.id === floor && same(m.pts, FLOOR), 'the saved file opens with the area', back.length);
  ok(same(m?.holes, columns), 'and with every cut-out', m?.holes?.length);
  ok(m && same(size(m), size(drawn)), 'it measures what it did when it was saved', m && [size(m), size(drawn)]);
}

// ---- copied, and sent in a live session ----
{
  const clip = cleanClip(JSON.stringify(makeClip([drawn])));
  ok(same(clip && placeClip(clip, { sheet: 'f1:1', delta: [0, 0] })[0].holes, columns), 'a pasted copy has every cut-out', clip?.items[0]?.holes?.length);
  const live = createLive(store, { files: () => [], sheets: () => [] });
  ok(live.validate([{ o: 'add', id: 'new', m: drawn }]) === null, 'a live session takes an area with all of them');
  ok(live.validate([{ o: 'set', id: floor, f: 'holes', v: [...columns, [[1090, 1090], [1095, 1090], [1095, 1095]]] }]) === null, 'and one cut-out more');
}

// ---- very many corners ----
{
  const round = Array.from({ length: 20000 }, (_, i) => [600 + 300 * Math.cos(i * Math.PI / 10000), 600 + 300 * Math.sin(i * Math.PI / 10000)]);
  const m = makeMarkup({ sheet: KEY, type: 'area', author: 'T', pts: FLOOR, holes: [round, columns[0]], layer: 'Caf\u00e9 \u{1F600}' });
  const [back] = await reopened(m);
  ok(same(back?.holes, m.holes), 'a cut-out with 20 000 corners is read back whole', back?.holes?.map((h) => h.length));
  ok(back?.id === m.id && back.layer === m.layer, 'and so is the rest of that area', back?.layer);
  const pen = makeMarkup({ sheet: KEY, type: 'pen', author: 'T', pts: round, layer: 'L1' }), [line] = await reopened(pen);
  ok(line?.id === pen.id && line.layer === 'L1' && same(line.pts, pen.pts), 'a pen line as long keeps what it had, its layer too', line?.layer);
}

// ---- what is not a cut-out is still left out ----
{
  const good = columns[0];
  ok(same(cleanHoles([good, 'junk', null, [], good.slice(0, 2), [[1, 1], [2, 2], [3, 'x']], [[1, 1], [2, 2], [3]], [[1, 1], [2, 2], [1e7, 3]], good]), [good, good]) && same(cleanHoles('junk'), []), 'broken cut-outs in a file are dropped, the good ones stay');
  const withHoles = (holes) => ({ ...drawn, holes });
  ok(geometryOk(drawn) && !geometryOk(withHoles('junk')) && !geometryOk(withHoles([good.slice(0, 2)])) && !geometryOk(withHoles([[[1, 1], [2, 2], [NaN, 3]]])), 'a live session still refuses broken ones');
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
