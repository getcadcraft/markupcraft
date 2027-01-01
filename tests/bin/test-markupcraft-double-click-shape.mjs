#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * Double-clicking a markup with Select (or pressing Enter on it). A line, an arrow, a measurement or any other markup made of points
 * has no box to type in: that raised an error and left the markup hidden. It opens Properties now, as a stamp does. Words typed
 * into a shape are not drawn, so the shape keeps its size; a text box and a callout grow with theirs as before.
 * No browser here: the app's own pointer, keyboard, drawing and text-box modules run on a stand-in page.
 * Run: node bin/test-markupcraft-double-click-shape.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.join(REPO, 'public_html/assets/apps/markupcraft/dev');
const load = (f) => import(pathToFileURL(path.join(APP, f)).href);
let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function element() {
  const on = {};
  const node = {
    hidden: true, value: '', style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} },
    addEventListener(type, f) { (on[type] ||= []).push(f); },
    fire(type, props = {}) { for (const f of on[type] || []) f({ type, target: {}, preventDefault() {}, stopPropagation() {}, stopImmediatePropagation() {}, ...props }); },
    focus() { doc.activeElement = node; }, setSelectionRange() {}, setPointerCapture() {}, querySelector: () => null,
  };
  return node;
}
const doc = { activeElement: null };
globalThis.document = doc;
globalThis.window = Object.assign(element(), { markupcraft: {} });

const i18n = await load('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { makeMarkup, defaultStyle, Store, TYPES } = await load('model.js');
const { mountDraw } = await load('draw-ui.js');
const { mountTextEdit } = await load('text-edit-ui.js');
const { mountPointer } = await load('pointer-ui.js');
const { mountKeys } = await load('keys-ui.js');

/** The app with Select chosen and one markup on the sheet. */
function app(geom) {
  globalThis.window = Object.assign(element(), { markupcraft: {} });
  const edit = element(), over = element(), store = new Store(), tabs = [], none = () => {};
  const ST = { tool: 'select', sel: new Set(), editing: null, pending: null, drag: null };
  const view = { page: { key: 'f:0', view: [0, 0, 792, 612] }, z: 1, seenRotate: 0, hidden: null, toUser: (x, y) => [x, y], toScreen: (q) => q, invalidate() {}, color: (c) => c };
  const ctx = {
    ST, view, store, cmp: {}, settings: {}, ui: { edit, over, stage: element(), drop: element() }, root: element(), over, TEXT_TYPES: new Set(['text', 'callout']), tlow: (s) => s,
    envOf: () => ({ cal: null }), pickable: () => store.everyOn('f:0'), tolerance: () => 4, localXY: (e) => [e.clientX, e.clientY], curSheet: () => ({ page: view.page }), curKey: () => 'f:0', styleFor: defaultStyle,
    tabTo: (k) => tabs.push(k), commitNew: (m) => store.change('add', (tx) => tx.add(m)), newMarkup: (type, g) => makeMarkup({ sheet: 'f:0', type, style: defaultStyle(type), ...g }),
    baseUi: { cancel: none }, status: none, refreshAll: none, refreshSelection: none, setTool: none, updateCursor: none, showCoords: none, lineUpClick: none, openCtxMenu: none, closeMenus: none, finishPoly: none, hover: none, backStack: [],
  };
  Object.assign(ctx, mountTextEdit(ctx));
  Object.assign(ctx, mountDraw(ctx));
  mountPointer(ctx);
  mountKeys(ctx);
  const id = store.change('add', (tx) => tx.add(makeMarkup({ sheet: 'f:0', style: defaultStyle(geom.type), ...geom }))).id;
  const at = (x, y) => ({ pointerType: 'mouse', pointerId: 1, button: 0, detail: 0, clientX: x, clientY: y });
  const press = (x, y) => { over.fire('pointerdown', at(x, y)); over.fire('pointerup', at(x, y)); };
  return {
    ST, view, edit, tabs, store, press, steps: () => store.undoStack.length, get m() { return store.get(id); },
    /** What a browser sends for a double-click: two presses, then dblclick. */
    double(x, y) { press(x, y); press(x, y); over.fire('dblclick', at(x, y)); },
    enter() { press(...this.on); globalThis.window.fire('keydown', { key: 'Enter' }); },
    type(value) { edit.value = value; edit.fire('input'); },
    finish: () => edit.fire('keydown', { key: 'Enter', ctrlKey: true }), esc: () => edit.fire('keydown', { key: 'Escape' }),
  };
}
const tries = (f) => { try { f(); return ''; } catch (e) { return String(e?.message || e); } };

// ---- markups with points and no box: Properties, where their comment (and a measurement's own words) are ----
const LINE = [[100, 100], [300, 100]], CORNERS = [[100, 100], [300, 100], [300, 300], [100, 300]];
const POINTS = {
  line: LINE, arrow: LINE, measure: LINE, pen: LINE, highlight: LINE, arc: [[100, 100], [200, 140], [300, 100]], angle: [[100, 100], [300, 100], [300, 300]],
  polyline: CORNERS, polygon: CORNERS, cloud: CORNERS, area: CORNERS, space: CORNERS, count: [[100, 100], [300, 100]],
};
for (const [type, pts] of Object.entries(POINTS)) {
  for (const how of ['a double-click', 'Enter']) {
    const a = app({ type, pts, text: type === 'measure' ? '3.2 m' : '' }), was = JSON.stringify(a.m), steps = a.steps();
    a.on = pts[0];
    const err = tries(() => (how === 'Enter' ? a.enter() : a.double(...pts[0])));
    ok(!err, type + ', ' + how + ': no error', err);
    ok(a.ST.sel.has(a.m.id) && same(a.tabs, ['props']), type + ', ' + how + ': it is selected and Properties opens', a.tabs);
    ok(!a.ST.editing && a.edit.hidden && !a.view.hidden, type + ', ' + how + ': nothing to type in is left open, and it stays in sight', { editing: !!a.ST.editing, field: !a.edit.hidden, hidden: [...(a.view.hidden || [])] });
    a.press(600, 500);
    ok(JSON.stringify(a.m) === was && a.steps() === steps, type + ', ' + how + ': it is not changed');
  }
}
{
  const a = app({ type: 'stamp', rect: [100, 100, 300, 200], label: 'Approved' });
  a.double(100, 150);
  ok(same(a.tabs, ['props']) && !a.ST.editing, 'a stamp opens Properties as before', a.tabs);
}

// ---- shapes: the words are kept, the size is not touched ----
const PICTURE = 'data:image/png;base64,iVBORw0KGgo=';
const LONG = 'Check the slab edge against the revised structural drawing before the pour. '.repeat(4).trim();
for (const type of ['rect', 'ellipse', 'cloudrect', 'legend', 'image']) {
  const more = type === 'image' ? { img: PICTURE } : {};
  const box = [100, 100, 200, 130], on = type === 'ellipse' ? [150, 130] : [100, 115];
  for (const rot of [0, 90, 180, 270]) {
    const a = app({ type, rect: box, rot, ...more, style: { ...defaultStyle(type), fill: '#ffffff' } }), steps = a.steps();
    a.double(...on);
    a.type(LONG);
    ok(a.ST.editing?.m.id === a.m.id && a.ST.editing.m.rect.some((v, i) => v !== box[i]), type + ' turned ' + rot + ': the field being typed in still grows, so the words stay in sight', a.ST.editing?.m.rect);
    a.finish();
    ok(same(a.m.rect, box), type + ' turned ' + rot + ': it keeps its size', a.m.rect);
    ok(a.m.text === LONG && a.steps() === steps + 1, type + ' turned ' + rot + ': the words are kept, in one undo step', { text: a.m.text, steps: a.steps() - steps });
    a.double(...on);
    ok(a.edit.value === LONG, type + ' turned ' + rot + ': and are there to change', a.edit.value);
    a.finish();
    ok(a.steps() === steps + 1, type + ' turned ' + rot + ': looked at only, nothing is changed');
  }
  const a = app({ type, rect: box, ...more, style: { ...defaultStyle(type), fill: '#ffffff' } }), was = JSON.stringify(a.m), steps = a.steps();
  a.double(...on); a.type(LONG); a.type(''); a.finish();
  ok(JSON.stringify(a.m) === was && a.steps() === steps, type + ': typed and taken out again, nothing is changed', a.m.rect);
  a.double(...on); a.type(LONG); a.esc();
  ok(JSON.stringify(a.m) === was && a.steps() === steps, type + ': Esc changes nothing', a.m.rect);
  // someone else in the same Live session (or an assistant) resizes it meanwhile
  a.double(...on); a.type('door');
  a.store.change('resize', (tx) => tx.update(a.m.id, { rect: [100, 100, 260, 180] }));
  a.finish();
  ok(same(a.m.rect, [100, 100, 260, 180]) && a.m.text === 'door', type + ': a new size it was given meanwhile stays', a.m);
}

// ---- text boxes, callouts and notes: as before ----
for (const [type, more] of [['text', {}], ['callout', { pts: [[400, 300], [300, 290]] }]]) {
  const box = [100, 270, 200, 300], a = app({ type, rect: box, text: 'Short', ...more }), steps = a.steps();
  a.double(110, 290);
  ok(a.edit.value === 'Short' && !a.tabs.length, type + ': its words open on the sheet', { value: a.edit.value, tabs: a.tabs });
  a.type(LONG); a.finish();
  ok(a.m.text === LONG && a.m.rect[1] < 200 && a.m.rect[3] === 300 && a.m.rect[0] === 100 && a.m.rect[2] === 200, type + ': the box grows down with its words', a.m.rect);
  a.store.undo();
  ok(a.steps() === steps && same(a.m.rect, box) && a.m.text === 'Short', type + ': one undo step gives back both', a.m.rect);
}
{
  const a = app({ type: 'note', pts: [[100, 300]], comment: 'Look' });
  a.double(105, 295);
  ok(a.edit.value === 'Look' && !a.tabs.length, 'a note opens its words on the sheet', { value: a.edit.value, tabs: a.tabs });
  a.type('Look here'); a.finish();
  ok(a.m.comment === 'Look here' && same(a.m.pts, [[100, 300]]), 'and keeps them', a.m.comment);
}

// a new kind of markup has to be thought about here as well
const tried = [...Object.keys(POINTS), 'stamp', 'rect', 'ellipse', 'cloudrect', 'legend', 'image', 'text', 'callout', 'note'];
ok(same(Object.keys(TYPES).filter((k) => !tried.includes(k)), ['foreign']), 'every kind is tried, but a read-only comment', Object.keys(TYPES).filter((k) => !tried.includes(k)));

ok(!i18n.missing().length, 'every word it says is in the language file', i18n.missing());
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
