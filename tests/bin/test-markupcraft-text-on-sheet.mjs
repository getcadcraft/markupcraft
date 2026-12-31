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
const { makeMarkup, defaultStyle, Store, clone, roughBox } = await load('model.js');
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
  store.offPage = (m) => { const b = roughBox(m); return b[2] < page[0] || b[0] > page[2] || b[3] < page[1] || b[1] > page[3]; };   // the app's own rule: wholly on the pasteboard, it counts as a note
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

// ---- on the pasteboard a text is a note, which never prints: typed longer it does not grow onto the sheet, where it would be a regular markup ----
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const tall = (r) => r[3] - r[1], wide = (r) => r[2] - r[0];
// [where, its turn, the click, the edge of the box that keeps its place]: "down" is the text's own, so turned it is another edge of the sheet that is at risk
for (const [name, rot, at, edge] of [['above the sheet', 0, [200, 640], 1], ['turned 90, left of it', 90, [-30, 200], 2], ['turned 180, below it', 180, [400, -30], 3], ['turned 270, right of it', 270, [822, 500], 0]]) {
  const a = app({ rot });
  a.finishBox(at, null);
  const from = a.ST.editing.m.rect;
  a.type(LONG);
  const grown = a.ST.editing.m, reached = !a.store.offPage({ ...grown });
  const { m, said } = a.finish();
  ok(reached && !a.store.isShared(m) && m.text === LONG, 'a text typed ' + name + ' stays a note', { reached, rect: m.rect });
  ok(m.rect[edge] === from[edge] && near(tall(m.rect), tall(grown.rect)) && near(wide(m.rect), wide(grown.rect)), name + ': its box has the room its words need, away from the sheet', [from, m.rect]);
  ok(lines(m).every((l) => l.x < 0 || l.x > 792 || l.y < 0 || l.y > 612), name + ': no line of it is on the sheet');
  ok(said === t('edit.moved_beside'), name + ': the status line says it was moved', said);
  a.store.undo();
  ok(a.store.markups.size === 0, name + ': one undo step takes it away');
}
for (const [name, rot, at] of [['left', 0, [-240, 500]], ['right', 0, [820, 500]], ['below', 0, [200, -40]], ['above, with room for it,', 0, [200, 900]], ['turned 90, below', 90, [100, -300]], ['turned 90, right', 90, [820, 200]]]) {
  const a = app({ rot });
  a.finishBox(at, null);
  a.type(LONG);
  const grown = a.ST.editing.m.rect, { m, said } = a.finish();
  ok(same(m.rect, grown) && !a.store.isShared(m) && said === '', name + ' of the sheet the box grows down as before', { rect: m.rect, said });
}
{
  // a text that is there, made longer
  const a = app(), put = (geom) => a.store.change('add', (tx) => tx.add(makeMarkup({ sheet: 'f:0', type: 'text', style: defaultStyle('text'), text: 'Short', ...geom })));
  const had = put({ rect: [200, 640, 409, 661.6] }), steps = a.store.undoStack.length;
  a.startEdit(a.store.get(had.id));
  a.type(LONG);
  a.edit.fire('keydown', { key: 'Escape' });
  ok(same(a.store.get(had.id), had) && a.store.undoStack.length === steps, 'Escape gives back the box and the words');
  a.startEdit(a.store.get(had.id));
  a.type(LONG);
  let r = a.finish();
  ok(!a.store.isShared(r.m) && r.m.rect[1] === 640 && tall(r.m.rect) > 100 && r.m.text === LONG && r.said === t('edit.moved_beside'), 'made longer later, it stays a note too', r);
  ok(a.store.undoStack.length === steps + 1, 'one undo step', a.store.undoStack.length - steps);
  a.store.undo();
  ok(same(a.store.get(had.id).rect, had.rect) && a.store.get(had.id).text === 'Short', 'which gives back its place and words');
  a.startEdit(a.store.get(had.id));
  a.type(LONG);
  a.type('Shorter');
  r = a.finish();
  ok(same(r.m.rect, had.rect) && r.m.text === 'Shorter' && r.said === '', 'a long text taken back to a short one before it is finished: the box is as it was', r);
  a.startEdit(a.store.get(had.id));
  a.type(LONG);
  a.type('');
  r = a.finish();
  ok(same(r.m.rect, had.rect) && r.m.text === '', 'and so it is with every word taken away', r);
  // from an older file: a long text in a box of one line
  const old = put({ rect: [200, 640, 409, 661.6], text: LONG }), before = JSON.stringify(old);
  a.startEdit(a.store.get(old.id));
  a.finish();
  ok(JSON.stringify(a.store.get(old.id)) === before, 'opened and closed, an older text keeps its box');
}
{
  // a callout: up only when that does not cover what it points at; with its tip on the sheet it is not beside it
  const a = app(), put = (geom) => a.store.change('add', (tx) => tx.add(makeMarkup({ sheet: 'f:0', type: 'callout', style: defaultStyle('callout'), rect: [205, 640, 395, 664.4], text: 'Short', ...geom })));
  const long = (m) => { a.startEdit(a.store.get(m.id)); a.type(LONG); a.finish(); return { m: a.store.get(m.id), said: a.said.at(-1) }; };
  const free = put({ pts: [[500, 700], [420, 652]] }), under = put({ pts: [[300, 700], [300, 680]] }), tip = put({ pts: [[300, 580], [300, 620]] });
  let r = long(free);
  ok(!a.store.isShared(r.m) && r.m.rect[1] === 640 && same(r.m.pts, free.pts) && r.said === t('edit.moved_beside'), 'a callout on the pasteboard stays a note', r);
  r = long(under);
  ok(!a.store.isShared(r.m) && same(r.m.rect, under.rect) && r.m.text === LONG, 'right under what it points at, it keeps its box and its words, and is still a note', r);
  r = long(tip);
  ok(a.store.isShared(r.m) && near(r.m.rect[3], 664.4) && tall(r.m.rect) > 100, 'a callout that points at the sheet grows down as before', r);
}
{
  // the editor grows a shape as well, but its words are not drawn: it keeps its size rather than move
  const a = app(), rect = a.store.change('add', (tx) => tx.add(makeMarkup({ sheet: 'f:0', type: 'rect', style: defaultStyle('rect'), rect: [200, 640, 300, 660] })));
  a.startEdit(a.store.get(rect.id));
  a.type(LONG);
  const { m } = a.finish();
  ok(same(m.rect, rect.rect) && m.text === LONG && !a.store.isShared(m), 'a shape on the pasteboard is not moved, and does not grow onto the sheet', m.rect);
}
{
  // left alone: what is a note anyway, and a text typed while the notes are hidden
  for (const [name, set] of [['a new note', (s) => { s.defaultScope = 'note'; }], ['a new private note', (s) => { s.defaultScope = 'private'; }], ['a text typed with the notes hidden', (s) => { s.notesShown = false; }]]) {
    const a = app();
    set(a.store);
    a.finishBox([200, 640], null);
    a.type(LONG);
    const grown = a.ST.editing.m.rect, { m } = a.finish();
    ok(same(m.rect, grown), name + ' above the sheet grows down as before', m.rect);
  }
}

ok(!i18n.missing().length, 'every word it says is in the language file', i18n.missing());
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
