#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * What the measuring and drawing tools refuse, and how they say it. An Area whose corners are all on one line holds no
 * area, and a Highlight press with no stroke cannot be seen (a highlighter's ends are square), so neither is added. The
 * tools that share the code (Polygon, Polyline, Free cloud, a space, a cut-out, the Pen's dot) are as they were, what is
 * already in a file still opens, and the line that says a shape needs more points reads right for every tool.
 * No browser here: the app's pointer and drawing modules run on a stand-in page that sends the events in a browser's order.
 * Run: node bin/test-markupcraft-draw-checks.mjs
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
const tlow = (type) => t('type.' + type + '.lower');

// ---- what a file already holds still opens: an area with no area and a highlighter spot, as the released app saved them ----
{
  const model = await load('model.js'), shapesM = await load('shapes.js'), writer = await load('pdf-write.js'), reader = await load('pdf-read.js');
  const BOX = [0, 0, 1, 1];
  const round = (m) => reader.fromPrivate(writer.privateData(m, BOX), { rect: BOX }, 'G:0');
  const flat = round(model.makeMarkup({ sheet: 'G:0', type: 'area', pts: [[100, 300], [220, 300], [340, 300]] }));
  ok(flat?.type === 'area' && JSON.stringify(flat.pts) === '[[100,300],[220,300],[340,300]]', 'an area with no area that a file holds is read back as it was', flat?.pts);
  const words = shapesM.shapes(flat, { cal: null }).filter((i) => i.k === 'text').flatMap((i) => i.lines);
  ok(words.length === 2 && /^0 sq pt/.test(words[0]), 'and still draws, with its value', words);
  const spot = round(model.makeMarkup({ sheet: 'G:0', type: 'highlight', pts: [[50, 50], [50.01, 50]] }));
  ok(spot?.type === 'highlight' && JSON.stringify(spot.pts) === '[[50,50],[50.01,50]]', 'a highlighter spot that a file holds is read back as it was', spot?.pts);
}

// ---- the stand-in page ----
const doc = { activeElement: null };
globalThis.document = doc;
globalThis.window = { markupcraft: {} };

function element(tag) {
  const on = {};
  const node = {
    tag, hidden: false, value: '', style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} },
    addEventListener(type, f) { (on[type] ||= []).push(f); },
    fire(type, props = {}) {
      const e = { type, defaultPrevented: false, preventDefault() { e.defaultPrevented = true; }, stopPropagation() {}, stopImmediatePropagation() { e.stopped = true; }, ...props };
      for (const f of on[type] || []) { if (e.stopped) break; f(e); }
      return e;
    },
    focus() { doc.activeElement = node; },
    matches: (sel) => sel.split(',').map((s) => s.trim()).includes(tag),
    setSelectionRange() {}, setPointerCapture() {},
  };
  return node;
}

const { mountPointer } = await load('pointer-ui.js');
const { mountDraw } = await load('draw-ui.js');
const { mountArcDraw } = await load('arc-draw-ui.js');

const KIND = { pen: 'free', highlight: 'free', polyline: 'poly', polygon: 'poly', cloud: 'poly', area: 'poly', angle: 'three' };
const SQUARE = [[100, 100], [400, 100], [400, 400], [100, 400]];

/** The app with one tool chosen; z is the zoom (screen pixels to a sheet point). */
function app(tool, z = 1) {
  const over = element('canvas'), added = [], said = [], spaces = [], changes = [];
  const ST = { tool, sel: new Set(), editing: null, pending: null, drag: null };
  const view = { page: {}, z, seenRotate: 0, toUser: (x, y) => [x / z, y / z], invalidate() {} };
  const store = { get: (id) => (id === 'A1' ? { id: 'A1', type: 'area', pts: SQUARE, holes: [] } : null), change: (label) => { changes.push(label); }, calibrations: new Map() };
  const none = () => {};
  const shared = {
    ST, view, store, cmp: {}, ui: {}, settings: {}, envOf: () => ({ cal: null }), pickable: () => [], tolerance: () => 4, status: (s) => said.push(s), setTool: none, updateCursor: none,
    refreshAll: none, refreshSelection: none, saveSettings: none, curSheet: () => ({}), curKey: () => store.get('A1').sheet, styleFor: () => ({ fontSize: 12 }), KIND, TEXT_TYPES: new Set(['text', 'callout']), tlow,
    newMarkup: (type, geom) => ({ type, ...geom }), commitNew: (m) => { added.push(m); return m; }, finishSpace: (pts) => spaces.push(pts),
  };
  const draw = mountDraw(shared);
  const arc = mountArcDraw(shared);
  mountPointer({ ...shared, ...draw, ...arc, showCoords: none, startEdit: none, commitEdit: none, lineUpClick: none, over, localXY: (e) => [e.clientX, e.clientY], root: element('div'), openCtxMenu: none, closeMenus: none });

  // what a browser sends: a press and a release for a click; two of those and then dblclick for a double-click
  const at = (x, y, more = {}) => ({ pointerType: 'mouse', pointerId: 1, button: 0, detail: 0, clientX: x, clientY: y, ...more });
  const click = (x, y, more) => { over.fire('pointerdown', at(x, y, more)); over.fire('pointerup', at(x, y, more)); };
  const dbl = (x, y, more) => { click(x, y, more); click(x, y, more); over.fire('dblclick', at(x, y, more)); };
  const tap = (x, y) => { over.fire('pointerdown', at(x, y, { pointerType: 'touch' })); over.fire('pointerup', at(x, y, { pointerType: 'touch' })); };
  /** Press at the first point, move through the others, let go at the last. */
  const stroke = (pts, more) => {
    over.fire('pointerdown', at(pts[0][0], pts[0][1], more));
    for (const p of pts.slice(1)) over.fire('pointermove', at(p[0], p[1], more));
    over.fire('pointerup', at(pts[pts.length - 1][0], pts[pts.length - 1][1], more));
  };
  return { ST, over, added, said, spaces, changes, draw, click, dbl, tap, stroke, last: () => said[said.length - 1] };
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---- Area: corners all on one line hold no area ----
{
  const a = app('area');
  a.click(100, 300); a.click(220, 300); a.dbl(340, 300);
  ok(a.added.length === 0 && a.ST.pending === null, 'Area, three corners on a level line: no markup is added', a.added);
  ok(a.last() === t('poly.flat') && t('poly.flat') !== 'poly.flat', 'and the status line says why', a.last());
  a.click(100, 100); a.click(400, 100); a.dbl(250, 300);
  ok(a.added.length === 1 && a.added[0].type === 'area' && same(a.added[0].pts, [[100, 100], [400, 100], [250, 300]]), 'the next area, drawn round a region, is added as drawn', a.added);

  const back = app('area');
  back.click(100, 300); back.click(340, 300); back.click(220, 300); back.dbl(280, 300);
  ok(back.added.length === 0 && back.last() === t('poly.flat'), 'there and back along one line is no area either', back.added);

  const slant = app('area');   // Shift keeps each side at 45 degrees: the corners are on one line but for the last digits of the arithmetic
  slant.click(100, 100); slant.click(200, 206, { shiftKey: true }); slant.click(320, 310, { shiftKey: true }); slant.draw.finishPoly();
  ok(slant.added.length === 0 && slant.last() === t('poly.flat'), 'three corners on a slanted line (Shift): no markup is added', slant.added);

  const enter = app('area');
  enter.click(100, 300); enter.click(220, 300); enter.click(340, 300); enter.draw.finishPoly();   // what Enter does
  ok(enter.added.length === 0 && enter.last() === t('poly.flat'), 'finishing with Enter is refused the same way', enter.added);

  const right = app('area');
  right.click(100, 300); right.click(220, 300); right.click(340, 300); right.over.fire('pointerdown', { pointerType: 'mouse', pointerId: 1, button: 2, detail: 0, clientX: 400, clientY: 300 });
  ok(right.added.length === 0 && right.last() === t('poly.flat'), 'and so is finishing with a right-click', right.added);

  const touch = app('area');
  touch.tap(100, 300); touch.tap(220, 300); touch.tap(340, 300); touch.tap(340, 300);   // the last two make a double-tap
  ok(touch.added.length === 0 && touch.last() === t('poly.flat'), 'and with a double-tap', touch.added);

  const thin = app('area');
  thin.click(100, 300); thin.click(220, 300); thin.dbl(340, 301);
  ok(thin.added.length === 1 && same(thin.added[0].pts, [[100, 300], [220, 300], [340, 301]]), 'a thin area (one corner a point off the line) is an area: added as drawn', thin.added);

  const deep = app('area', 16);   // zoomed in sixteen times: one screen pixel is 1/16 of a sheet point
  deep.click(1600, 4800); deep.click(3520, 4800); deep.dbl(5440, 4801);
  ok(deep.added.length === 1 && same(deep.added[0].pts, [[100, 300], [220, 300], [340, 300.0625]]), 'also when the corner is one screen pixel off the line, zoomed in', deep.added);

  const two = app('area');
  two.click(100, 300); two.dbl(220, 300);
  ok(two.added.length === 0 && two.last() === t('poly.need', { type: tlow('area'), n: 3 }), 'two corners: still told that it needs three', two.last());
}

// ---- the tools that share the code are as they were ----
for (const tool of ['polygon', 'cloud', 'polyline']) {
  const a = app(tool);
  a.click(100, 300); a.click(220, 300); a.dbl(340, 300);
  ok(a.added.length === 1 && a.added[0].type === tool && same(a.added[0].pts, [[100, 300], [220, 300], [340, 300]]), tool + ': points on one line are kept as drawn', a.added);
}
{
  const sp = app('polygon');
  sp.ST.spaceDraw = true;
  sp.click(100, 300); sp.click(220, 300); sp.dbl(340, 300);
  ok(sp.added.length === 0 && sp.spaces.length === 1 && same(sp.spaces[0], [[100, 300], [220, 300], [340, 300]]), 'a space: its own code is handed the corners, as before', sp.spaces);

  const cut = app('area');
  cut.ST.cutFor = 'A1';
  cut.click(150, 200); cut.click(250, 200); cut.dbl(350, 200);
  ok(cut.changes.length === 0 && cut.added.length === 0 && cut.last() === t('hole.err.points'), 'a cut-out with no area: refused with the cut-out\'s own words, as before', cut.last());
}

// ---- Highlight: a press with no stroke adds nothing; the Pen's press is still a dot ----
{
  const drag = (type) => t('box.drag', { type: tlow(type) });
  const h = app('highlight');
  h.click(200, 200);
  ok(h.added.length === 0, 'Highlight, a click without dragging: no markup is added', h.added);
  ok(h.last() === drag('highlight'), 'and the status line says to drag', h.last());
  h.stroke([[200, 200], [201, 200]]);
  ok(h.added.length === 0 && h.last() === drag('highlight'), 'a press that slips by one pixel is no stroke either', h.added);
  h.stroke([[200, 200], [220, 201], [240, 199], [260, 200]]);
  ok(h.added.length === 1 && h.added[0].type === 'highlight' && same(h.added[0].pts[0], [200, 200]) && same(h.added[0].pts[h.added[0].pts.length - 1], [260, 200]), 'a stroke is added from where it began to where it ended', h.added);

  const short = app('highlight');
  short.stroke([[200, 200], [203, 200]]);
  ok(short.added.length === 1 && same(short.added[0].pts, [[200, 200], [203, 200]]), 'a short stroke (three pixels) is a stroke: added as drawn', short.added);

  const loop = app('highlight');   // round a word and back to where it began: the ends meet, the stroke is real
  loop.stroke([...Array(25)].map((_, i) => [200 + 30 - 30 * Math.cos(i / 24 * 2 * Math.PI), 200 + 30 * Math.sin(i / 24 * 2 * Math.PI)]));
  ok(loop.added.length === 1 && loop.added[0].pts.length > 6, 'a stroke that ends where it began is added', loop.added[0]?.pts.length);

  const straight = app('highlight');
  straight.stroke([[200, 200], [230, 204], [260, 207]], { shiftKey: true });
  ok(straight.added.length === 1 && same(straight.added[0].pts, [[200, 200], [260, 207]]), 'Shift: one straight stroke, as before', straight.added);

  const near = app('highlight', 8);   // zoomed in: the hand moved four pixels, which is half a sheet point
  near.stroke([[800, 800], [804, 800]]);
  ok(near.added.length === 1 && same(near.added[0].pts, [[100, 100], [100.5, 100]]), 'zoomed in, a stroke of a few pixels is still a stroke', near.added);
  const far = app('highlight', 0.25);   // zoomed out: a slip of one pixel is four sheet points, and still a click
  far.stroke([[200, 200], [201, 200]]);
  ok(far.added.length === 0, 'zoomed out, a press that slips by one pixel is still no stroke', far.added);

  const p = app('pen');
  p.click(200, 200);
  ok(p.added.length === 1 && p.added[0].type === 'pen' && same(p.added[0].pts, [[200, 200], [200.01, 200]]) && p.said.length === 0, 'Pen, a click without dragging: a dot, as before', p.added);
  p.stroke([[200, 200], [220, 201], [240, 199], [260, 200]]);
  ok(p.added.length === 2 && same(p.added[1].pts[0], [200, 200]), 'and a pen stroke is added', p.added.length);
}

// ---- the words: "needs at least n points" reads right whatever the tool is called ----
{
  const need = (type, n) => t('poly.need', { type: tlow(type), n });
  const lines = [['polyline', 2], ['polygon', 3], ['cloud', 3], ['area', 3], ['arc', 3], ['angle', 3], ['space', 3]].map(([type, n]) => need(type, n));
  ok(lines.every((s) => !/\ba [aeiou]/i.test(s)), 'no "a" before a name that starts with a vowel', lines.filter((s) => /\ba [aeiou]/i.test(s)));
  ok(lines.every((s, i) => s.includes(String(i ? 3 : 2)) && /^[A-Z].*\.$/.test(s)), 'each is a sentence with the number of points in it', lines);
  const an = app('angle');
  an.click(300, 300); an.click(300, 300); an.click(300, 300);
  ok(an.added.length === 0 && an.last() === need('angle', 3), 'Angle, the same spot three times: refused with that line', an.last());
  an.click(100, 300); an.click(300, 300); an.click(300, 100);
  ok(an.added.length === 1 && an.added[0].type === 'angle', 'and a real angle is added', an.added);
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
