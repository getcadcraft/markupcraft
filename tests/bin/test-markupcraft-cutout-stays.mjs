#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * A cut-out whose outline is refused (it crosses the area's edge or itself, lies outside, overlaps another cut-out, or has
 * too few corners) can be drawn again at once: the next outline is a cut-out of the same area, not a new Area. Esc, another
 * tool, another sheet, and the area's own end (Delete, Undo) end it, and no outline is dropped without a word. Backspace takes
 * back corners; neither it nor the Delete key deletes the area the cut-out is for.
 * No browser here: the app's own drawing, pointer, tool, keyboard and undo modules run on a stand-in page with its real
 * markup store, which sends the events in a browser's order.
 * Run: node bin/test-markupcraft-cutout-stays.mjs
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

const i18n = await load('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { t } = i18n;

// ---- the stand-in page ----
function element(tag) {
  const on = {};
  const node = {
    tag, hidden: false, value: '', style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} },
    addEventListener(type, f) { (on[type] ||= []).push(f); },
    fire(type, props = {}) {
      const e = { type, target: node, defaultPrevented: false, preventDefault() { e.defaultPrevented = true; }, stopPropagation() {}, stopImmediatePropagation() { e.stopped = true; }, ...props };
      for (const f of on[type] || []) { if (e.stopped) break; f(e); }
      return e;
    },
    querySelector: () => null, querySelectorAll: () => [], closest: () => null, focus() { document.activeElement = node; },
    matches: (sel) => sel.split(',').map((s) => s.trim()).includes(tag), setPointerCapture() {},
  };
  return node;
}
globalThis.document = Object.assign(element('document'), { activeElement: null });

const { Store, makeMarkup } = await load('model.js');
const { mountTools } = await load('tools-ui.js');
const { mountDraw } = await load('draw-ui.js');
const { mountPointer } = await load('pointer-ui.js');
const { mountClipboard } = await load('clipboard-ui.js');
const { mountKeys } = await load('keys-ui.js');

const KIND = { pen: 'free', line: 'two', rect: 'box', polyline: 'poly', polygon: 'poly', cloud: 'poly', area: 'poly' };
const ROOM = [[100, 100], [400, 100], [400, 400], [100, 400]];
const GOOD = [[150, 150], [250, 150], [250, 250], [150, 250]];
const OVER_THE_EDGE = [[300, 200], [500, 200], [500, 300], [300, 300]];

/** The app with an area on the first of two sheets, selected, and "Add a cut-out" chosen for it. */
async function cutting(holes = []) {
  const win = globalThis.window = Object.assign(element('window'), { markupcraft: {} });
  const over = element('canvas'), root = element('div'), said = [], none = () => {};
  const store = new Store(), ST = { tool: 'select', sel: new Set(), editing: null, pending: null, drag: null, wsSoon: none };
  const sheets = ['f1:0', 'f1:1'].map((key) => ({ page: { key } }));
  let cur = 0;
  const mc = {
    ST, store, settings: {}, cmp: {}, files: [{}], backStack: [], root, over, KIND, KEYS: { q: 'area', p: 'pen' }, DRAW_TOOLS: new Set(Object.keys(KIND)), NEEDS_SCALE: new Set(['area']), TEXT_TYPES: new Set(['text', 'callout']),
    ui: { over, stage: element('div'), canvases: element('div') }, view: { page: {}, z: 1, w: 1000, h: 1000, seenRotate: 0, toUser: (x, y) => [x, y], invalidate: none },
    curSheet: () => sheets[cur], curKey: () => sheets[cur].page.key, envOf: () => ({ cal: null }), pickable: () => store.onSheet(mc.curKey()), tolerance: () => 4,
    status: (s) => said.push(s), styleFor: () => ({ fontSize: 12 }), findAll: () => [], localXY: (e) => [e.clientX, e.clientY], lowFirst: (s) => s, tlow: (type) => t('type.' + type + '.lower'),
    newMarkup: (type, geom) => makeMarkup({ sheet: mc.curKey(), type, author: 'T', ...geom }),
    commitNew: (m) => { const mk = store.change('add', (tx) => tx.add(m)); ST.sel = new Set([mk.id]); return mk; },
  };
  for (const name of ['commitEdit', 'currentPicture', 'renderProps', 'renderNav', 'showArcBar', 'refreshAll', 'refreshSelection', 'refreshToolbar', 'showCoords', 'startEdit', 'openCtxMenu', 'closeMenus']) mc[name] = none;
  Object.assign(mc, mountTools(mc));
  Object.assign(mc, mountDraw(mc));
  Object.assign(mc, mountClipboard(mc));
  mountPointer(mc);
  mountKeys(mc);

  const at = (x, y, more) => ({ pointerType: 'mouse', pointerId: 1, button: 0, detail: 1, clientX: x, clientY: y, ...more });
  const press = (x, y, more) => { over.fire('pointerdown', at(x, y, more)); over.fire('pointerup', at(x, y, more)); };
  const key = (k, more) => win.fire('keydown', { key: k, target: over, ...more });
  const clicks = (pts) => { for (const [x, y] of pts) press(x, y); };
  const a = {
    ST, store, said, key, clicks, press, over, setTool: mc.setTool,
    room: store.change('add', (tx) => tx.add(makeMarkup({ sheet: 'f1:0', type: 'area', author: 'T', pts: ROOM, holes }))).id,
    cut: (id) => mc.startCutout(store.get(id)),
    /** Delete in the toolbar or in Properties. */
    deleteButton: () => mc.deleteSelection(), selectAll: () => key('a', { ctrlKey: true }),
    /** Click the corners and press Enter. */
    outline: (pts) => { clicks(pts); key('Enter'); },
    /** Scroll mode: the page in the middle becomes the open sheet, which drops the selection (nav-ui.js, onActivate). */
    scrollTo: (i) => { cur = i; ST.sel = new Set(); },
    last: () => said[said.length - 1], holes: () => store.get(a.room)?.holes || [], others: () => store.all().filter((m) => m.id !== a.room),
  };
  await a.cut(a.room);
  return a;
}

// ---- refused, then drawn again ----
{
  const a = await cutting();
  ok(a.last() === t('hole.hint') && a.ST.tool === 'area', 'Add a cut-out: the status line says how', a.last());
  const before = structuredClone(a.store.get(a.room)), steps = a.store.undoStack.length;
  a.outline(OVER_THE_EDGE);
  ok(a.last() === t('hole.err.outside'), 'an outline over the edge is refused, and the status line says why', a.last());
  ok(same(a.store.get(a.room), before) && a.store.undoStack.length === steps && a.others().length === 0, 'nothing was added or changed, and there is nothing to undo');
  ok(a.ST.tool === 'area' && a.ST.pending === null && same([...a.ST.sel], [a.room]), 'the tool is still on and the area still selected', a.ST.tool);
  const n = a.said.length;
  a.clicks(GOOD);
  ok(a.said.length === n, 'the reason stays readable while the next outline is drawn', a.said.slice(n));
  a.key('Enter');
  ok(same(a.holes(), [GOOD]) && a.others().length === 0, 'the next outline is the cut-out, not a new area', { holes: a.holes(), others: a.others().length });
  ok(a.ST.tool === 'select' && !a.ST.cutFor && same([...a.ST.sel], [a.room]) && a.store.undoStack.length === steps + 1, 'then it is back to Select, with one step to undo', a.ST.tool);
  await a.setTool('area');
  a.outline([[120, 300], [200, 300], [200, 380]]);
  ok(a.holes().length === 1 && a.others().length === 1, 'an area drawn afterwards is an area', a.others().length);
}

// ---- every reason, and every way to finish ----
const ACROSS = [[150, 150], [250, 250], [250, 150], [150, 250]], AWAY = [[500, 500], [600, 500], [600, 600]], TAKEN = [[300, 300], [380, 300], [380, 380], [300, 380]];
const enter = (a) => a.key('Enter');
const double = (a, [x, y]) => { a.press(x, y, { detail: 2 }); a.over.fire('dblclick', { clientX: x, clientY: y }); };
const right = (a, [x, y]) => a.over.fire('pointerdown', { pointerType: 'mouse', pointerId: 1, button: 2, detail: 0, clientX: x, clientY: y });
for (const [what, pts, why] of [
  ['one corner', GOOD.slice(0, 1), 'points'], ['two corners', GOOD.slice(0, 2), 'points'], ['corners on one line', [[150, 150], [200, 150], [250, 150]], 'points'],
  ['an outline that crosses itself', ACROSS, 'cross'], ['an outline beside the area', AWAY, 'outside'], ['an outline over another cut-out', [[280, 280], [350, 280], [350, 350], [280, 350]], 'overlap'],
]) for (const [how, finish] of [['Enter', enter], ['a double-click', double], ['the right button', right]]) {
  const a = await cutting([TAKEN]);
  for (const time of ['', ', twice running']) {
    a.clicks(pts); finish(a, pts[pts.length - 1]);
    ok(a.last() === t('hole.err.' + why) && same(a.holes(), [TAKEN]) && a.others().length === 0, what + ', finished with ' + how + time + ': refused with its own words', a.last());
  }
  a.clicks(GOOD); finish(a, GOOD[3]);
  ok(same(a.holes(), [TAKEN, GOOD]) && a.others().length === 0 && a.ST.tool === 'select', what + ', ' + how + ': the next outline is the cut-out', { holes: a.holes(), others: a.others().length });
}
ok(['points', 'cross', 'outside', 'overlap'].every((k) => /again/.test(t('hole.err.' + k)) && /Esc cancels/.test(t('hole.err.' + k))), 'each reason says that it can be drawn again, and how to stop');

// ---- what ends it: the next outline is then the tool's own ----
const plainArea = (a, what) => {
  const n = a.others().length, holes = a.holes();
  a.outline(GOOD);
  ok(a.others().length === n + 1 && a.others()[n].type === 'area' && same(a.others()[n].pts, GOOD) && same(a.holes(), holes), what + ': the next outline is a new area', { others: a.others().length, holes: a.holes() });
};
for (const [what, before] of [['after a refusal', (a) => a.outline(OVER_THE_EDGE)], ['before the first corner', () => {}], ['halfway', (a) => a.clicks(GOOD.slice(0, 2))], ['halfway, after a refusal', (a) => { a.outline(AWAY); a.clicks(GOOD.slice(0, 2)); }]]) {
  const a = await cutting();
  before(a);
  a.key('Escape');
  ok(a.last() === t('canceled') && !a.ST.cutFor && a.ST.pending === null, 'Esc ' + what + ' ends the cut-out and says so', a.last());
  plainArea(a, 'Esc ' + what);
  const e = await cutting();
  before(e);
  e.key('Escape'); e.key('Escape'); e.key('Escape');
  ok(e.ST.tool === 'select' && e.ST.sel.size === 0 && e.others().length === 0 && e.holes().length === 0, 'Esc again clears the selection, and then goes back to Select, as ever', e.ST.tool);
}
{
  const q = await cutting();
  q.outline(OVER_THE_EDGE);
  q.key('q');
  plainArea(q, 'the Area tool chosen again after a refusal');

  const p = await cutting();
  p.outline(OVER_THE_EDGE);
  await p.setTool('polygon');
  p.outline(GOOD);
  ok(p.holes().length === 0 && p.others().length === 1 && p.others()[0].type === 'polygon', 'another tool chosen after a refusal draws its own markup', p.others());

  const s = await cutting();
  s.outline(OVER_THE_EDGE);
  await s.setTool('select'); await s.setTool('area');
  plainArea(s, 'Select and then Area');

  const two = await cutting();
  const ward = [[500, 100], [800, 100], [800, 400], [500, 400]], shaft = [[600, 200], [700, 200], [700, 300]];
  const other = two.store.change('add', (tx) => tx.add(makeMarkup({ sheet: 'f1:0', type: 'area', author: 'T', pts: ward }))).id;
  two.outline(shaft);   // refused: outside the first area
  await two.cut(other);
  two.outline(shaft);
  ok(two.holes().length === 0 && same(two.store.get(other).holes, [shaft]), 'Add a cut-out on another area after a refusal: that area gets it', two.store.get(other).holes);
}

// ---- the area goes away: nothing drawn is lost ----
{
  const u = await cutting();
  u.outline(OVER_THE_EDGE);
  u.key('z', { ctrlKey: true });
  ok(!u.store.get(u.room) && !u.ST.cutFor, 'Undo takes the area away and ends the cut-out');
  plainArea(u, 'after that Undo');

  const d = await cutting();
  d.outline(OVER_THE_EDGE);
  d.deleteButton();
  ok(!d.store.get(d.room) && d.last() === t('delete.done', { n: 1 }), 'Delete in the toolbar takes the selected area away', d.last());
  plainArea(d, 'after that Delete');

  const g = await cutting();   // deleted by something else (an assistant's command) while the outline is being drawn
  g.clicks(GOOD);
  g.store.change('delete', (tx) => tx.remove(g.room));
  g.key('Enter');
  ok(g.others().length === 1 && g.others()[0].type === 'area' && same(g.others()[0].pts, GOOD), 'the area deleted while the outline is drawn: the outline is kept, as an area', g.others());

  const e = await cutting();
  e.outline(OVER_THE_EDGE);
  e.deleteButton(); e.key('Escape');
  ok(e.ST.tool === 'select', 'Delete, then Esc: back to Select, with nothing left to cancel', e.ST.tool);
}

// ---- Backspace and the Delete key: corners can be taken back, the area stays ----
for (const k of ['Backspace', 'Delete']) {
  for (const [what, before] of [['before the first corner', () => {}], ['after a refusal', (a) => a.outline(OVER_THE_EDGE)], ['once every corner is taken back', (a) => { a.clicks(GOOD.slice(0, 2)); a.key('Backspace'); a.key('Backspace'); }]]) {
    const a = await cutting([TAKEN]);
    before(a);
    const room = structuredClone(a.store.get(a.room)), steps = a.store.undoStack.length;
    ok(a.ST.pending === null && a.key(k).defaultPrevented, k + ' ' + what + ': no corner is left, and the key goes no further');
    a.key(k);
    ok(same(a.store.get(a.room), room) && a.store.undoStack.length === steps && same([...a.ST.sel], [a.room]), k + ' ' + what + ': the area stays as it is, and selected', a.last());
    ok(a.last() === t('hole.hint'), k + ' ' + what + ': the status line says how to go on, and how to stop', a.last());
    a.outline(GOOD);
    ok(same(a.holes(), [TAKEN, GOOD]) && a.others().length === 0, k + ' ' + what + ': the next outline is the cut-out', { holes: a.holes(), others: a.others().length });
  }
  const half = await cutting();
  half.clicks(GOOD.slice(0, 2));
  half.key(k);
  ok(half.ST.pending?.pts.length === (k === 'Delete' ? 3 : 2) && !!half.store.get(half.room), k + ' with two corners placed: ' + (k === 'Delete' ? 'both stay' : 'the last one is taken back') + ', and the area stays', half.ST.pending);

  // with no cut-out being drawn the keys delete the selection, as ever
  const off = await cutting();
  off.key('Escape'); off.key(k);
  ok(!off.store.get(off.room) && off.last() === t('delete.done', { n: 1 }), k + ' after Esc deletes the selected area', off.last());
  const done = await cutting();
  done.outline(GOOD); done.key(k);
  ok(!done.store.get(done.room) && done.last() === t('delete.done', { n: 1 }), k + ' once the cut-out is added deletes the selected area', done.last());
  const other = await cutting();
  other.store.change('add', (tx) => tx.add(makeMarkup({ sheet: 'f1:0', type: 'line', author: 'T', pts: AWAY.slice(0, 2) })));
  other.selectAll(); other.key(k);
  ok(other.store.all().length === 0 && other.last() === t('delete.done', { n: 2 }), k + ' after Select all deletes what was selected', other.last());
}

// ---- Scroll mode: another page of the column becomes the open sheet without a command ----
{
  const a = await cutting();
  a.outline(OVER_THE_EDGE);
  a.scrollTo(1);
  a.outline(GOOD);   // the same place on the sheet as the room on the first sheet
  ok(a.holes().length === 0 && a.others().length === 1 && a.others()[0].type === 'area' && a.others()[0].sheet === 'f1:1', 'an outline on another sheet is an area there; the area on the first sheet is not touched', { holes: a.holes(), others: a.others() });
  a.scrollTo(0);
  plainArea(a, 'back on the first sheet after that');

  const c = await cutting();
  c.scrollTo(1);
  c.outline(GOOD);
  ok(c.holes().length === 0 && c.others().length === 1 && c.others()[0].sheet === 'f1:1', 'the same when nothing was refused before: no cut-out appears in an area out of sight', { holes: c.holes(), others: c.others().length });

  const b = await cutting();
  b.outline(OVER_THE_EDGE);
  b.scrollTo(1); b.scrollTo(0);
  b.outline(GOOD);
  ok(same(b.holes(), [GOOD]) && b.others().length === 0, 'the view scrolled over another sheet and back, with nothing drawn there: still the cut-out', b.holes());
}

// ---- an Area that is refused is as it was ----
{
  const a = await cutting();
  a.key('Escape');
  a.outline([[150, 150], [200, 150], [250, 150]]);
  ok(a.last() === t('poly.flat') && a.others().length === 0, 'Area, corners on one line: its own words', a.last());
  a.outline(GOOD.slice(0, 2));
  ok(a.last() === t('poly.need', { type: t('type.area.lower'), n: 3 }) && a.others().length === 0, 'Area, two corners: its own words', a.last());
  plainArea(a, 'after both');
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
