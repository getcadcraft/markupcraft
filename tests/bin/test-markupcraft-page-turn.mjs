#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
// lane: light
/**
 * Pages > Rotate page: what reads upright (text boxes, callouts, stamps, pictures, legends) keeps its shape and stays on the page,
 * what is drawn stays on its spot, and turning the page back puts everything back. The page command (pages-ui.js), the copy it is
 * made from (files-ui.js), the saved PDF (pdf-write.js, pdf-read.js) and the drawing (shapes.js) are the real modules; only the
 * screen they touch is stood in for.
 *   node bin/test-markupcraft-page-turn.mjs [--verbose]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERBOSE = process.argv.includes('--verbose');
const APP = path.join(ROOT, 'public_html/assets/apps/markupcraft/dev');
const TOOLS = path.join(ROOT, 'tools/markupcraft-test/node_modules');
const imp = (f) => import(pathToFileURL(path.join(APP, f)).href);
const pdfjs = await import(pathToFileURL(path.join(TOOLS, 'pdfjs-dist/legacy/build/pdf.mjs')).href);
const PDFLib = await import(pathToFileURL(path.join(ROOT, 'public_html/assets/vendor/pdf-lib/current/pdf-lib.esm.js')).href);
const i18n = await imp('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { Store, makeMarkup } = await imp('model.js');
const { shapes, frame } = await imp('shapes.js');
const writer = await imp('pdf-write.js'), reader = await imp('pdf-read.js');
const { mountFiles } = await imp('files-ui.js'), { mountPages } = await imp('pages-ui.js');
const docOptions = { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts').replaceAll('\\', '/') + '/' };   // pdf.js wants the trailing "/", on Windows too
const env = { pdfjs, pdfLib: PDFLib, docOptions };
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);   // the page waits a frame between its busy message and the work

let pass = 0, fail = 0;
const ok = (c, label, detail) => { if (c) { pass++; if (VERBOSE) console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail).slice(0, 300) : '')); } };
const section = (s) => console.log('\n== ' + s);
const near = (a, b, e = 1e-6) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= e);

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGP4z8Dwn+E/w38ADf4D/RwFRPcAAAAASUVORK5CYII=';   // 2 x 1 pixels
const SENTENCE = 'Check this beam size before ordering steel', LONG = 'This longer note sits near the bottom edge of the sheet and says that all dimensions are to be checked on site';
const NOTE = 'Verify all dimensions on site before the work starts. The slab opening at grid line C is to be moved to clear the new beam, and the wall finish is to match the one next to it.';

/** The app round one open file: its store, and the two real modules the Pages menu runs. */
async function app(bytes) {
  const none = () => {}, store = new Store(), files = [], ST = { libs: { pdfjs, docOptions }, sheets: [], cur: 0, sel: new Set() }, asked = [];
  const cur = () => ST.sheets[ST.cur] || null;
  const ctx = {
    ST, store, files, viewStates: new Map(), segCache: new Map(), curSheet: cur, status: none, refreshAll: none, commitEdit: none, cancelOps: none, stopCompare: none, forgetText: none,
    ui: { file: { addEventListener: none }, busyText: {} }, $: () => null, busy: none, pdfLib: async () => PDFLib, dialog: none, dl: none,
    ask: async (title, text) => { asked.push(title + ': ' + text); return 'cancel'; },
    badgeFor: () => 8, legendOf: () => [{ type: 'arrow', color: '#c00000', label: 'Arrow', n: 1 }], sheetList: () => [], layerList: () => [], shellPack: () => null, labelsOf: () => null,
    baseUi: { bytesFor: async (f) => f.bytes, forget: none },
    rebuildSheets: () => { ST.sheets = files.flatMap((file) => file.pages.map((page) => ({ page, file }))); },
    goTo: async (i) => { ST.cur = i; },
  };
  const open = (b) => reader.openPdf(env, b.slice(), { fileId: 'f1', name: 'plan.pdf' });
  files.push(await open(bytes));
  store.load(files[0].markups);
  ctx.rebuildSheets();
  const { bake } = mountFiles(ctx);
  const { pagesOp } = mountPages({ ...ctx, bake });
  return {
    store, asked, page: () => cur().page,
    get: (id) => store.get(id),
    add: (type, geom) => store.change('add', (tx) => tx.add(makeMarkup({ sheet: cur().page.key, type, rot: cur().page.rotate, author: 'T', created: '2026-12-01T10:00:00Z', ...geom }))).id,
    edit: (id, patch) => store.change('edit', (tx) => tx.update(id, patch)),
    turn: (dir) => pagesOp('page-rotate-' + dir),
    save: async () => (await bake(files[0], PDFLib, { burn: true })).bytes,
  };
}
const blank = async (w = 1296, h = 1728, rotate = 0, crop = null) => {
  const d = await PDFLib.PDFDocument.create(), p = d.addPage([w, h]);
  if (rotate) p.setRotation(PDFLib.degrees(rotate));
  if (crop) p.setCropBox(...crop);
  return d.save({ useObjectStreams: false });
};
/** How a markup reads: the size of its box in the reading direction, and the words and letter sizes drawn in it. */
const reads = (m) => { const f = frame(m.rot, m.rect); return { box: [f.W, f.H], text: shapes(m, {}).filter((i) => i.k === 'text').map((i) => [i.lines, Math.round(i.size * 1e6) / 1e6]) }; };
const sameLook = (a, b) => near(a.box, b.box) && JSON.stringify(a.text) === JSON.stringify(b.text);
const onPage = (m, [x0, y0, x1, y1]) => m.rect[0] >= x0 - 1e-6 && m.rect[1] >= y0 - 1e-6 && m.rect[2] <= x1 + 1e-6 && m.rect[3] <= y1 + 1e-6;
const middle = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
const covers = (r, p) => p[0] > r[0] && p[0] < r[2] && p[1] > r[1] && p[1] < r[3];

const TURNED = {   // what reads upright
  text: ['text', { rect: [133.4, 787.2, 493.4, 808.8], text: SENTENCE }],
  stamp: ['stamp', { rect: [912.6, 697, 1158.6, 787], label: 'Approved' }],
  callout: ['callout', { rect: [554.4, 729.8, 854.4, 754.2], pts: [[367.3, 608.3], [534.4, 742]], text: 'Move this wall 200 mm to the east' }],
  long: ['text', { rect: [100, 36.9, 835.1, 90.4], text: LONG }],
  hanging: ['text', { rect: [1100, 1200, 1460, 1221.6], text: 'Door 12' }],   // placed near the right edge: its box runs over it
  picture: ['image', { rect: [300, 1000, 500, 1100], img: PNG, label: 'Photo' }],
  legend: ['legend', { rect: [40, 1500, 274, 1560] }],   // 26 letter sizes wide, as the app makes one
  lines: ['text', { rect: [600, 1300, 800, 1379.2], text: NOTE }],   // five lines, as high as typing makes it
  said: ['callout', { rect: [500, 1100, 690, 1166.8], pts: [[420, 1060], [480, 1133.4]], text: NOTE.slice(0, 122) }],   // four lines
  above: ['callout', { rect: [600, 1000, 900, 1024.4], pts: [[560, 940], [700, 990]], text: 'Leader from below' }],
};
const DRAWN = {   // what is drawn on the plan
  rect: ['rect', { rect: [100, 541, 234, 608] }], cloudrect: ['cloudrect', { rect: [700, 200, 800, 240] }], line: ['line', { pts: [[10, 10], [200, 60]] }],
  measure: ['measure', { pts: [[10, 100], [82, 100]] }], area: ['area', { pts: [[400, 400], [500, 400], [500, 460]] }], count: ['count', { pts: [[50, 50], [60, 60]], label: 'Outlets' }], note: ['note', { pts: [[900, 900]] }],
};

section('a quarter turn: boxes keep their shape and stay on the page');
for (const dir of ['cw', 'ccw']) {
  const a = await app(await blank());
  const ids = {}, before = {};
  for (const [k, [type, geom]] of Object.entries({ ...TURNED, ...DRAWN })) { ids[k] = a.add(type, geom); before[k] = structuredClone(a.get(ids[k])); }
  await a.turn(dir);
  ok(!a.asked.length && a.page().rotate === (dir === 'cw' ? 90 : 270), dir + ': the page turned', [a.asked, a.page().rotate]);
  for (const k of Object.keys(TURNED)) {
    const was = before[k], m = a.get(ids[k]);
    ok(m.rot === a.page().rotate && sameLook(reads(m), reads(was)), dir + ' ' + k + ': reads upright, its box and its lines as before', [reads(m), reads(was)]);
    ok(onPage(m, a.page().view), dir + ' ' + k + ': on the page', m.rect);
  }
  for (const k of ['callout', 'said', 'above']) {
    const m = a.get(ids[k]);
    ok(JSON.stringify(m.pts) === JSON.stringify(before[k].pts) && !covers(m.rect, m.pts[0]), dir + ' ' + k + ': the leader still points at its spot, not covered', [m.pts, m.rect]);
  }
  for (const k of ['stamp', 'picture']) ok(near(middle(a.get(ids[k]).rect), middle(before[k].rect)), dir + ' ' + k + ': stays over its spot', a.get(ids[k]).rect);
  if (dir === 'cw') ok(near(frame(90, a.get(ids.text).rect).o, frame(0, before.text.rect).o), 'cw text: starts at the spot where it was typed', a.get(ids.text).rect);
  for (const k of Object.keys(DRAWN)) {
    const m = a.get(ids[k]);
    ok(JSON.stringify([m.rect, m.pts]) === JSON.stringify([before[k].rect, before[k].pts]), dir + ' ' + k + ': stays on its spot', [m.rect, m.pts]);
  }

  // the file: every box inside the page, and reopened as it was
  const saved = await a.save(), doc = await PDFLib.PDFDocument.load(saved), list = doc.getPage(0).node.Annots();
  const rects = {};
  for (let i = 0; i < list.size(); i++) {
    const d = doc.context.lookup(list.get(i)), priv = d.get(PDFLib.PDFName.of('MarkupCraft'));
    if (priv) rects[JSON.parse(priv.decodeText()).id] = d.lookup(PDFLib.PDFName.of('Rect')).asArray().map((v) => v.asNumber());
  }
  ok(Object.keys(TURNED).every((k) => { const r = rects[ids[k]], m = a.get(ids[k]); return r && [0, 1].every((i) => r[i] <= m.rect[i]) && [2, 3].every((i) => r[i] >= m.rect[i]) && (m.pts || near(r, m.rect, 12)); }), dir + ': the saved annotations hold the turned boxes', rects);
  const b = await app(saved);
  ok(Object.values(ids).every((id) => JSON.stringify([b.get(id).rect, b.get(id).pts, b.get(id).rot]) === JSON.stringify([a.get(id).rect, a.get(id).pts, a.get(id).rot])), dir + ': saved and reopened, nothing moved or changed size');

  // and back, from the reopened file
  await b.turn(dir === 'cw' ? 'ccw' : 'cw');
  for (const k of Object.keys(ids)) ok(JSON.stringify([b.get(ids[k]).rect, b.get(ids[k]).pts, b.get(ids[k]).rot]) === JSON.stringify([before[k].rect, before[k].pts, 0]), dir + ' and back, ' + k + ': exactly where it was', b.get(ids[k]).rect);

  // round the clock
  for (let i = 0; i < 4; i++) {
    await a.turn(dir);
    ok(Object.keys(TURNED).every((k) => a.get(ids[k]).rot === a.page().rotate && sameLook(reads(a.get(ids[k])), reads(before[k])) && (k === 'hanging' || onPage(a.get(ids[k]), a.page().view))), dir + ', turned on to ' + a.page().rotate + ': every box still reads the same');
  }
}

section('moved or edited after the turn');
{
  const a = await app(await blank());
  const id = a.add(...TURNED.text), was = structuredClone(a.get(id));
  await a.turn('cw');
  const r = a.get(id).rect;
  a.edit(id, { rect: [r[0] + 300, r[1] - 200, r[2] + 300, r[3] - 200] });
  await a.turn('ccw');
  const m = a.get(id);
  ok(sameLook(reads(m), reads(was)) && near(frame(0, m.rect).o, [r[0] + 300, r[1] - 200]), 'a box moved on the turned page keeps its new place when the page is turned back', m.rect);
}

section('a narrow column with a word too long for it');
{
  const a = await app(await blank());
  const id = a.add('text', { rect: [200, 600, 290, 800], text: 'Anchor bolts and post-tensioned-reinforcement by others' }), was = structuredClone(a.get(id));
  await a.turn('ccw');
  ok(sameLook(reads(a.get(id)), reads(was)), 'keeps its shape', a.get(id).rect);
  await a.turn('cw');
  ok(near(a.get(id).rect, was.rect, 0), 'and is back where it was', a.get(id).rect);
}

section('no room to read upright');
{
  const a = await app(await blank(792, 612));
  const wide = a.add('text', { rect: [40, 60, 740, 80], text: LONG }), full = a.add('image', { rect: [0, 0, 792, 612], img: PNG });
  const was = [wide, full].map((id) => JSON.stringify([a.get(id).rect, a.get(id).rot]));
  await a.turn('cw');
  ok(JSON.stringify([a.get(wide).rect, a.get(wide).rot]) === was[0] && JSON.stringify([a.get(full).rect, a.get(full).rot]) === was[1], 'longer than the turned page is wide: turns with the page, whole', a.get(wide));
  await a.turn('ccw');
  ok(JSON.stringify([a.get(wide).rect, a.get(wide).rot]) === was[0], 'and is where it was when the page is turned back');
  const b = await app(await blank());
  const co = b.add('callout', { rect: [500, 1690, 800, 1714.4], pts: [[650, 1640], [650, 1670]], text: 'Close to the top edge' }), old = JSON.stringify([b.get(co).rect, b.get(co).rot]);
  await b.turn('cw');
  ok(!covers(b.get(co).rect, [650, 1640]) && JSON.stringify([b.get(co).rect, b.get(co).rot]) === old, 'a callout that would hide what it points at stays as it was drawn', b.get(co));
}

section('sheets with a turn or a crop of their own');
{
  const a = await app(await blank(1296, 1728, 90, [100, 100, 1000, 1200]));   // x 100 to 1100, y 100 to 1300
  const id = a.add('text', { rect: [1070, 900, 1091.6, 1260], text: SENTENCE }), was = structuredClone(a.get(id));   // typed on the turned sheet
  await a.turn('cw');
  ok(a.page().rotate === 180 && sameLook(reads(a.get(id)), reads(was)) && onPage(a.get(id), [100, 100, 1100, 1300]), 'inside the part of the page that shows', [a.get(id).rect, a.page().view]);
  await a.turn('ccw');
  ok(near(a.get(id).rect, was.rect, 0) && a.get(id).rot === 90, 'and back', a.get(id).rect);
}

section('a file the released app turned (the text turned, its box not)');
{
  const a = await app(await blank(1296, 1728, 90));
  const kinds = ['text', 'stamp', 'callout', 'long', 'picture', 'legend', 'lines', 'said'], ids = {}, shown = {};
  for (const k of kinds) { ids[k] = a.add(TURNED[k][0], { ...TURNED[k][1], rot: 90 }); shown[k] = JSON.stringify([a.get(ids[k]).rect, a.get(ids[k]).rot]); }
  const typed = a.add('text', { rect: [600, 200, 621.6, 560], text: SENTENCE });   // typed after that turn: a proper box
  const b = await app(await a.save());
  ok(kinds.every((k) => JSON.stringify([b.get(ids[k]).rect, b.get(ids[k]).rot]) === shown[k]), 'opens as it was saved');
  await b.turn('ccw');
  for (const k of kinds) ok(b.get(ids[k]).rot === 0 && near(b.get(ids[k]).rect, TURNED[k][1].rect), k + ': turned back, it is as it was first placed', b.get(ids[k]).rect);
  ok(near(reads(b.get(typed)).box, [360, 21.6]), 'the box typed after the turn keeps its shape too', b.get(typed).rect);
}

section('what is read from a file');
{
  const from = [0, 0, 300, 20], to = [40, 40, 60, 340], T = (v, type = 'text') => makeMarkup({ sheet: 'f1:0', type, rect: to, rot: 90, turned: v }).turned;
  ok(JSON.stringify(T({ from, to })) === JSON.stringify({ from, to }), 'the box from before the turn is kept');
  ok([null, 'x', {}, { from }, { from, to: [1, 2, 3] }, { from: [0, 0, NaN, 20], to }, { from: [0, 0, 1e9, 20], to }, { from: [0, 0, 500, 20], to }, { from: [300, 20, 0, 0], to }].every((v) => T(v) === undefined), 'anything else is dropped');
  const m = makeMarkup({ sheet: 'f1:0', type: 'text', rect: to, rot: 90, text: 'x', turned: { from, to } });
  ok(JSON.stringify(reader.fromPrivate(writer.privateData(m, to), { rect: to }, 'f1:0').turned) === JSON.stringify({ from, to }) && !/turned/.test(writer.privateData({ ...m, turned: undefined }, to)), 'saved only when there is one');
}

console.log('\n' + (fail ? 'FAILED' : 'PASSED') + ': ' + pass + ' checks passed' + (fail ? ', ' + fail + ' failed' : ''));
process.exit(fail ? 1 : 0);
