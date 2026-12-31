#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * "Your name on markups" is one box: whatever asks for the name while it is open waits for the same answer, and "Not now"
 * holds for the session. A second box used to open over the first when "Set your name" was clicked with the first note still
 * being typed (the click also finishes the note), or when a markup was placed while a picture was still being read.
 * No browser here: the app's own dialog, name and commit code (cut out of markupcraft.js), its text box and its picture code
 * run on a stand-in page.
 * Run: node bin/test-markupcraft-name-prompt.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.join(ROOT, 'public_html/assets/apps/markupcraft/dev');
const imp = (f) => import(pathToFileURL(path.join(APP, f)).href);
let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const turn = (ms = 10) => new Promise((res) => setTimeout(res, ms));

// ---- a stand-in page: what the dialog, the text box and the picture code touch, no more ----
class Node {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.kids = []; this.on = {}; this.dataset = {}; this.style = {}; this.classList = { add() {}, remove() {} }; }
  setAttribute(k, v) { this[k] = v; }
  append(...cs) { for (const c of cs) { this.kids.push(c); if (c instanceof Node) c.parent = this; } }
  remove() { const p = this.parent; if (p) p.kids.splice(p.kids.indexOf(this), 1); this.parent = null; }
  all() { return this.kids.filter((c) => c instanceof Node).flatMap((c) => [c, ...c.all()]); }
  querySelector(sel) { const tags = sel.toUpperCase().split(/\s*,\s*/); return this.all().find((n) => tags.includes(n.tagName)) || null; }
  closest() { return this.tagName === 'BUTTON' ? this : null; }
  addEventListener(type, f, o) { const g = o?.once ? (e) => { this.on[type] = this.on[type].filter((x) => x !== g); f(e); } : f; (this.on[type] ||= []).push(g); }
  fire(type, props = {}) { for (const f of [...(this.on[type] || [])]) f({ type, target: this, preventDefault() {}, stopPropagation() {}, ...props }); }
  focus() { const was = document.activeElement; if (was === this) return; document.activeElement = this; was?.fire('blur'); }
  setSelectionRange() {}
  showModal() { this.open = true; }
  close() { this.open = false; setTimeout(() => this.fire('close'), 0); }
  getContext() { return { drawImage() {} }; }
  toDataURL() { return PNG; }
}
const head = Buffer.alloc(24); head.set([0x89, 0x50, 0x4e, 0x47]); head.writeUInt32BE(30, 16); head.writeUInt32BE(20, 20);
const PNG = 'data:image/png;base64,' + head.toString('base64');
const doc = globalThis.document = Object.assign(new Node('document'), { activeElement: null, createElement: (tag) => new Node(tag) });
globalThis.window = { markupcraft: {} };
let reading = [];   // pictures the browser is still reading
globalThis.Image = class { naturalWidth = 30; naturalHeight = 20; set src(_) { reading.push(() => this.onload()); } };

// ---- the app's own code, out of init() ----
const source = fs.readFileSync(path.join(APP, 'markupcraft.js'), 'utf8');
const part = (from, to) => { const a = source.indexOf(from), b = source.indexOf(to, a + 1); if (a < 0 || b < 0) throw new Error('markupcraft.js no longer has "' + from + '" before "' + to + '"'); return source.slice(a, b); };
const { mountName } = await import('data:text/javascript,' + encodeURIComponent(
  'export function mountName({ ST, ui, root, el, t, tlow, store, LS, lsSet, renderAuthor, syncSettingsForm, refreshAll }) {\n'
  + part('function dialog({', 'function renderAuthor(') + part('function commitNew(', 'const clampPt =') + '\nreturn { dialog, askAuthor, commitNew };\n}'));
const { Store, makeMarkup } = await imp('model.js');
const { el } = await imp('ui-util.js');
const { mountTextEdit } = await imp('text-edit-ui.js');
const { mountPictures } = await imp('picture-ui.js');

function app() {
  const root = new Node('main'), over = new Node('canvas'), edit = new Node('textarea'), kept = {};
  edit.hidden = true; doc.activeElement = null; reading = [];
  const none = () => {};
  const ST = { author: '', typedAuthor: '', accountName: '', askedAuthor: false, sel: new Set(), tool: 'note', editing: null };
  const store = new Store(), ui = { over, edit };
  const view = { page: {}, z: 1, w: 800, h: 600, seenRotate: 0, toUser: (x, y) => [x, y], toScreen: (q) => q, invalidate: none, color: (c) => c };
  const name = mountName({ ST, ui, root, el, store, t: (k) => k, tlow: (k) => k, LS: { author: 'author' }, lsSet: (k, v) => { kept[k] = v; }, renderAuthor: none, syncSettingsForm: none, refreshAll: none });
  const shared = { ST, ui, view, store, status: none, refreshAll: none, commitNew: name.commitNew, settings: {}, curSheet: () => ({}) };
  const text = mountTextEdit({ ...shared, tabTo: none, tlow: (k) => k });
  const newMarkup = (type, geom) => makeMarkup({ sheet: 'G:0', type, author: ST.author, ...geom });
  const pictures = mountPictures({ ...shared, ...text, ...name, $: () => null, newMarkup, cancelOps: none, setTool: none });
  const boxes = () => root.kids.filter((d) => d.open);
  return {
    kept, boxes, ...name, ...pictures, name: () => ST.author, made: () => store.all(), undo: () => store.undo(), redo: () => store.redo(),
    /** A note placed and typed; it is finished by finish(), or by the next press elsewhere. */
    note(words) { text.startEdit(newMarkup('note', { pts: [[10, 10]] }), true); edit.value = words; },
    finish: () => text.commitEdit(),
    /** A mouse click outside the sheet, as a browser sends it: the press takes the focus away, `act` runs after the release. */
    async clickOutside(act) { doc.fire('pointerdown'); new Node('button').focus(); await turn(); doc.fire('pointerup'); act(); await turn(); },
    /** A button of the box on top (a name is typed first when given). */
    async answer(key, typed) {
      const box = boxes().at(-1), form = box.kids[0];
      if (typed !== undefined) form.querySelector('input').value = typed;
      const b = form.all().find((n) => n.dataset.key === key);
      form.fire('click', { target: b });
      if (b.type === 'submit') form.fire('submit');
      await turn();
    },
    authors: () => store.all().map((m) => m.author),
    readPicture: async () => { reading.shift()(); await turn(); },
  };
}

// Finished notes, one after the other: asked once.
{
  const a = app();
  a.note('door'); a.finish(); await turn();
  ok(a.boxes().length === 1, 'the first note asks for the name', a.boxes().length);
  await a.answer('cancel');
  a.note('window'); a.finish(); await turn();
  ok(a.boxes().length === 0 && a.made().length === 2, 'after Not now the next note does not ask', [a.boxes().length, a.made().length]);
  a.askAuthor(true); await turn();
  ok(a.boxes().length === 1, '"Set your name" still opens the box after Not now', a.boxes().length);
  await a.answer('save', ' Ann ');
  ok(a.name() === 'Ann' && a.kept.author === 'Ann' && a.authors().join('|') === '|', 'the name given then is kept, and the notes made before it stay as they were', [a.name(), a.authors()]);
  a.askAuthor(true); await turn();
  ok(a.boxes().length === 1 && a.boxes()[0].querySelector('input').value === 'Ann', 'and the box opens again with that name, to change it');
  await a.answer('cancel');
  ok(a.name() === 'Ann', 'leaving it keeps the name', a.name());
}

// The first note still being typed when "Set your name" is clicked: the press finishes the note, the click opens the box.
for (const typed of [null, 'Ann']) {
  const a = app();
  a.note('door');
  let answer;
  await a.clickOutside(() => { a.askAuthor(true).then((who) => { answer = who; }); });
  ok(a.made().length === 1 && a.made()[0].comment === 'door', 'the note is kept', a.made());
  ok(a.boxes().length === 1, 'one box, though the note asks for the name too', a.boxes().length);
  if (typed) await a.answer('save', typed); else await a.answer('cancel');
  ok(a.boxes().length === 0, (typed ? 'Save' : 'Not now') + ' closes it and no other box is behind it', a.boxes().length);
  ok(answer === (typed || '') && a.authors()[0] === (typed || ''), typed ? 'the name goes onto the note' : 'the note stays without a name', [answer, a.authors()]);
  a.note('window'); a.finish(); await turn();
  ok(a.boxes().length === 0 && a.authors()[1] === (typed || ''), 'the next note does not ask', [a.boxes().length, a.authors()]);
  a.undo();
  ok(a.made().length === 1 && a.authors()[0] === (typed || ''), 'one undo takes one note back', a.authors());
}

// Pictures that take a moment to read: each asks when it has been read, and both are placed after the one answer.
for (const typed of [null, 'Ann']) {
  const a = app();
  const file = (n) => Object.assign(new Blob(['x']), { name: n });
  const placed = [a.insertPicture(file('site.png')), a.insertPicture(file('stair.png'))];
  await turn();
  await a.readPicture(); await a.readPicture();
  ok(a.boxes().length === 1 && a.made().length === 0, 'two pictures, one box', [a.boxes().length, a.made().length]);
  if (typed) await a.answer('save', typed); else await a.answer('cancel');
  ok(a.boxes().length === 0, 'one answer is enough', a.boxes().length);
  ok((await Promise.race([Promise.all(placed), turn(50)]))?.join() === 'true,true' && a.authors().join('|') === (typed ? 'Ann|Ann' : '|'), 'and both pictures are placed', a.authors());
}

// A picture still being read while a note is typed: the box the picture opens ends the note, and one name goes onto both, also after Undo and Redo.
{
  const a = app();
  const placed = a.insertPicture(Object.assign(new Blob(['x']), { name: 'site.png' }));
  await turn();
  a.note('door');
  await a.readPicture();
  ok(a.boxes().length === 1 && a.made().length === 1 && a.made()[0].comment === 'door', 'the note typed so far is kept and one box is open', [a.boxes().length, a.made().length]);
  await a.answer('save', 'Ann'); await placed;
  ok(a.boxes().length === 0 && a.authors().join('|') === 'Ann|Ann', 'the name goes onto the note and the picture', [a.boxes().length, a.authors()]);
  a.undo(); a.undo();
  ok(a.made().length === 0, 'two undos take both back', a.made().length);
  a.redo(); a.redo();
  ok(a.authors().join('|') === 'Ann|Ann', 'two redos bring both back with the name', a.authors());
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
