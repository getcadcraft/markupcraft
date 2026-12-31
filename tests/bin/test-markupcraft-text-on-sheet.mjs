#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * A text box grows down as it is typed in, so a long text near the bottom edge used to end below the sheet, unseen and unsaid.
 * Once finished it is moved back onto the sheet, or the status line says that part of it is off the sheet; every character is
 * kept, and a text put beside the sheet (the pasteboard) or across an edge on purpose stays there. No browser here: the app's own
 * drawing and text-box modules run on a stand-in page.
 * Run: node bin/test-markupcraft-text-on-sheet.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.join(REPO, 'public_html/assets/apps/markupcraft/dev');
const load = (f) => import(pathToFileURL(path.join(APP, f)).href);
let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const near = (a, b) => Math.abs(a - b) < 0.01;

const doc = { activeElement: null };
globalThis.document = doc;
globalThis.window = { markupcraft: {} };

const i18n = await load('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { t } = i18n;
const { makeMarkup, defaultStyle, Store, clone } = await load('model.js');
const { shapes, placeText } = await load('shapes.js');
const { mountDraw } = await load('draw-ui.js');
const { mountTextEdit } = await load('text-edit-ui.js');

function element() {
  const on = {};
  const node = {
    hidden: true, value: '', style: {}, dataset: {}, classList: { add() {}, remove() {} },
    addEventListener(type, f) { (on[type] ||= []).push(f); },
    fire(type, props = {}) { for (const f of on[type] || []) f({ type, preventDefault() {}, stopPropagation() {}, ...props }); },
    focus() { doc.activeElement = node; }, setSelectionRange() {},
  };
  return node;
}

const PAGE = [0, 0, 792, 612];
function app({ page = PAGE, rot = 0 } = {}) {
  const edit = element(), over = element(), store = new Store(), said = [];
  const ST = { tool: 'text', sel: new Set(), editing: null };
  const view = { page: { key: 'f:0', view: page }, z: 1, seenRotate: rot, toUser: (x, y) => [x, y], toScreen: (q) => q, invalidate() {}, color: (c) => c };
  const none = () => {};
  const shared = { ST, view, store, status: (s) => said.push(s), refreshAll: none, commitNew: (m) => store.change('add', (tx) => tx.add(m)), tlow: (s) => s };
  const text = mountTextEdit({ ...shared, ui: { edit, over }, tabTo: none });
  const draw = mountDraw({
    ...shared, ...text, ui: {}, settings: {}, cmp: {}, curSheet: () => ({ page: view.page }), curKey: () => 'f:0', styleFor: defaultStyle, clampPt: (v, lo, hi) => Math.max(lo, Math.min(hi, v)),
    newMarkup: (type, geom) => makeMarkup({ sheet: 'f:0', type, rot, style: defaultStyle(type), ...geom }),
  });
  const type = (value) => { edit.value = value; edit.fire('input'); };
  const finish = () => { edit.fire('keydown', { key: 'Enter', ctrlKey: true }); return { m: [...store.markups.values()].at(-1), said: said.at(-1) }; };
  return { ST, store, edit, ...text, ...draw, type, finish, said };
}
/** Each line as it is drawn: where it starts, and that its ends are on the page. */
const lines = (m) => placeText(shapes(m).find((x) => x.k === 'text')).lines;
const onPage = (m, page = PAGE) => lines(m).every((l) => l.x >= page[0] && l.x <= page[2] && l.y >= page[1] && l.y <= page[3]);
const inside = (r, page = PAGE) => r[0] >= page[0] - 0.01 && r[1] >= page[1] - 0.01 && r[2] <= page[2] + 0.01 && r[3] <= page[3] + 0.01;

const LONG = 'Check the slab edge against the revised structural drawing before the pour. '.repeat(4).trim();   // about 300 characters

// ---- a click near the bottom edge ----
{
  const a = app();
  a.finishBox([200, 59], null);
  a.type(LONG);
  const grown = a.ST.editing.m.rect[1];
  const { m, said } = a.finish();
  ok(grown < -20, 'the box does grow past the bottom edge as it is typed in', grown);
  ok(inside(m.rect) && onPage(m), 'a long text near the bottom edge ends up on the sheet', m.rect);
  ok(near(m.rect[1], 0) && near(m.rect[0], 200), 'moved up only as far as it has to be, not sideways', m.rect);
  ok(m.text === LONG, 'and holds what was typed');
  ok(said === t('edit.moved'), 'the status line says it was moved', said);
  a.store.undo();
  ok(a.store.markups.size === 0, 'one undo step takes it away');
}

// ---- the sheet turned: the box grows toward another edge ----
for (const [rot, at] of [[90, [740, 300]], [180, [400, 560]], [270, [50, 300]]]) {
  const a = app({ rot });
  a.finishBox(at, null);
  a.type(LONG);
  const { m, said } = a.finish();
  ok(inside(m.rect) && onPage(m) && said === t('edit.moved'), 'turned ' + rot + ': on the sheet too', { rect: m.rect, said });
}

// ---- a page whose corner is not at 0, 0 ----
{
  const page = [100, 200, 892, 812], a = app({ page });
  a.finishBox([300, 230], null);
  a.type(LONG);
  const { m } = a.finish();
  ok(inside(m.rect, page) && near(m.rect[1], 200), 'a page with its corner elsewhere', m.rect);
}

// ---- the right edge: the words count, not the empty end of the box ----
{
  const a = app();
  a.finishBox([700, 400], null);
  a.type(LONG);
  const r = a.finish();
  ok(onPage(r.m) && r.m.rect[0] < 700 && near(r.m.rect[3], 400) && r.said === t('edit.moved'), 'a long text near the right edge is moved left', r.m.rect);
  const b = app();
  b.finishBox([740, 400], null);
  b.type('OK');
  const s = b.finish();
  ok(near(s.m.rect[0], 740) && near(s.m.rect[3], 400) && s.said === '', 'a short text there stays where it was clicked', s);
}

// ---- nothing to do ----
{
  const a = app();
  a.finishBox([200, 400], null);
  a.type(LONG);
  const { m, said } = a.finish();
  ok(near(m.rect[0], 200) && near(m.rect[3], 400) && said === '', 'a text in the middle of the sheet stays where it was clicked', { rect: m.rect, said });
}

// ---- longer than the sheet: kept whole, left in place, and said ----
{
  const a = app(), text = 'word '.repeat(2000).trim();
  a.finishBox([200, 300], null);
  a.type(text);
  const { m, said } = a.finish();
  ok(m.text === text && near(m.rect[3], 300), 'a text longer than the sheet keeps every character and its place', m.rect);
  ok(said === t('edit.off_sheet'), 'and the status line says that part of it is off the sheet', said);
  const b = app(), many = 'a\n'.repeat(150000) + 'end';
  b.finishBox([200, 300], null);
  b.type(many);
  ok(b.finish().m?.text === many, 'a pasted text of very many lines is kept too');
}

// ---- where the person put it on purpose ----
{
  const a = app();
  a.finishBox([820, 100], null);
  a.type(LONG);
  const r = a.finish();
  ok(near(r.m.rect[0], 820) && near(r.m.rect[3], 100) && r.said === '', 'beside the sheet, on the pasteboard, it stays', r);
  const c = app();
  c.finishBox([-60, 300], null);
  c.type(LONG);
  const q = c.finish();
  ok(near(q.m.rect[0], -60) && q.said === t('edit.off_sheet'), 'started beside the sheet but reaching onto it, where the sheet cuts it: it stays, and the status line says so', q);
  const n = app();
  n.store.defaultScope = 'note';
  n.finishBox([200, 59], null);
  n.type(LONG);
  const w = n.finish();
  ok(w.m.scope === 'note' && near(w.m.rect[3], 59) && w.said === '', 'a note is drawn past the edge as well, so it stays where it was typed', w);
  const b = app();
  b.finishBox([200, 40], [420, -30]);
  b.type(LONG);
  const s = b.finish();
  ok(near(s.m.rect[3], 40) && s.said === t('edit.off_sheet'), 'a box drawn across the edge stays, and the status line says so', s);
}

// ---- callouts and dimension notes: up or down, the leader untouched ----
// a dimension note draws "(typed)" after the value: here that takes a second line, so its box is drawn taller than the rect it has
for (const [tool, words] of [['callout', LONG], ['lengthnote', '12 ft 6 in to face of new wall'], ['areanote', '340 sq ft in the walk-in cooler']]) {
  const a = app();
  a.ST.tool = tool;
  a.finishCallout([300, 120], [400, 24]);
  const x = a.ST.editing.m.rect[0];
  a.type(words);
  const { m, said } = a.finish();
  const box = shapes(m).find((q) => q.k === 'text').box;
  ok(inside(box) && near(m.rect[0], x) && m.text === words && said === t('edit.moved'), tool + ': its box is moved up onto the sheet', { rect: m.rect, box, said });
  ok(JSON.stringify(m.pts) === '[[300,120],[400,24]]', tool + ': it still points at the same place', m.pts);
}
{
  const a = app();
  a.ST.tool = 'callout';
  a.finishCallout([640, 300], [740, 300]);
  const x = a.ST.editing.m.rect[0];
  a.type(LONG);
  const { m, said } = a.finish();
  ok(near(m.rect[0], x) && said === t('edit.off_sheet'), 'a callout past the side edge is not slid over what it points at; the status line says so', { rect: m.rect, said });
}

// ---- changing a text that is there ----
{
  const a = app();
  const had = a.store.change('add', (tx) => tx.add(makeMarkup({ sheet: 'f:0', type: 'text', style: defaultStyle('text'), rect: [200, 20, 409, 41.6], text: 'Short' })));
  a.startEdit(a.store.get(had.id));
  a.type(LONG);
  const { m, said } = a.finish();
  ok(inside(m.rect) && m.text === LONG && said === t('edit.moved'), 'a text made longer later is moved up as well', { rect: m.rect, said });
  a.store.undo();
  ok(JSON.stringify(a.store.get(had.id).rect) === JSON.stringify(had.rect) && a.store.get(had.id).text === 'Short', 'one undo step gives back its place and words');
}
{
  // made by an earlier version: already off the sheet
  const a = app();
  const old = a.store.change('add', (tx) => tx.add(makeMarkup({ sheet: 'f:0', type: 'text', style: defaultStyle('text'), rect: [200, -78, 409, 59], text: LONG })));
  const before = JSON.stringify(a.store.get(old.id)), steps = a.store.undoStack.length;
  a.startEdit(a.store.get(old.id));
  const { said } = a.finish();
  ok(JSON.stringify(a.store.get(old.id)) === before && a.store.undoStack.length === steps && said === '', 'an older box off the sheet, opened and closed, is not changed', said);
  a.startEdit(a.store.get(old.id));
  a.type(LONG + ' More.');
  const r = a.finish();
  ok(near(r.m.rect[3], 59) && r.m.text === LONG + ' More.' && r.said === t('edit.off_sheet'), 'changed, it keeps its place and the status line says it is off the sheet', r);
}
{
  // a callout whose box was put right under what it points at
  const a = app();
  const had = a.store.change('add', (tx) => tx.add(makeMarkup({ sheet: 'f:0', type: 'callout', style: defaultStyle('callout'), pts: [[300, 90], [300, 70]], rect: [205, 30, 395, 54.4], text: 'Short' })));
  a.startEdit(a.store.get(had.id));
  a.type(LONG);
  const { m, said } = a.finish();
  ok(near(m.rect[3], 54.4) && m.text === LONG && said === t('edit.off_sheet'), 'a callout is not moved over what it points at; the status line says that part of it is off the sheet', { rect: m.rect, said });
}
{
  // only the empty bottom of a dragged box hangs over the edge: none of the words are off the sheet
  const a = app();
  a.finishBox([200, 80], [420, -30]);
  a.type('OK');
  const { m, said } = a.finish();
  ok(near(m.rect[1], -30) && near(m.rect[3], 80) && said === '', 'a short text in a box drawn across the edge: nothing to say', { rect: m.rect, said });
}
{
  // the editor also opens on a shape, which has no words on the sheet, and on a note
  const a = app();
  const rect = a.store.change('add', (tx) => tx.add(makeMarkup({ sheet: 'f:0', type: 'rect', style: defaultStyle('rect'), rect: [200, -30, 300, 50] })));
  const was = clone(rect.rect);
  a.startEdit(a.store.get(rect.id));
  a.edit.value = 'door';
  a.finish();
  ok(JSON.stringify(a.store.get(rect.id).rect) === JSON.stringify(was), 'a shape is never moved');
  a.placeNote([5, 5]);
  a.edit.value = 'a note';
  const { m } = a.finish();
  ok(m.type === 'note' && m.comment === 'a note' && near(m.pts[0][1], 14), 'a note stays where it was placed', m.pts);
}

ok(!i18n.missing().length, 'every word it says is in the language file', i18n.missing());
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
