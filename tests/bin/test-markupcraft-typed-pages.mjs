#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * The pages a person types in MarkupCraft's Pages menu, without a browser: the real pages-ui.js runs Delete pages… and
 * Extract pages… with a stand-in for its dialog (a text is typed, the OK button pressed) and for the PDF library, which
 * writes down the pages it is told to take out or to copy. A range with an end left open ("2-", "-1") never deletes, and
 * what is typed takes the place of the page number the box opens with. A dash with spaces round it ("2 -4") joins its two
 * numbers in every box that takes pages: those two, Print (print-ui.js) and Replace pages (replace-ui.js).
 *
 *   node bin/test-markupcraft-typed-pages.mjs [--verbose]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERBOSE = process.argv.includes('--verbose');
const APP = path.join(ROOT, 'public_html/assets/apps/markupcraft/dev');

// ---- a stand-in DOM: what the boxes touch, no more ----
class Node {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.attrs = {}; this.dataset = {}; this.children = []; this.on = {}; }
  setAttribute(k, v) { this.attrs[k] = v; if (k === 'value') this.value = v; }
  append(...nodes) { this.children.push(...nodes); }
  addEventListener(type, fn) { (this.on[type] ||= []).push(fn); }
  fire(type) { for (const fn of this.on[type] || []) fn(); }
  find(cls) { for (const n of this.children) { const hit = n.className === cls ? n : n.find?.(cls); if (hit) return hit; } return null; }
  querySelector() { return { value: 'pages' }; }   // Print's choices: “Pages of this file” is the one picked
  focus() { this.marked = [0, 0]; this.fire('focus'); }   // as in a browser: the caret stands in front of the number filled in
  select() { this.marked = [0, this.value.length]; }
  type(text) { const [a, b] = this.marked; this.value = this.value.slice(0, a) + text + this.value.slice(b); }
}
globalThis.document = { createElement: (tag) => new Node(tag) };
globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0);
globalThis.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };   // no thumbnail is ever drawn

const imp = (f) => import(pathToFileURL(path.join(APP, f)).href);
const i18n = await imp('i18n.js');
const EN = JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8'));
i18n.init({ locale: 'en', strings: EN });
const { t } = i18n;
const { mountPages } = await imp('pages-ui.js');
const { mountPrint } = await imp('print-ui.js');
const { askReplace } = await imp('replace-ui.js');

let pass = 0, fail = 0;
const ok = (c, label, detail) => { if (c) { pass++; if (VERBOSE) console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail) : '')); } };
const section = (s) => console.log('\n== ' + s);

// ---- the app: one file of seven pages without markups, page 1 open ----
const N = 7;
const file = { id: 'f1', name: 'plan.pdf', pages: Array.from({ length: N }, (_, i) => ({ key: 'f1:' + i, index: i, title: 'A-' + (i + 1), rotate: 0 })) };
const STOP = 'stopped here: the file is not read back in this test';

/** Choose `kind`, type `text` in its box (emptied first, or as it opens) and press OK. → { said, pages }: the refusal in the box, or the pages (from 1) deleted, copied, printed or put in. */
async function typed(kind, text, { emptied = true } = {}) {
  const out = { said: '', pages: null };
  const note = (i) => (out.pages ||= []).push(i + 1);
  const doc = { getPageCount: () => N, getTitle: () => '', setProducer() {}, removePage: note, addPage() {}, copyPages: async (src, idx) => { idx.forEach(note); return []; }, save: async () => new Uint8Array() };
  const dialog = async ({ body, submit, check }) => {
    const all = new Node('div');
    all.append(...body);
    const box = all.find('mc-input'), grid = all.find('mc-rep-grid');
    box.focus();
    if (emptied) box.value = text; else box.type(text);
    box.fire('input');
    if (grid) out.marked = grid.children.flatMap((b, i) => (b.attrs['aria-pressed'] === 'true' ? [i + 1] : []));
    out.said = check(submit);
    return { key: out.said ? 'cancel' : submit };   // a refusal leaves the box open; the person gives up
  };
  if (kind === 'page-replace') {
    const pdfjs = { getDocument: () => ({ promise: Promise.resolve({ numPages: N, getPage: async () => ({ view: [0, 0, 612, 396], rotate: 0, cleanup() {} }) }) }) };
    const r = await askReplace({ dialog, pdfjs, bytes: new Uint8Array(), name: 'new.pdf', what: 'A-1', old: [{ view: [0, 0, 612, 396], rotate: 0 }], sizeLabel: () => '' });
    r?.indices.forEach(note);
    return out;
  }
  const ctx = {
    ST: { libs: {}, sheets: file.pages }, $: () => null, ui: {}, files: [file], viewStates: new Map(), store: { onSheet: () => [], onSheetRecords: () => [] },
    curSheet: () => ({ file, page: file.pages[0] }), commitEdit() {}, cancelOps() {}, labelsOf: () => null, status() {}, busy() {}, refreshAll() {},
    pdfLib: async () => ({ PDFDocument: { load: async () => doc, create: async () => doc } }),
    bake: async () => ({ bytes: new Uint8Array() }), dl() {}, stopCompare() { throw new Error(STOP); },
    dialog, ask: async (title, msg) => { if (msg !== STOP) out.said = msg; return 'cancel'; },
    setName() { throw new Error(STOP); },   // Print asks for it once the pages are in the copy for the printer
  };
  if (kind === 'print') await mountPrint(ctx).printSheets(true); else await mountPages(ctx).pagesOp(kind);
  out.pages?.sort((a, b) => a - b);
  return out;
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

section('Delete pages: a range with an end left open is refused, and nothing is deleted');
for (const [text, part] of [['2-', '2-'], ['-1', '-1'], ['-3', '-3'], ['2–', '2–'], ['1, 5-', '5-'], ['2-, 4', '2-'], ['2, -4', '-4'], ['2 -4 6-', '6-'], ['7-', '7-'], ['5 -1', '-1'], ['5- 1', '5-'], ['5 -3', '-3'], ['1 -1', '-1']]) {
  const r = await typed('page-delete', text);
  ok(r.pages === null && r.said === t('pages.err.list_open', { part, n: N }) && r.said.includes('“' + part + '”'), `“${text}” deletes nothing and the box says why`, r);
}

section('Delete pages: single pages and whole ranges delete just those');
for (const [text, pages] of [['3', [3]], ['2-4', [2, 3, 4]], ['2–4', [2, 3, 4]], ['4-2', [2, 3, 4]], ['1-1', [1]], ['1-3, 5', [1, 2, 3, 5]], ['6 7', [6, 7]]]) {
  const r = await typed('page-delete', text);
  ok(r.said === '' && same(r.pages, pages), `“${text}” deletes ${pages.join(', ')}`, r);
}

section('Delete pages: the other refusals are as they were');
for (const [text, key, vars] of [['', 'list_empty'], ['x', 'list_bad', { part: 'x' }], ['-', 'list_bad', { part: '-' }], ['9', 'list_range', { part: '9', n: N }], ['2-9', 'list_range', { part: '2-9', n: N }], ['1-7', 'all']]) {
  const r = await typed('page-delete', text);
  ok(r.pages === null && r.said === t('pages.err.' + key, vars), `“${text}”`, r);
}

section('Extract pages: an open end still means the first or the last page of the file');
for (const [text, pages] of [['4-', [4, 5, 6, 7]], ['-3', [1, 2, 3]], ['1, 6-', [1, 6, 7]], ['2-4', [2, 3, 4]]]) {
  const r = await typed('page-extract', text);
  ok(r.said === '' && same(r.pages, pages), `“${text}” extracts ${pages.join(', ')}`, r);
}

const BOXES = [['print', 'Print'], ['page-extract', 'Extract pages'], ['page-replace', 'Replace pages'], ['page-delete', 'Delete pages']];
section('Every pages box: a dash with spaces round it joins its two numbers');
for (const [kind, name] of BOXES) {
  for (const [text, pages] of [['2 -4', [2, 3, 4]], ['2- 4', [2, 3, 4]], ['2 - 4', [2, 3, 4]], ['2  –  4', [2, 3, 4]], ['4 - 2', [2, 3, 4]], ['1 3 -5 7', [1, 3, 4, 5, 7]], ['1 - 2, 5 - 6', [1, 2, 5, 6]], ['1 -2 4 -5', [1, 2, 4, 5]]]) {
    const r = await typed(kind, text);
    ok(r.said === '' && same(r.pages, pages) && (!r.marked || same(r.marked, pages)), `${name}: “${text}” is ${pages.join(', ')}`, r);
  }
  const r = await typed(kind, '2 - 9');
  ok(r.pages === null && r.said === t('pages.err.list_range', { part: '2-9', n: N }), `${name}: “2 - 9” is outside the file`, r);
}

section('Print, Extract and Replace: everything else reads as it did');
for (const [kind, name] of BOXES.slice(0, 3)) {
  for (const [text, pages] of [['1 3 5', [1, 3, 5]], ['4-', [4, 5, 6, 7]], ['-3', [1, 2, 3]], ['1, 5-', [1, 5, 6, 7]], ['5 , -3', [1, 2, 3, 5]], ['6-, 2', [2, 6, 7]], ['1 6-', [1, 6, 7]], ['-2 5', [1, 2, 5]], ['-2 -4', [1, 2, 3, 4]], ['1-2 -4', [1, 2, 3, 4]], ['5- 6-', [5, 6, 7]], ['5 -3', [1, 2, 3, 5]], ['5- 3', [3, 5, 6, 7]], ['3 -3', [1, 2, 3]], ['4-2', [2, 3, 4]], ['3, 3, 2-4', [2, 3, 4]], ['2-4, 6,', [2, 3, 4, 6]]]) {
    const r = await typed(kind, text);
    ok(r.said === '' && same(r.pages, pages), `${name}: “${text}” is ${pages.join(', ')}`, r);
  }
  for (const [text, key, part] of [['2 -', 'list_bad', '-'], ['- 4', 'list_bad', '-'], ['2 - - 4', 'list_bad', '-'], ['1 - 3 - 5', 'list_bad', '-'], ['2--4', 'list_bad', '2--4'], ['2 x', 'list_bad', 'x'], ['0', 'list_range', '0'], ['2, -9', 'list_range', '-9']]) {
    const r = await typed(kind, text);
    ok(r.pages === null && r.said === t('pages.err.' + key, { part, n: N }), `${name}: “${text}” is refused`, r);
  }
}

section('The box opens with the open page filled in: what is typed takes its place');
for (const [text, pages] of [['2-', null], ['-1', null], ['3', [3]], ['2-3', [2, 3]]]) {
  const r = await typed('page-delete', text, { emptied: false });
  ok(same(r.pages, pages) && r.said === (pages ? '' : t('pages.err.list_open', { part: text, n: N })), `Delete pages: “${text}” ${pages ? 'deletes ' + pages.join(', ') : 'deletes nothing'}`, r);
}
{
  const r = await typed('page-extract', '4-', { emptied: false });
  ok(r.said === '' && same(r.pages, [4, 5, 6, 7]), 'Extract pages: “4-” extracts 4, 5, 6, 7', r);
}

ok(!i18n.missing().length, 'every word shown is in lang/en.json', i18n.missing());
console.log(`\n${pass} checks passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
