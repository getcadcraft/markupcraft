#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * Compare tab, Compare two sets: "List the changes" is about the two files chosen in the lists (Old set, New set). It used to
 * take the first and the last open file whatever the lists said, so a newer file opened first had added and removed the wrong
 * way round. And it names the sheets only the old set has: those were left out. No browser here: the real compare-ui.js and
 * tasks-ui.js, joined the way markupcraft.js joins them, on a stand-in page; the button is pressed and its list read.
 *
 *   node bin/test-markupcraft-chosen-files.mjs [--verbose]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERBOSE = process.argv.includes('--verbose');
const APP = path.join(ROOT, 'public_html/assets/apps/markupcraft/dev');
const imp = (f) => import(pathToFileURL(path.join(APP, f)).href);
let pass = 0, fail = 0;
const ok = (c, label, detail) => { if (c) { pass++; if (VERBOSE) console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail) : '')); } };
const section = (s) => console.log('\n== ' + s);
const turn = (ms = 10) => new Promise((res) => setTimeout(res, ms));

// ---- a stand-in page: what these two modules touch, no more ----
class Node {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.attrs = {}; this.dataset = {}; this.kids = []; this.on = {}; this.hidden = false; this.selected = false; }
  setAttribute(k, v) { this.attrs[k] = v; }
  append(...cs) { this.kids.push(...cs); }
  replaceChildren(...cs) { this.kids = cs; }
  get textContent() { return this.kids.map((c) => (c instanceof Node ? c.textContent : c)).join(''); }
  set textContent(v) { this.kids = [String(v)]; }
  get options() { return this.kids; }
  /** A drop-down list shows its first line when none was picked. */
  get value() { return this.tagName === 'SELECT' ? (this.kids.find((o) => o.selected) || this.kids[0])?.value ?? '' : this.attrs.value; }
  set value(v) { for (const o of this.kids) o.selected = o.value === v; }
  addEventListener(type, fn) { (this.on[type] ||= []).push(fn); }
  closest() { return this.dataset.act ? this : null; }
  querySelector(sel) { return parts[sel] || null; }
  querySelectorAll() { return []; }
}
const button = (act) => { const b = new Node('button'); b.dataset.act = act; return b; };
const parts = { '[data-set-old]': new Node('select'), '[data-set-new]': new Node('select'), '[data-set-status]': new Node('p'), '[data-set-results]': new Node('ol'), '[data-act="set-cloud"]': button('set-cloud'),
  '[data-task-list]': new Node('ol'), '[data-changes-box]': new Node('div'), '[data-changes-text]': new Node('pre') };
const root = new Node('div'), oldList = parts['[data-set-old]'], newList = parts['[data-set-new]'], listText = parts['[data-changes-text]'];
globalThis.document = { createElement: (tag) => new Node(tag) };
globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0);
let copied = '';
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText: async (s) => { copied = s; } } } });

const i18n = await imp('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { Store } = await imp('model.js');
const { mountCompare } = await imp('compare-ui.js');
const { installActions } = await imp('tasks-ui.js');

// ---- the app: open files, their sheets, and the two modules ----
const files = [], sheets = [], store = new Store(), saved = [];
const sheetByKey = (k) => sheets.find((s) => s.page.key === k) || null;
const compare = mountCompare({
  $: (s) => root.querySelector(s), files, sheets, store, sheetByKey, sheetLabel: (s) => s.page.sheetNo || s.page.title,
  sheetFacts: (s) => ({ key: s.page.key, no: s.page.sheetNo, file: files.indexOf(s.file), page: s.page.index }),
});
// which function markupcraft.js gives to the button, and which to the assistant
const main = fs.readFileSync(path.join(APP, 'markupcraft.js'), 'utf8');
const given = (call) => /\bchanges: (\w+)/.exec(main.slice(main.indexOf(call)))?.[1];
installActions({ root, store, find: (s) => root.querySelector(s), status() {}, dl: (data, name) => saved.push({ data, name }), changes: compare[given('= installActions({')] });
const assistant = compare[given('installAgents({')];

const WALL = [60, 60, 460, 60], DOOR = [600, 450, 680, 450], STAIR = [600, 80, 720, 80];
let seq = 0;
/** One sheet A-101 with these lines and words; its words can be read once `ready`. */
function open(name, lines, words, ready = null) {
  const id = 'f' + (++seq), key = id + ':0';
  const text = { items: words.map((str) => ({ str, transform: [1, 0, 0, 1, 600, 500] })) };
  const f = { id, name, doc: { getPage: async () => ({ getTextContent: async () => { await ready; return text; } }) } };
  files.push(f);
  sheets.push({ file: f, page: { key, index: 0, sheetNo: 'A-101', title: 'Floor plan', view: [0, 0, 792, 612] } });
  compare.segCache.set(key, lines);
  return f;
}
/** One file of several sheets, each [number, title, lines]. */
function openSet(name, rows) {
  const f = open(name, [WALL], ['PLAN']);
  sheets.pop();
  rows.forEach(([sheetNo, title, lines = [WALL]], index) => { const key = f.id + ':' + index; sheets.push({ file: f, page: { key, index, sheetNo, title, view: [0, 0, 792, 612] } }); compare.segCache.set(key, lines); });
  return f;
}
const shown = compare.renderSetSelects;   // what markupcraft.js does once the files of one Open are in
function closeSet() { files.length = 0; sheets.length = 0; compare.segCache.clear(); shown(); }
const names = () => [oldList, newList].map((l) => l.options.find((o) => o.value === l.value)?.textContent);
const choose = (fo, fn) => { oldList.value = fo.id; newList.value = fn.id; };
const press = (act) => { for (const fn of root.on.click) fn({ target: button(act) }); };
/** Press the button and wait for its list (or its answer). */
const list = async () => {
  press('changes-list');
  for (let i = 0; i < 500 && listText.textContent === i18n.t('changes.busy'); i++) await turn();
  return listText.textContent;
};

section('two files, the newer one opened first');
const B = open('Plan rev B.pdf', [WALL, DOOR], ['PLAN', 'NEWDOOR']), A = open('Plan rev A.pdf', [WALL], ['PLAN']);
shown();
choose(A, B);
let text = await list();
ok(/Lines added/.test(text) && /Words added .*NEWDOOR/.test(text) && !/removed/.test(text), 'what the newer file has more is listed as added', text);
ok(text.startsWith('Old set: Plan rev A.pdf\nNew set: Plan rev B.pdf\n1 of 1 matched sheets changed.'), 'the list says which file was the old one and which the new one', text);
press('changes-copy');
ok(copied === text, 'the copied list says it too', copied);
press('changes-csv');
ok(saved.length === 1 && /drawing added/.test(saved[0].data) && /words added/.test(saved[0].data) && !/removed/.test(saved[0].data), 'the CSV is about the same two files', saved[0]);
choose(B, A);
text = await list();
ok(/Lines removed/.test(text) && /Words removed .*NEWDOOR/.test(text) && !/added/.test(text), 'the lists the other way round give the list the other way round', text);

section('three files');
const C = open('Plan rev C.pdf', [WALL, STAIR], ['PLAN', 'STAIR']);
shown();
ok(names().join() === 'Plan rev B.pdf,Plan rev A.pdf', 'opening one more leaves the files that were chosen', names());
choose(A, B);
text = await list();
ok(/NEWDOOR/.test(text) && !/STAIR/.test(text) && /^Old set: Plan rev A\.pdf\nNew set: Plan rev B\.pdf\n/.test(text), 'the first two: nothing of the third', text);
choose(A, C);
text = await list();
ok(/Words added .*STAIR/.test(text) && !/NEWDOOR/.test(text), 'the last two: nothing of the first', text);

section('the same file in both lists');
choose(A, A);
text = await list();
ok(text === i18n.t('setcmp.need'), 'the button asks for two files, as Compare the sets does', text);
copied = ''; press('changes-copy'); press('changes-csv');
ok(copied === '' && saved.length === 1, 'and there is no list to copy or save', copied);

section('pressed again before the first list is ready');
let release;
const slow = open('Plan rev D.pdf', [WALL], ['PLAN', 'SLOW'], new Promise((res) => { release = res; }));
shown();
choose(A, slow); press('changes-list');
choose(A, C);
text = await list();
ok(/STAIR/.test(text), 'the second list is there at once', text);
release(); await turn(200);
ok(listText.textContent === text, 'and the first one, ready later, does not take its place', listText.textContent);

section('the assistant');
let r = await assistant({});
ok(r.old === 'Plan rev B.pdf' && r.new === 'Plan rev D.pdf', 'no name given: the first and the last opened, whatever the lists say', [r.old, r.new]);
r = await assistant({ old: 'rev a', new: 'rev b' });
ok(r.old === 'Plan rev A.pdf' && r.new === 'Plan rev B.pdf' && r.text.startsWith('1 of 1 matched sheets changed.') && /NEWDOOR/.test(r.text), 'parts of names: those two files', r);

section('the set closed');
const before = listText.textContent;
closeSet();
ok(listText.textContent === before && /^Old set: Plan rev A\.pdf\nNew set: Plan rev C\.pdf\n/.test(before), 'the last list stays and says whose it is', listText.textContent);
ok(await list() === i18n.t('setcmp.need'), 'a new one needs open files', listText.textContent);

section('files opened one after the other');
open('Plan rev A.pdf', [WALL], ['PLAN']); shown();
ok(names().join() === 'Plan rev A.pdf,Plan rev A.pdf', 'one file is in both lists', names());
open('Plan rev B.pdf', [WALL, DOOR], ['PLAN', 'NEWDOOR']); shown();
ok(names().join() === 'Plan rev A.pdf,Plan rev B.pdf', 'with the second one, New set is that one', names());
text = await list();
ok(/Words added .*NEWDOOR/.test(text), 'so the list needs no choosing for two files opened in order', text);

section('two files of the same name');
closeSet();
const first = open('Plan.pdf', [WALL], ['PLAN']), second = open('Plan.pdf', [WALL, DOOR], ['PLAN', 'NEWDOOR']);
shown();
ok(names().join() === 'Plan.pdf (1),Plan.pdf (2)', 'the lists number them', names());
choose(second, first);
text = await list();
ok(text.startsWith('Old set: Plan.pdf (2)\nNew set: Plan.pdf (1)\n') && /Words removed .*NEWDOOR/.test(text), 'the file chosen is taken, not its name', text);

/** The list for these two files, without its first two lines (the names of the files). */
const listOf = async (olds, news) => {
  closeSet();
  const fo = openSet('Old.pdf', olds), fn = openSet('New.pdf', news);
  shown(); choose(fo, fn);
  return (await list()).split('\n').slice(2);
};
const GONE = ': This sheet is not in the new revision.', NEW = ': New sheet in this revision.';

section('a sheet only the old set has');
let rows = await listOf([['A-101', 'Floor plan'], ['A-102', 'Sections'], ['A-103', 'Details'], ['S-201', 'Framing']], [['a101', 'Floor plan', [WALL, DOOR]], ['A-103', 'Details'], ['A-104', 'Schedules']]);
ok(rows[0] === '1 of 2 matched sheets changed; 1 new; 2 dropped.', 'the count says how many were dropped', rows);
ok(rows[1] === 'A-104 Schedules' + NEW && rows[2] === 'A-102 Sections' + GONE && rows[3] === 'S-201 Framing' + GONE && /^a101 Floor plan: 1 area/.test(rows[4]), 'each is named, in the order of the old set: after the new sheets, before the changed ones', rows);
press('changes-csv');
const csv = saved.at(-1).data;
ok(/A-102,sheet removed,/.test(csv) && /S-201,sheet removed,/.test(csv) && !/A-103/.test(csv), 'the CSV has a row for each', csv);
r = await assistant({ old: 'old', new: 'new' });
ok(r.totals.removedSheets === 2 && r.text === rows.join('\n'), 'the assistant gets the same list', r.text);
r = await assistant({ old: 'old', new: 'new', sheet: 's-201' });
ok(r.text === '0 of 0 matched sheets changed; 1 dropped.\nS-201 Framing' + GONE, 'asked about one sheet, it hears that this one was dropped', r.text);
r = await assistant({ old: 'old', new: 'new', sheet: 'A-103' });
ok(r.text === '0 of 1 matched sheets changed.', 'and nothing of the dropped ones when it asked about another', r.text);
rows = await listOf([['A-101', 'Floor plan'], ['A-102', 'Sections']], [['A-102', 'Sections'], ['A-101', 'Floor plan']]);
ok(rows.join() === '0 of 2 matched sheets changed.', 'the same sheets in another order: none dropped', rows);

section('two sheets of one number');
const TWICE = [['A-101', 'Floor plan'], ['A-101', 'Floor plan, part 2']];
rows = await listOf(TWICE, TWICE);
ok(!/dropped/.test(rows[0]) && !rows.join().includes(GONE), 'both sets have two: none dropped', rows);
rows = await listOf(TWICE, TWICE.slice(0, 1));
ok(rows.join('\n') === '0 of 1 matched sheets changed; 1 dropped.\nA-101 Floor plan, part 2' + GONE, 'the new set has one: the other was dropped', rows);
rows = await listOf(TWICE, [['A-102', 'Sections']]);
ok(rows[0] === '0 of 0 matched sheets changed; 1 new; 2 dropped.', 'the new set has none: both were dropped', rows);

section('sheets without a number');
const scan = (name, n) => Array.from({ length: n }, (_, i) => ['', name + ' — page ' + (i + 1)]);
rows = await listOf(scan('Old', 3), scan('New', 3));
ok(rows.join() === '0 of 3 matched sheets changed.', 'scans of the same length are paired by page order: none dropped', rows);
rows = await listOf([['A-101', 'Floor plan'], ['A-102', 'Sections']], scan('New', 2));
ok(rows.join() === '0 of 2 matched sheets changed.', 'nor when only the new one is a scan', rows);
rows = await listOf(scan('Old', 3), scan('New', 2));
ok(rows[0] === '0 of 0 matched sheets changed; 2 new; 3 dropped.' && rows[3] === 'Old — page 1' + GONE, 'of another length nothing can be paired: every sheet is listed, by its title', rows);

console.log(`\n${pass} checks passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
