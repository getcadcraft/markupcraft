#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * A long text stays on the sheet however it gets there. Typed on the sheet it did (test-markupcraft-text-on-sheet.mjs); typed in
 * the Text field of Properties, or added by an assistant's command, it ran past the edge, where it is cut off in the saved and
 * printed file, and nothing said so. No browser here: the app's own Properties, assistant and text-box modules run on a stand-in page.
 * Run: node bin/test-markupcraft-text-fields.mjs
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
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// ---- a stand-in page: what Properties and the text box touch, no more ----
class Node {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.kids = []; this.on = {}; this.dataset = {}; this.style = {}; this.classList = { add() {}, remove() {} }; this.ownerDocument = doc; }
  setAttribute(k, v) { this[k] = v; }
  append(...cs) { this.kids.push(...cs); }
  replaceChildren(...cs) { this.kids = cs; }
  contains() { return false; }
  querySelectorAll() { return []; }
  all() { return this.kids.filter((c) => c instanceof Node).flatMap((c) => [c, ...c.all()]); }
  addEventListener(type, f) { (this.on[type] ||= []).push(f); }
  fire(type, props = {}) { for (const f of this.on[type] || []) f({ type, target: this, preventDefault() {}, stopPropagation() {}, ...props }); }
  focus() { doc.activeElement = this; }
  setSelectionRange() {}
}
const doc = globalThis.document = { activeElement: null, createElement: (tag) => new Node(tag), addEventListener() {} };
globalThis.window = { markupcraft: {} };

const i18n = await load('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { t } = i18n;
const { makeMarkup, defaultStyle, roughBox, Store } = await load('model.js');
const { shapes, placeText } = await load('shapes.js');
const { mountProps } = await load('props-ui.js');
const { mountTextEdit } = await load('text-edit-ui.js');
const { installAgents } = await load('agents.js');
const { getHost } = await load('host.js');

const PAGE = [0, 0, 792, 612];
/** The lines as they are drawn: that each one starts on the page and stands on it. */
const onPage = (m, page = PAGE) => placeText(shapes(m).find((x) => x.k === 'text')).lines.every((l) => l.x >= page[0] && l.x <= page[2] && l.y >= page[1] && l.y <= page[3]);
const inside = (r, page = PAGE) => r[0] >= page[0] - 0.01 && r[1] >= page[1] - 0.01 && r[2] <= page[2] + 0.01 && r[3] <= page[3] + 0.01;
const LONG = 'Check the slab edge against the revised structural drawing before the pour. '.repeat(4).trim();   // about 300 characters

// ================ the Text field in Properties ================
function app({ page = PAGE, shown = 'f:0' } = {}) {
  const store = new Store(), said = [], none = () => null, ui = { props: new Node('div'), propsH: new Node('h2'), edit: new Node('textarea'), over: new Node('canvas') };
  const ST = { tool: 'select', sel: new Set(), sheets: [], author: 'Ana', editing: null, notesUi: { scopeControl: none } };
  const sheets = [{ page: { key: 'f:0', view: page, title: 'A-101' } }, { page: { key: 'f:1', view: [0, 0, 300, 300], title: 'A-102' } }];
  const at = (key) => sheets.find((s) => s.page.key === key) || null;
  const status = (s) => said.push(s), refreshAll = none, words = (s) => s;
  store.offPage = (m) => { const v = at(m.sheet).page.view, b = roughBox(m); return b[2] < v[0] || b[0] > v[2] || b[3] < v[1] || b[1] > v[3]; };   // the app's own rule: wholly on the pasteboard, it counts as a note
  let n = 0;
  const { renderProps } = mountProps({
    ST, ui, store, status, refreshAll, settings: {}, curSheet: () => at(shown), curKey: () => shown, sheetByKey: at, envOf: () => ({ cal: null }), sheetList: () => [],
    layerSelect: () => new Node('select'), hasSpaces: () => false, field: (label, input) => [label, input], fid: () => 'f' + (++n), baseUi: { intoPage: () => false },
    styleControls: () => [], threadSection: none, tname: words, tlow: words, stname: words, pstname: words, TEXT_TYPES: new Set(['text', 'callout']), DRAW_TOOLS: new Set(),
  });
  const view = { page: at(shown).page, z: 1, seenRotate: 0, toUser: (x, y) => [x, y], toScreen: (q) => q, invalidate() {}, color: (c) => c };
  const { startEdit } = mountTextEdit({ ST, ui, store, view, status, refreshAll, commitNew: none, tabTo: none, tlow: words });
  const add = (type, geom) => store.change('add', (tx) => tx.add(makeMarkup({ sheet: 'f:0', type, style: defaultStyle(type), ...geom })));
  /** The panel's own field under a label, for the markup selected. */
  const box = (m, label) => {
    ST.sel = new Set([m.id]);
    renderProps();
    const all = ui.props.all(), id = all.find((e) => e.tagName === 'LABEL' && e.kids[0] === label)?.for;
    return all.find((e) => e.tagName === 'TEXTAREA' && e.id === id);
  };
  const fill = (el, value) => { el.value = value; el.fire('change'); };
  const type = (m, value) => { fill(box(m, t('props.text')), value); return { m: store.get(m.id), said: said.at(-1) }; };
  const onSheet = (m, value) => { startEdit(store.get(m.id)); ui.edit.value = value; ui.edit.fire('input'); ui.edit.fire('keydown', { key: 'Enter', ctrlKey: true }); return { m: store.get(m.id), said: said.at(-1) }; };
  return { store, said, add, box, fill, type, onSheet };
}

// ---- near an edge: grown, back on the sheet, said, one undo step; the same place as when it is typed on the sheet ----
const NEAR = [
  ['a text box', 'text', { rect: [200, 20, 409, 41.6] }, PAGE],
  ['a callout', 'callout', { rect: [400, 12, 600, 36.4], pts: [[300, 120], [400, 24]] }, PAGE],
  ['on a sheet turned 90', 'text', { rot: 90, rect: [740, 300, 761.6, 509] }, PAGE],
  ['on a sheet turned 180', 'text', { rot: 180, rect: [191, 560, 400, 581.6] }, PAGE],
  ['on a sheet turned 270', 'text', { rot: 270, rect: [28.4, 91, 50, 300] }, PAGE],
  ['on a page with its corner elsewhere', 'text', { rect: [300, 208.4, 509, 230] }, [100, 200, 892, 812]],
];
for (const [name, kind, geom, page] of NEAR) {
  const a = app({ page }), had = a.add(kind, { ...geom, text: 'Short' }), steps = a.store.undoStack.length;
  const { m, said } = a.type(had, LONG);
  ok(m.text === LONG && inside(m.rect, page) && onPage(m, page), name + ': a long text typed in Properties ends up on the sheet', m.rect);
  ok(said === t('edit.moved'), name + ': the status line says it was moved', said);
  ok(same(m.pts, had.pts), name + ': what it points at is left alone', m.pts);
  const b = app({ page }), twin = b.add(kind, { ...geom, text: 'Short' });
  ok(same(m.rect, b.onSheet(twin, LONG).m.rect), name + ': the box is where typing the same on the sheet puts it', [m.rect, b.store.get(twin.id).rect]);
  ok(a.store.undoStack.length === steps + 1, name + ': one undo step', a.store.undoStack.length - steps);
  a.store.undo();
  ok(same(a.store.get(had.id).rect, had.rect) && a.store.get(had.id).text === 'Short', name + ': undo gives back its place and words');
}

// ---- where nothing has to move ----
{
  const a = app(), had = a.add('text', { rect: [200, 380, 409, 401.6], text: 'Short' });
  let r = a.type(had, LONG);
  ok(near(r.m.rect[3], 401.6) && near(r.m.rect[0], 200) && near(r.m.rect[2], 409) && r.m.rect[1] < 330 && r.said === '', 'in the middle of the sheet the box grows down and stays where it is', r);
  const tall = r.m.rect;
  r = a.type(had, 'Short again');
  ok(same(r.m.rect, tall) && r.m.text === 'Short again', 'fewer words: the box is not made smaller', r.m.rect);
  const small = a.add('text', { rect: [200, 20, 409, 41.6], text: 'Short' });
  r = a.type(small, 'OK');
  ok(same(r.m.rect, small.rect) && r.said === '', 'a short text near the edge: the box is not touched', r);
  r = a.type(small, '');
  ok(same(r.m.rect, small.rect) && r.m.text === '', 'nor when the words are taken away', r);
  r = a.type(small, 'OK\n\n\n\n\n');
  ok(same(r.m.rect, small.rect) && r.m.text === 'OK\n\n\n\n\n', 'nor for empty lines at the end, which are kept', r);
}

// ---- Enter after the last word: the empty line is kept, and is not taken for words that hang over the edge ----
{
  const a = app(), had = a.add('text', { rect: [200, 20, 409, 41.6], text: 'Short' }), first = a.type(had, LONG + '\n');
  ok(first.m.text === LONG + '\n' && inside(first.m.rect) && first.said === t('edit.moved'), 'a long text that ends with Enter is moved back onto the sheet', first);
  const { m, said } = a.type(had, LONG + '\nAnd check the slope of the ramp.');
  ok(inside(m.rect) && onPage(m) && said === t('edit.moved'), 'and so it is when one more line is typed after that', { rect: m.rect, said });
}

// ---- longer than the sheet: kept whole, left in place, and said ----
{
  const a = app(), had = a.add('text', { rect: [200, 280, 409, 301.6], text: 'Short' }), text = 'word '.repeat(2000).trim();
  const { m, said } = a.type(had, text);
  ok(m.text === text && near(m.rect[3], 301.6) && said === t('edit.off_sheet'), 'a text longer than the sheet keeps every character and its place, and the status line says that part of it is off the sheet', { rect: m.rect, said });
}

// ---- where the person put it on purpose ----
for (const [name, geom, says] of [
  ['beside the sheet', { rect: [820, 80, 1029, 101.6] }, ''],
  ['across the bottom edge', { rect: [200, -30, 420, 40] }, t('edit.off_sheet')],
  ['a note', { rect: [200, 20, 409, 41.6], scope: 'note' }, ''],
  ['a private note', { rect: [200, 20, 409, 41.6], scope: 'private' }, ''],
]) {
  const a = app(), had = a.add('text', { ...geom, text: 'Short' }), { m, said } = a.type(had, LONG);
  ok(near(m.rect[3], had.rect[3]) && near(m.rect[0], had.rect[0]) && m.text === LONG && said === says, name + ': it stays there', { rect: m.rect, said });
}
{
  // above the sheet the box would grow onto it; there the text would stop being a note, and would be printed
  const a = app(), had = a.add('text', { rect: [200, 640, 409, 661.6], text: 'Short' }), { m, said } = a.type(had, LONG);
  ok(!a.store.isShared(had) && !a.store.isShared(m) && m.text === LONG && m.rect[1] === 640 && m.rect[3] > 740 && said === t('edit.moved_beside'), 'a text on the pasteboard above the sheet stays a note, however long it gets: its box grows up', { rect: m.rect, said });
  a.store.undo();
  ok(same(a.store.get(had.id).rect, had.rect) && a.store.get(had.id).text === 'Short', 'undo gives back its place and words');
  ok(same(a.onSheet(had, LONG).m.rect, m.rect), 'the box is where typing the same on the sheet puts it', a.store.get(had.id).rect);
  const up = a.add('text', { rect: [200, 900, 409, 921.6], text: 'Short' }), r = a.type(up, LONG);
  ok(!a.store.isShared(r.m) && near(r.m.rect[3], 921.6) && r.m.rect[1] < 850 && r.said === '', 'with room for it there, its box grows', r);
}
{
  const a = app(), had = a.add('callout', { pts: [[300, 90], [300, 70]], rect: [205, 30, 395, 54.4], text: 'Short' });
  const { m, said } = a.type(had, LONG);
  ok(near(m.rect[3], 54.4) && said === t('edit.off_sheet'), 'a callout is not moved over what it points at', { rect: m.rect, said });
}

// ---- only new words move a box ----
{
  // made by an earlier version: a long text in a box of one line, most of it below the sheet
  const a = app(), had = a.add('text', { rect: [200, 20, 409, 41.6], text: LONG });
  a.fill(a.box(had, t('props.comment')), 'Seen');
  ok(same(a.store.get(had.id).rect, had.rect) && a.store.get(had.id).comment === 'Seen', 'an older text off the sheet is not moved by a comment', a.store.get(had.id).rect);
  const { m, said } = a.type(had, LONG + ' More.');
  ok(near(m.rect[3], 41.6) && m.text === LONG + ' More.' && said === t('edit.off_sheet'), 'made longer, it keeps its place and the status line says it is off the sheet', { rect: m.rect, said });
}
{
  // moved by somebody else (Live) after the panel was drawn: it is not put back
  const a = app(), had = a.add('text', { rect: [200, 380, 409, 401.6], text: 'Short' }), field = a.box(had, t('props.text'));
  a.store.change('move', (tx) => tx.update(had.id, { rect: [100, 480, 309, 501.6] }));
  a.fill(field, 'Shorter');
  ok(same(a.store.get(had.id).rect, [100, 480, 309, 501.6]) && a.store.get(had.id).text === 'Shorter', 'a box that was moved meanwhile stays where it was moved', a.store.get(had.id).rect);
}
{
  // a markup selected in the list can be on another sheet than the one shown: its own sheet counts
  const a = app({ shown: 'f:1' }), had = a.add('text', { rect: [500, 500, 709, 521.6], text: 'Short' }), { m, said } = a.type(had, LONG);
  ok(near(m.rect[3], 521.6) && near(m.rect[0], 500) && said === '', 'a text on another sheet is held to its own sheet, not the one shown', { rect: m.rect, said });
}

// ================ an assistant's markup_add ================
const C = getHost({ app: 'markupcraft' }).control, tools = {};
C.tool = (d) => { tools[d.name] = d; return () => {}; };
C.configure = () => C;
async function assistant(args, { page = PAGE, scope } = {}) {
  const store = new Store();
  store.defaultScope = scope;
  installAgents({ store, author: () => 'Ana', styleFor: defaultStyle, measureOf: () => '', current: () => 'f:0', sheets: () => [{ key: 'f:0', title: 'A-101', width: page[2] - page[0], height: page[3] - page[1], view: page, file: 'p.pdf' }] });
  const out = await tools.markup_add.run({ type: 'text', units: 'pt', text: LONG, ...args }, { client: 'Helper' });
  return { store, out, m: store.get(out.id) };
}
for (const [name, args, page] of [
  ['in points', { rect: [200, 20, 409, 41.6] }, PAGE],
  ['in fractions of the sheet', { units: 'fraction', rect: [0.25, 0.02, 0.5, 0.06] }, PAGE],
  ['given from the other corner', { rect: [409, 41.6, 200, 20] }, PAGE],
  ['on a page with its corner elsewhere', { units: 'fraction', rect: [0.25, 0.02, 0.5, 0.06] }, [100, 200, 892, 812]],
]) {
  const { store, out, m } = await assistant(args, { page });
  ok(m.text === LONG && onPage(m, page) && inside(m.rect, page), 'an assistant\'s long text near the bottom edge, ' + name + ', ends up on the sheet', m.rect);
  ok(out.id === m.id && out.type === 'text' && out.sheet === 'A-101' && out.undo === 'Assistant: add text' && /moved/.test(out.notes?.join(' ')), 'it is told what it made, and that it was moved, ' + name, out);
  ok(store.undoStack.length === 1 && store.undoStack[0].label === out.undo, 'one undo step, ' + name);
  store.undo();
  ok(store.markups.size === 0, 'which takes it away, ' + name);
}
for (const [name, args, opts, says] of [
  ['a short text near the edge', { rect: [200, 20, 409, 41.6], text: 'OK' }, {}, null],
  ['a long text in the middle of the sheet', { rect: [200, 380, 409, 401.6] }, {}, null],
  ['a short text near the edge with empty lines after it', { rect: [200, 5, 409, 30], text: 'OK\n\n\n' }, {}, null],
  ['a rect beside the sheet, on the pasteboard', { rect: [820, 20, 1029, 41.6] }, {}, null],
  ['a rect across the edge', { rect: [200, -30, 420, 40] }, {}, /off the sheet/],
  ['a text longer than the sheet', { rect: [200, 280, 409, 301.6], text: 'word '.repeat(800).trim() }, {}, /off the sheet/],
  ['new markups are notes', { rect: [200, 20, 409, 41.6] }, { scope: 'note' }, null],
  ['a rectangle with words in its thread', { type: 'rect', rect: [200, -30, 409, 41.6] }, {}, null],
]) {
  const { out, m } = await assistant(args, opts);
  ok(same(m.rect, args.rect) && m.text === (args.text || LONG), name + ': the rect stays as the assistant gave it', m.rect);
  ok(says ? says.test(out.notes?.join(' ')) : !('notes' in out), name + (says ? ': it is told that part of the text is off the sheet' : ': nothing to say'), out);
}

ok(!i18n.missing().length, 'every word it says is in the language file', i18n.missing());
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
