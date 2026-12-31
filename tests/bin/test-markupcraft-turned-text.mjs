#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
// lane: light
/**
 * The words of a markup run along its own box on screen, as the saved PDF writes them: also when the view is turned, or the page
 * under it was (view.js paint). Every kind that carries words is drawn with the real shapes.js and view.js onto a canvas that only
 * notes what it is told, and held against the PDF's own text matrix (pdf-write.js). The notes the app makes itself, from a BCF
 * file, from the client's review and in the Tasks and Notes tabs, read the way their sheet does.
 *   node bin/test-markupcraft-turned-text.mjs [--verbose]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERBOSE = process.argv.includes('--verbose');
const APP = path.join(ROOT, 'public_html/assets/apps/markupcraft/dev');
const imp = (f) => import(pathToFileURL(path.join(APP, f)).href);
(await imp('i18n.js')).init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { Store, makeMarkup } = await imp('model.js'), { shapes, frame } = await imp('shapes.js'), { mul, apply } = await imp('geom.js');
const { View } = await imp('view.js'), { appearanceContent } = await imp('pdf-write.js'), { textWidth } = await imp('font.js');
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);

let pass = 0, fail = 0;
const ok = (c, label, detail) => { if (c) { pass++; if (VERBOSE) console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail).slice(0, 300) : '')); } };
const section = (s) => console.log('\n== ' + s);
const near = (a, b, e) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= e);

const W = 612, H = 792;
/** Sheet to screen, as pdf.js gives it for a page that shows turned by `deg` clockwise. */
const onScreen = (deg) => ({ 0: [1, 0, 0, -1, 0, H], 90: [0, 1, 1, 0, 0, 0], 180: [-1, 0, 0, 1, W, 0], 270: [0, -1, -1, 0, H, W] })[deg];
/** A canvas that notes each line of words: [the words, the matrix they are drawn with]. */
function paper() {
  const said = [], stack = [];
  let T = [1, 0, 0, 1, 0, 0];
  const g = { said, save: () => stack.push(T), restore: () => { T = stack.pop(); }, setTransform: (...m) => { T = m; }, transform: (...m) => { T = mul(T, m); },
    fillText: (s, x, y) => said.push([s, [...T.slice(0, 4), ...apply(T, [x, y])]]) };
  return new Proxy(g, { get: (o, k) => (k in o ? o[k] : () => {}), set: () => true });
}
const view = Object.assign(Object.create(View.prototype), { dark: false, colors: { paper: '#ffffff' } });
function drawn(list, S, z, dpr) { const g = paper(); view.paint(g, list, { S, z, dpr }); return g.said; }
/** The same lines as the PDF has them: their matrices, in the sheet's own axes. */
const written = (list) => [...appearanceContent(list).content.matchAll(/^(\S+ \S+ \S+ \S+ \S+ \S+) Tm/gm)].map((m) => m[1].split(' ').map(Number));

const NOTE = 'Check this beam size before ordering steel and tell the site office';
/** One of each kind that carries words, its box as wide in the reading direction as it would be placed. */
const kinds = (rot) => {
  const side = rot % 180 !== 0, box = (w, h) => (side ? [200, 200, 200 + h, 200 + w] : [200, 200, 200 + w, 200 + h]);
  const mk = (type, f) => makeMarkup({ sheet: 'f:0', type, rot, ...f });
  return {
    text: mk('text', { rect: box(180, 60), text: NOTE }), bold: mk('text', { rect: box(180, 60), text: NOTE, style: { bold: true, italic: true } }),
    stamp: mk('stamp', { rect: box(150, 50), label: 'Approved' }), callout: mk('callout', { rect: box(180, 60), pts: [[100, 100], [180, 180]], text: NOTE }),
    count: mk('count', { pts: [[300, 300], [360, 360]], label: 'Outlets' }), measure: mk('measure', { pts: [[100, 500], [400, 500]] }),
    area: mk('area', { pts: [[100, 100], [400, 100], [400, 400], [100, 400]] }), space: mk('space', { pts: [[100, 100], [400, 100], [400, 400]], label: 'Kitchen' }),
    legend: mk('legend', { rect: box(234, 80) }), punch: mk('rect', { rect: [100, 100, 200, 200], punch: { no: 7 } }),
  };
};
const env = { cal: { mmPerPt: 1, unit: 'm' }, badge: 9, legend: [{ type: 'arrow', color: '#c00000', label: 'Arrow', n: 1 }] };

section('the words run the way the PDF has them, whatever is turned');
for (const rot of [0, 90, 180, 270]) {
  for (const [name, m] of Object.entries(kinds(rot))) {
    const list = shapes(m, env), pdf = written(list), wrong = [];
    ok(pdf.length > 0 && drawn(list, onScreen(0), 1, 1).length === pdf.length, name + ', reading at ' + rot + ': has words, all of them drawn', pdf.length);
    for (const seen of [0, 90, 180, 270]) for (const [z, dpr] of [[1, 1], [2.4, 1.5]]) {
      const S = mul([z, 0, 0, z, 37, -12], onScreen(seen));
      drawn(list, S, z, dpr).forEach(([, T], i) => {
        const p = mul(S, pdf[i]);   // where the PDF's line starts and runs to, seen on this screen
        const run = [T[0] / dpr, T[1] / dpr], start = [T[4] / dpr, T[5] / dpr], upright = T[0] * T[3] - T[1] * T[2] > 0;
        if (!near(run, [p[0] / z, p[1] / z], 1e-5) || !near(start, [p[4], p[5]], 0.01 * z) || !upright) wrong.push([seen, z, run, start, p]);
      });
    }
    ok(!wrong.length, name + ', reading at ' + rot + ': along its box in every view', wrong[0]);
  }
}

section('and stay in their box');
for (const rot of [0, 90, 180, 270]) for (const name of ['text', 'stamp', 'callout']) {
  const m = kinds(rot)[name], list = shapes(m, env), out = [];
  for (const seen of [0, 90, 180, 270]) {
    const S = onScreen(seen), a = apply(S, m.rect.slice(0, 2)), b = apply(S, m.rect.slice(2)), size = list.filter((i) => i.k === 'text').flatMap((i) => i.lines.filter(Boolean).map((s) => textWidth(s, i.size, i.bold, i.face, i.italic)));
    drawn(list, S, 1, 1).forEach(([s, T], i) => {
      for (const p of [[T[4], T[5]], [T[4] + T[0] * size[i], T[5] + T[1] * size[i]]]) if (p[0] < Math.min(a[0], b[0]) - 0.01 || p[0] > Math.max(a[0], b[0]) + 0.01 || p[1] < Math.min(a[1], b[1]) - 0.01 || p[1] > Math.max(a[1], b[1]) + 0.01) out.push([seen, s, p]);
    });
  }
  ok(!out.length, name + ', reading at ' + rot + ': each line starts and ends inside it', out[0]);
}

section('what reads upright is drawn level, as before');
for (const rot of [0, 90, 180, 270]) {
  const S = mul([1.7, 0, 0, 1.7, 5, 9], onScreen(rot)), list = Object.values(kinds(rot)).flatMap((m) => shapes(m, env)), said = drawn(list, S, 1.7, 2);
  ok(said.length > 10 && said.every(([, T]) => near(T.slice(0, 4), [2, 0, 0, 2], 0)), 'a sheet that shows at ' + rot + ' and markups made on it', said.find(([, T]) => !near(T.slice(0, 4), [2, 0, 0, 2], 0)));
}

section('the notes the app makes itself read the way their sheet does');
{
  const none = () => {}, store = new Store(), said = [];
  const sheets = [0, 90, 270].map((rotate, i) => ({ page: { key: 'f:' + i, index: i, title: 'A-10' + i, sheetNo: 'A-10' + i, view: [0, 0, W, H], width: W, height: H, rotate }, file: { name: 'set.pdf' } }));
  const { buildBcf } = await imp('bcf.js'), { mountListExport } = await imp('list-export-ui.js'), { mountClientReview } = await imp('review-ui.js');
  const topics = sheets.map((s, i) => ({ markup: makeMarkup({ sheet: s.page.key, type: 'note', pts: [[100, 100 + i]], comment: 'Topic ' + i }), sheetTitle: s.page.title, fileName: 'set.pdf', value: '', box: [90, 90, 110, 110], png: null }));
  const { bytes } = await buildBcf(topics, { project: 'Test' });
  const ctx = { store, sheets, ui: {}, files: [], filters: {}, author: 'T', curKey: () => 'f:0', sheetByKey: (k) => sheets.find((s) => s.page.key === k), sheetOrder: (m) => sheets.findIndex((s) => s.page.key === m.sheet), styleFor: () => ({}),
    status: (s) => said.push(s), busy: none, ask: async (a, b) => { said.push(b); }, cancelOps: none, commitEdit: none, refreshAll: none };
  await mountListExport(ctx).importBcf({ name: 'in.bcf', arrayBuffer: async () => bytes.slice().buffer });
  const got = store.all();
  ok(got.length === 3 && sheets.every((s) => got.find((m) => m.sheet === s.page.key)?.rot === s.page.rotate), 'BCF topics', [got.map((m) => [m.sheet, m.rot]), said]);

  const st2 = new Store();
  const review = mountClientReview({ el: none, t: (k) => k, dialog: none, status: none, busy: none, files: () => [{ pages: sheets.map((s) => s.page) }], curSheet: () => sheets[0], store: st2, setName: () => 'set', author: () => 'T', win: null });
  await review.pull({ comments: async () => ({ comments: sheets.map((s, i) => ({ id: 'c' + i, sheet: s.page.sheetNo, body: 'Client says ' + i, author: 'Client', at: 1 })) }) }, { id: 'l' });
  const pulled = st2.all();
  ok(pulled.length === 3 && sheets.every((s) => pulled.find((m) => m.sheet === s.page.key)?.rot === s.page.rotate), 'the client\'s comments', pulled.map((m) => [m.sheet, m.rot]));
  const level = (m, rot) => { const words = drawn(shapes({ ...m, punch: { no: 7 } }, env), onScreen(rot), 1, 1); return words.length > 0 && words.every(([, T]) => near(T.slice(0, 4), [1, 0, 0, 1], 0)); };
  ok(level(pulled[1], 90), 'so a punch number on one stands upright');

  // the Tasks and Notes tabs, on a stand-in page: the permit comments, the site progress and the HAZOP nodes from their files, and a decision
  const parts = new Map(), clicks = [], node = () => ({ dataset: {}, append: none, remove: none, replaceChildren: none, setAttribute: none, addEventListener: none, click: none });
  const part = (q) => { if (!parts.has(q)) parts.set(q, node()); return parts.get(q); };
  let picker = null, open = null;
  globalThis.document = { createElement: node };
  const root = { ...node(), append: (n) => { picker = n; }, querySelector: part, querySelectorAll: () => [], addEventListener: (k, f) => clicks.push(f) };
  const st3 = new Store(), press = (act) => { for (const f of clicks) f({ target: { closest: (q) => (q === '[data-act]' ? { dataset: { act } } : null) } }); };
  (await imp('tasks-ui.js')).installActions({ root, store: st3, find: part, status: none, curSheet: () => open, sheetByKey: (k) => sheets.find((s) => s.page.key === k), getAuthor: () => 'T', refresh: none });
  part('[data-hazop-scale]').value = '1';
  const files = {
    'permit-import': 'kind,where,rule,clause,required,found,source,comment,what to do\r\nfail,Stair 1,Riser height,,,,,Too high,Reduce it\r\n',
    'progress-import': JSON.stringify([{ date: '2026-10-01', label: 'Flight 1', pct: 20 }]),
    'hazop-import': JSON.stringify({ format: 'cadcraft-hazop-markers', version: 1, nodes: [{ id: '1', name: 'Feed', box: [10, 10, 60, 40] }] }),
  };
  for (const s of sheets) {
    open = s;
    for (const [act, words] of Object.entries(files)) { press(act); picker.files = [{ text: async () => words }]; await picker.onchange(); }
    part('[data-decision-text]').value = 'Keep the door'; press('decision-save');
    const here = st3.onSheet(s.page.key);
    ok(here.length === 4 && here.every((m) => m.rot === s.page.rotate && level(m, s.page.rotate)), 'permit comment, site progress, HAZOP node and decision, on a sheet that shows at ' + s.page.rotate, here.map((m) => [m.subject, m.rot]));
  }
}

console.log('\n' + (fail ? 'FAILED' : 'PASSED') + ': ' + pass + ' checks passed' + (fail ? ', ' + fail + ' failed' : ''));
process.exit(fail ? 1 : 0);
