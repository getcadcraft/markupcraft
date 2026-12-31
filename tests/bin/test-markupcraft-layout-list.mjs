#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * MarkupCraft's markups list in a layout with palettes (PRO-cad1 Ribbon and the others), without a browser: the real
 * workspace-markupcraft.js moves the list's pane into the browser palette and steps the Markups tab aside, and the real
 * markup-list-ui.js has to keep the list drawn there. A small stand-in DOM and the app's own tab switching do the rest.
 *
 *   node bin/test-markupcraft-layout-list.mjs [--verbose]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { register } from 'node:module';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERBOSE = process.argv.includes('--verbose');
const APP = path.join(ROOT, 'public_html/assets/apps/markupcraft/dev');

// The workspace adapter imports the shell's input bridge by its web address; the layout engine is not under test here.
register('data:text/javascript,' + encodeURIComponent(`
  const STUB = 'data:text/javascript,' + encodeURIComponent('export const fromInput = async () => ({ toolbox: () => [], can: () => ({}), run() {}, pressed: () => false });');
  export async function resolve(spec, ctx, next) {
    return spec === '/assets/js/app-workspace-input.js' ? { url: STUB, shortCircuit: true } : next(spec, ctx);
  }
`));

// ---- a stand-in DOM: what these two modules touch, no more ----
const dataName = (k) => 'data-' + String(k).replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const matchesOne = (n, sel) => {
  let rest = sel;
  const not = /:not\(\[([\w-]+)\]\)/.exec(rest);
  if (not) { if (n.attrs.has(not[1])) return false; rest = rest.replace(not[0], ''); }
  for (const m of rest.matchAll(/\.([\w-]+)|\[([\w-]+)(?:="([^"]*)")?\]/g)) {
    if (m[1]) { if (!n.className.split(' ').includes(m[1])) return false; }
    else if (!n.attrs.has(m[2]) || (m[3] !== undefined && n.attrs.get(m[2]) !== m[3])) return false;
  }
  return true;
};
const matches = (n, sel) => {
  const parts = sel.trim().split(/\s+/);
  if (!matchesOne(n, parts.pop())) return false;
  for (let p = n.parentNode; parts.length && p; p = p.parentNode) if (matchesOne(p, parts.at(-1))) parts.pop();
  return !parts.length;
};
class Node {
  constructor(tag) {
    this.tagName = tag.toUpperCase(); this.attrs = new Map(); this.childNodes = []; this.parentNode = null; this.listeners = {}; this.picked = undefined;
    this.dataset = new Proxy({}, { set: (o, k, v) => { this.attrs.set(dataName(k), String(v)); return true; }, get: (o, k) => this.attrs.get(dataName(k)) });
  }
  get children() { return this.childNodes.filter((c) => c instanceof Node); }
  setAttribute(k, v) { this.attrs.set(k, String(v)); }
  getAttribute(k) { return this.attrs.get(k) ?? null; }
  get className() { return this.attrs.get('class') || ''; }
  set className(v) { this.attrs.set('class', v); }
  get hidden() { return this.attrs.has('hidden'); }
  set hidden(v) { if (v) this.attrs.set('hidden', ''); else this.attrs.delete('hidden'); this.watch?.(); }
  get textContent() { return this.childNodes.map((c) => (c instanceof Node ? c.textContent : c)).join(''); }
  set textContent(v) { this.replaceChildren(String(v)); }
  adopt(c) { if (c instanceof Node) { c.remove(); c.parentNode = this; } return c; }
  append(...cs) { for (const c of cs) this.childNodes.push(this.adopt(c)); }
  prepend(...cs) { this.childNodes.unshift(...cs.map((c) => this.adopt(c))); }
  beside(cs, after) { const p = this.parentNode, add = cs.map((c) => p.adopt(c)); p.childNodes.splice(p.childNodes.indexOf(this) + (after ? 1 : 0), 0, ...add); }
  before(...cs) { this.beside(cs, false); }
  after(...cs) { this.beside(cs, true); }
  remove(i) {
    if (i !== undefined) { this.children[i]?.remove(); return; }   // <select>.remove(index)
    const p = this.parentNode;
    if (p) { p.childNodes.splice(p.childNodes.indexOf(this), 1); this.parentNode = null; }
  }
  replaceChildren(...cs) { for (const c of this.children) c.parentNode = null; this.childNodes = []; this.append(...cs); }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  querySelectorAll(sel) { return this.all().filter((n) => matches(n, sel)); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  closest(sel) { for (let n = this; n; n = n.parentNode) if (matches(n, sel)) return n; return null; }
  get options() { return this.children; }
  get value() {
    if (this.tagName === 'OPTION') return this.attrs.get('value') ?? this.textContent;
    return this.picked ?? this.children[0]?.value ?? '';
  }
  set value(v) { this.picked = this.children.some((o) => o.value === v) ? v : ''; }
  addEventListener(type, fn) { (this.listeners[type] ||= []).push(fn); }
  fire(type) { for (const fn of this.listeners[type] || []) fn({ target: this }); }
  click() { this.fire('click'); }
}
globalThis.document = { createElement: (tag) => new Node(tag), createComment: () => new Node('comment'), querySelector: () => null };
globalThis.MutationObserver = class {   // the adapter watches the panes it holds, to keep them shown (at once here)
  constructor(fn) { this.fn = fn; this.seen = []; }
  observe(n) { n.watch = this.fn; this.seen.push(n); }
  disconnect() { for (const n of this.seen.splice(0)) delete n.watch; }
};
globalThis.requestAnimationFrame = (fn) => setTimeout(fn, 0);
globalThis.window = { ccInput: { commands: [] }, markupcraft: {} };

const imp = (f) => import(pathToFileURL(path.join(APP, f)).href);
const model = await imp('model.js');
const i18n = await imp('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { mountMarkupList } = await imp('markup-list-ui.js');
const { createMarkupcraftWorkspace } = await imp('workspace-markupcraft.js');

let pass = 0, fail = 0;
const ok = (c, label, detail) => { if (c) { pass++; if (VERBOSE) console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail) : '')); } };
const section = (s) => console.log('\n== ' + s);

// ---- the page: the right panel's tabs and panes, as ui.inc has them ----
const h = (tag, attrs = {}, ...kids) => { const n = new Node(tag); for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v); n.append(...kids); return n; };
const select = (attrs, ...values) => h('select', attrs, ...values.map((v) => h('option', { value: v }, v)));
const FILTERS = { sheet: ['', 'current'], author: [''], status: [''], type: [''], space: [''], field: [''], layer: [''] };
const list = h('ol', { 'data-list': '' }), listCount = h('p', { 'data-list-count': '' });
const sortSel = select({ 'data-sort': '' }, '', 'author', 'status', 'type', 'created', 'modified');
const pane = h('section', { 'data-pane': 'list' }, ...Object.entries(FILTERS).map(([k, v]) => select({ 'data-filter': k }, ...v)), sortSel, listCount, list);
const tabs = ['props', 'list', 'punch'].map((k) => h('button', { 'data-tab': k, 'aria-selected': String(k === 'props') }));
const panes = [h('section', { 'data-pane': 'props' }), pane, h('section', { 'data-pane': 'punch' })];
for (const p of panes.slice(1)) p.hidden = true;
const right = h('aside', { class: 'mc-right' }, h('div', { role: 'tablist' }, ...tabs), ...panes);
const root = h('div', { 'data-markupcraft': '' }, h('div', { 'data-stage': '' }), h('aside', { class: 'mc-left' }), right);
const find = (s) => root.querySelector(s), findAll = (s) => root.querySelectorAll(s);

// ---- the app: a store with a file open, markupcraft.js's tab switching and the list itself ----
const store = new model.Store();
const rect = (id, author) => ({ id, sheet: 'G:0', type: 'rect', rect: [10, 10, 60, 60], author });
store.change('seed', (tx) => { tx.add(rect('a', 'Ana')); tx.add(rect('b', 'Ben')); });
const sheets = [{ file: { id: 'f1', name: 'plan.pdf' }, page: { key: 'G:0', title: 'A-101' } }];
const activeTab = () => tabs.find((b) => b.getAttribute('aria-selected') === 'true')?.dataset.tab;
const api = mountMarkupList({
  ST: { sheets, sel: new Set(), cur: 0 }, find, findAll, root, ui: { list, listCount }, store, view: {},
  filters: Object.fromEntries(Object.keys(FILTERS).map((k) => [k, ''])), activeTab,
  curSheet: () => sheets[0], curKey: () => 'G:0', sheetByKey: () => sheets[0], envOf: () => ({}), status() {}, markupSpace: () => '', valueOf: () => '',
  stname: (s) => s, tname: (s) => s, TEXT_TYPES: new Set(), TYPE_ICON: {},
});
const tabTo = (k) => {
  for (const b of tabs) b.setAttribute('aria-selected', String(b.dataset.tab === k));
  for (const p of panes) p.hidden = p.getAttribute('data-pane') !== k;
  if (k === 'list') api.renderList();
};
for (const b of tabs) b.addEventListener('click', () => tabTo(b.dataset.tab));
const rows = () => list.querySelectorAll('.mc-item').length;

const ws = await createMarkupcraftWorkspace({ root, app: { sheets: () => sheets, cur: () => 0, files: () => [sheets[0].file], status() {}, renderList: api.renderList } });
const layout = { has: (block) => block === 'palettes' };

section('the classic layout draws the list only while its tab is picked');
api.renderList();
ok(rows() === 0, 'nothing is built for a list that is not on screen', rows());
tabTo('list');
ok(rows() === 2 && listCount.textContent === '2 markups', 'the Markups tab lists both markups', [rows(), listCount.textContent]);
tabTo('props');
list.replaceChildren(); listCount.textContent = '';

section('a layout with palettes (PRO-cad1 Ribbon): the list is a palette, its tab steps aside');
const body = ws.adapter.palettes.browser.body(), left = root.querySelector('.mc-left');
left.append(body);   // the engine's part: the browser palette's body goes into the panel
ws.adapter.entered(layout);
ok(tabs[1].hidden && activeTab() === 'punch' && !!pane.closest('.mc-ws-list') && !pane.hidden, 'the pane is in the palette and the Markups tab is aside', [tabs[1].hidden, activeTab()]);
ok(rows() === 2 && listCount.textContent === '2 markups', 'a file already open is listed as soon as the layout starts', [rows(), listCount.textContent]);
store.change('draw', (tx) => tx.add(rect('c', 'Ana')));
api.renderList();   // what refreshAll() does after every change
ok(rows() === 3 && listCount.textContent === '3 markups', 'a new markup is listed', [rows(), listCount.textContent]);
const author = pane.querySelector('[data-filter="author"]');
author.value = 'Ben'; author.fire('change');
ok(rows() === 1 && listCount.textContent === '1 of 3 markups', 'a filter picked in the palette applies', [rows(), listCount.textContent]);
author.value = ''; author.fire('change');
sortSel.value = 'author'; sortSel.fire('change');
ok(rows() === 3 && list.querySelectorAll('.mc-item-meta')[2].textContent.includes('Ben'), 'Sort applies', list.textContent);
const given = /createMarkupcraftWorkspace\(\{ root, app: \{([^]*?)\} \}\);/.exec(fs.readFileSync(path.join(APP, 'markupcraft.js'), 'utf8'))?.[1];   // the app object only
ok(/\brenderList\b/.test(given || ''), 'markupcraft.js hands the workspace its renderList');

section('the palette in a window of its own: its body is out of the page, the pane still in it');
body.remove();
ok(!find('[data-filter="author"]') && !!pane.closest('.mc-ws-list'), 'the page can no longer find the filters');
let error = '';
store.change('draw', (tx) => tx.add(rect('d', 'Cy')));
try { api.renderList(); } catch (e) { error = e.message; }
ok(!error && rows() === 4 && author.options.length === 4, 'the list and its filters still follow', error || [rows(), author.options.length]);
left.append(body);

section('back to the classic layout');
ws.adapter.leaving(layout);
ok(!tabs[1].hidden && pane.parentNode === right && pane.hidden, 'the pane and its tab are back', [tabs[1].hidden, pane.hidden]);
list.replaceChildren();
api.renderList();
ok(rows() === 0, 'the hidden list is left alone again', rows());
tabTo('list');
ok(rows() === 4, 'and drawn when its tab is picked', rows());

console.log(`\n${pass} checks passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
