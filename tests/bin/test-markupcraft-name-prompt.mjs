#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * "Your name on markups" is one box: whatever asks for the name while it is open waits for the same answer, and "Not now"
 * holds for the session. A second box used to open over the first when "Set your name" was clicked with the first note still
 * being typed (the click also finishes the note), or when a markup was placed while a picture was still being read.
 * It also waits for the person: a picture that has been read, or a first note finished by the click that begins the next one, used
 * to open the box over the note being typed, so the next words went into the name field.
 * No browser here: the app's own dialog, name and commit code (cut out of markupcraft.js), its text box, its picture code and its
 * paste code run on a stand-in page.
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
  querySelector(sel) { return this.all().find((n) => n.matches(sel)) || null; }
  matches(sel) {   // tag, [attribute] and :not(checkbox and radio), as far as the app asks for them
    return sel.replace(/\(.*?\)/g, '').split(/\s*,\s*/).some((one) => {
      const [, tag, attr] = /^(\w*)(?:\[([\w-]+))?/.exec(one);
      return (!tag || tag.toUpperCase() === this.tagName) && (!attr || (attr.startsWith('data-') ? attr.slice(5) in this.dataset : !!this[attr])) && !(one.includes(':not') && /checkbox|radio/.test(this.type));
    });
  }
  closest(sel) { return this.matches(sel) ? this : this.parent?.closest(sel) || null; }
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
globalThis.window = { addEventListener() {}, markupcraft: {} };
const storage = new Map();
globalThis.localStorage = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)) };
let reading = [];   // pictures the browser is still reading
globalThis.Image = class { naturalWidth = 30; naturalHeight = 20; set src(_) { reading.push(() => this.onload()); } };

// ---- the app's own code, out of init() ----
const source = fs.readFileSync(path.join(APP, 'markupcraft.js'), 'utf8');
const part = (from, to) => { const a = source.indexOf(from), b = source.indexOf(to, a + 1); if (a < 0 || b < 0) throw new Error('markupcraft.js no longer has "' + from + '" before "' + to + '"'); return source.slice(a, b); };
const typing = /const typing = .*;/.exec(fs.readFileSync(path.join(APP, 'keys-ui.js'), 'utf8'))[0];
const { mountName } = await import('data:text/javascript,' + encodeURIComponent(
  'export function mountName({ ST, ui, root, el, t, tlow, store, LS, lsSet, setTool, renderAuthor, syncSettingsForm, refreshAll }) {\n' + typing + '\n'
  + part('function dialog({', 'function renderAuthor(') + part('function commitNew(', 'const clampPt =') + '\nreturn { dialog, askAuthor, commitNew, pictureReady, commitRead };\n}'));
const { Store, makeMarkup } = await imp('model.js');
const { el } = await imp('ui-util.js');
const { mountTextEdit } = await imp('text-edit-ui.js');
const { mountPictures } = await imp('picture-ui.js');
const { mountClipboard } = await imp('clipboard-ui.js');

function app() {
  const root = new Node('main'), over = new Node('canvas'), edit = new Node('textarea'), kept = {};
  edit.hidden = true; doc.activeElement = null; doc.kids = [root]; reading = []; storage.clear();
  const none = () => {};
  const ST = { at: 'G:0', author: '', typedAuthor: '', accountName: '', askedAuthor: false, sel: new Set(), tool: 'note', editing: null, pasteRun: { key: '', n: 0 } };
  const store = new Store(), ui = { over, edit };
  const view = { page: {}, z: 1, w: 800, h: 600, seenRotate: 0, toUser: (x, y) => [x, y], toScreen: (q) => q, invalidate: none, color: (c) => c };
  const name = mountName({ ST, ui, root, el, store, t: (k) => k, tlow: (k) => k, LS: { author: 'author' }, lsSet: (k, v) => { kept[k] = v; }, renderAuthor: none, syncSettingsForm: none, refreshAll: none,
    setTool: (tool) => { text.commitEdit(); ST.pending = null; ST.tool = tool; if (tool !== 'select') ST.sel = new Set(); } });   // what a tool change does to the work in hand, as in tools-ui.js
  const shared = { ST, ui, view, store, status: none, refreshAll: none, commitNew: name.commitNew, settings: {}, curSheet: () => ({ page: { key: ST.at } }) };
  const text = mountTextEdit({ ...shared, tabTo: none, tlow: (k) => k });
  const newMarkup = (type, geom) => makeMarkup({ sheet: ST.at, type, author: ST.author, ...geom });
  const cancelOps = () => { ST.pending = null; };
  const pictures = mountPictures({ ...shared, ...text, ...name, $: () => null, newMarkup, cancelOps });
  const clip = mountClipboard({ ...shared, ...text, ...name, ...pictures, newMarkup, cancelOps, root, styleFor: () => ({}), curKey: () => 'G:0', PASTE_STEP: 16, typing: () => false });
  const boxes = () => root.kids.filter((d) => d.open);
  return {
    kept, boxes, ST, edit, root, view, store, ...name, ...pictures, paste: clip.paste, pastePictureMenu: clip.pastePictureMenu, pastePicture: window.markupcraft.pastePicture, name: () => ST.author, made: () => store.all(), undo: () => store.undo(), redo: () => store.redo(),
    /** A note placed and typed; it is finished by finish(), or by the next press elsewhere. */
    note(words) { text.startEdit(newMarkup('note', { pts: [[10, 10]] }), true); edit.value = words; },
    again(m) { text.startEdit(m); },
    /** Still being typed: the box is there with these words, the keyboard is in it, and the tool is the one it was begun with. */
    typing: (words, tool = 'note') => !edit.hidden && edit.value === words && doc.activeElement === edit && !!ST.editing && ST.tool === tool,
    /** A field of a panel (Properties and so on: `pane`), or one elsewhere. */
    field(pane, type = 'text') { const box = new Node('section'), f = new Node('input'); if (pane) box.dataset.pane = pane; f.type = type; box.append(f); root.append(box); return f; },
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

// Pictures that take a moment to read: each is placed when it has been read, and the one answer goes onto both.
for (const typed of [null, 'Ann']) {
  const a = app();
  const file = (n) => Object.assign(new Blob(['x']), { name: n });
  const placed = [a.insertPicture(file('site.png')), a.insertPicture(file('stair.png'))];
  await turn();
  await a.readPicture(); await a.readPicture();
  ok(a.boxes().length === 1 && a.made().length === 2 && a.ST.tool === 'select' && a.ST.sel.has(a.made()[0].id), 'two pictures, one box, and both are on the sheet already', [a.boxes().length, a.made().length]);
  if (typed) await a.answer('save', typed); else await a.answer('cancel');
  ok(a.boxes().length === 0, 'one answer is enough', a.boxes().length);
  ok((await Promise.race([Promise.all(placed), turn(50)]))?.join() === 'true,true' && a.authors().join('|') === (typed ? 'Ann|Ann' : '|'), 'and both pictures have it', a.authors());
}

const file = (n = 'site.png') => Object.assign(new Blob(['x']), { name: n });
const wait = () => turn(150);   // longer than the app takes to see that the person's hands are free

// A picture read while a note is typed (inserted, pasted, or a copied area pasted) joins the sheet and nothing else: the note stays open with its
// tool and the keyboard. The box comes when the note is finished, once, and one name goes onto both, also after Undo and Redo.
const AREA = { format: 'cadcraft-area-clip', v: 1, at: new Date().toISOString(), src: PNG, px: [30, 20], ptPerPx: 1, overlay: null, label: '' };
globalThis.createImageBitmap = async () => { await new Promise((res) => reading.push(res)); return { width: 30, height: 20 }; };
for (const [how, start] of [['inserted', (a) => a.insertPicture(file())], ['pasted', (a) => a.pastePicture(file())], ['copied area', (a) => { a.ST.areaClip = AREA; return a.pastePicture(file()); }]]) {
  const a = app();
  const placed = start(a);
  await turn();
  a.note('door');
  await a.readPicture(); await wait();
  ok(a.boxes().length === 0 && a.typing('door'), how + ': no box opens over the note being typed', [a.boxes().length, a.ST.tool]);
  ok(a.made().length === 1 && a.made()[0].type === 'image' && a.ST.sel.size === 0, how + ': the picture is on the sheet, not picked', a.made().map((m) => m.type));
  a.edit.value += ' swings out'; a.finish(); await wait();
  ok(a.boxes().length === 1 && a.made().length === 2 && a.made()[1].comment === 'door swings out', how + ': the whole note is kept and one box is open', [a.boxes().length, a.made().length]);
  await a.answer('save', 'Ann'); await placed; await wait();
  ok(a.boxes().length === 0 && a.authors().join('|') === 'Ann|Ann', how + ': the name goes onto the picture and the note', [a.boxes().length, a.authors()]);
  a.undo(); a.undo();
  ok(a.made().length === 0, how + ': two undos take both back', a.made().length);
  a.redo(); a.redo();
  ok(a.authors().join('|') === 'Ann|Ann', how + ': two redos bring both back with the name', a.authors());
}

// The same with the name known: no box, and the note is not closed either. Nothing in hand: the picture is picked with Select, as before.
{
  const a = app();
  a.ST.author = 'Ann';
  a.insertPicture(file()); await turn(); a.note('door'); await a.readPicture(); await wait();
  ok(a.typing('door') && a.boxes().length === 0 && a.authors().join() === 'Ann', 'name known: the note stays open while the picture is placed', [a.ST.tool, a.authors()]);
  a.finish();
  const door = a.made()[1];
  a.ST.tool = 'select'; a.insertPicture(file()); await turn(); a.again(door); await a.readPicture();
  ok(a.typing('door', 'select') && a.ST.sel.has(door.id) && a.ST.sel.size === 1, 'a note opened again stays open and picked', [...a.ST.sel]);
  a.edit.value = 'gate'; a.finish();
  a.ST.tool = 'line'; a.insertPicture(file()); await turn(); await a.readPicture();
  ok(a.made().length === 4 && a.made()[1].comment === 'gate' && a.ST.tool === 'select' && a.ST.sel.has(a.made()[3].id), 'nothing in hand: Select comes on and the picture is picked', [a.made().length, a.ST.tool]);
  a.insertPicture(file()); await turn(); a.ST.tool = 'polyline'; a.ST.pending = { kind: 'poly' }; await a.readPicture();
  ok(a.made().length === 5 && a.ST.pending && a.ST.tool === 'polyline', 'a polyline half drawn is not dropped', [a.made().length, a.ST.tool]);
}

// A copied area pasted from MarkupCraft's own copy needs no reading: placed and picked at once, the box after it.
{
  const a = app();
  a.ST.areaClip = AREA; a.note('door'); a.paste();
  ok(a.made().length === 2 && a.made()[0].comment === 'door' && a.ST.tool === 'select' && a.ST.sel.has(a.made()[1].id), 'pasting ends the note, as it always did, and picks the area', [a.made().length, a.ST.tool]);
  await turn(); await a.answer('save', 'Ann'); await turn();
  ok(a.boxes().length === 0 && a.authors().join('|') === 'Ann|Ann', 'one box names both', [a.boxes().length, a.authors()]);
}

// Several pictures dropped together: the second one does not end a note begun while the first was read.
{
  const a = app();
  const all = (async () => { for (const i of [0, 1]) await a.insertPicture(file(), null, i > 0); })();
  await turn(); a.note('door'); await a.readPicture(); await a.readPicture(); await all;
  ok(a.typing('door') && a.boxes().length === 0 && a.made().length === 2, 'both dropped pictures are placed and the note is still being typed', [a.ST.tool, a.made().length]);
}

// The first note finished by the click that begins the next one: the box waits for the second note. Not now holds for both.
{
  const a = app();
  a.note('door'); a.note('window'); await wait();
  ok(a.boxes().length === 0 && a.typing('window') && a.made().length === 1, 'the box does not open over the second note', a.boxes().length);
  a.finish(); await wait();
  ok(a.boxes().length === 1, 'it opens when that one is finished', a.boxes().length);
  await a.answer('cancel'); await wait();
  ok(a.boxes().length === 0 && a.authors().join('|') === '|', 'Not now is asked once', [a.boxes().length, a.authors()]);
}

// "Set your name" clicked with the note open and the picture's question waiting: the box opens at once and answers for both.
{
  const a = app();
  a.insertPicture(file()); await turn(); a.note('door'); await a.readPicture();
  await a.clickOutside(() => { a.askAuthor(true); });
  ok(a.boxes().length === 1, 'the box opens at once when asked for', a.boxes().length);
  await wait(); await a.answer('save', 'Ann'); await wait();
  ok(a.boxes().length === 0 && a.authors().join('|') === 'Ann|Ann', 'and names the picture and the note', [a.boxes().length, a.authors()]);
}

// A name that comes while the question waits (typed in Settings, or from the account) goes onto the markup without a box.
{
  const a = app();
  a.insertPicture(file()); await turn(); a.note('door'); await a.readPicture();
  a.ST.author = 'Ann'; a.finish(); await wait();
  ok(a.boxes().length === 0 && a.authors()[0] === 'Ann', 'a name given meanwhile is used', [a.boxes().length, a.authors()]);
}

// The keyboard in another field, or another dialog open: the box waits for that too.
{
  const a = app();
  const find = a.field(null);
  a.insertPicture(file()); await turn(); find.focus(); await a.readPicture(); await wait();
  ok(a.made().length === 1 && a.boxes().length === 0 && doc.activeElement === find, 'a search being typed: the picture is placed, no box opens', [a.made().length, a.boxes().length]);
  a.dialog({ title: 'Other', buttons: [['cancel', 'Close']] }); await wait();
  ok(a.boxes().length === 1, 'another dialog: no box over it', a.boxes().length);
  await a.answer('cancel'); await wait();
  ok(a.boxes().length === 1 && a.boxes()[0].querySelector('input')?.id === 'mc-dlg-author', 'the box opens after it', a.boxes().length);
}

// Words being typed in a panel: a change to the sheet builds the panel anew, so the picture waits until the field is left. A field left behind when the picture was chosen does not hold it back.
{
  const a = app();
  const comment = a.field('props'), tick = a.field('compare', 'checkbox');
  comment.focus();
  a.insertPicture(file()); await turn(); await a.readPicture();
  ok(a.made().length === 1, 'the field was left before the picture was chosen: placed at once', a.made().length);
  await a.answer('cancel');
  a.insertPicture(file()); await turn(); comment.focus(); await a.readPicture(); await wait();
  ok(a.made().length === 1 && doc.activeElement === comment, 'a comment being typed in Properties is left alone', a.made().length);
  new Node('button').focus(); await wait();
  ok(a.made().length === 2, 'the picture comes when the field is left', a.made().length);
  // Meanwhile another sheet was turned to and a markup of it is picked: the picture lands in the middle of what is on screen now, and Delete still means that markup.
  a.insertPicture(file()); await turn(); comment.focus(); await a.readPicture(); await wait();
  const door = a.made()[0].id;
  a.ST.at = 'G:1'; a.view.toUser = (x, y) => [x + 1000, y]; a.ST.sel = new Set([door]); a.ST.tool = 'select';
  new Node('button').focus(); await wait();
  const [x0, y0, x1, y1] = a.made()[2].rect;
  ok(a.made()[2].sheet === 'G:1' && (x0 + x1) / 2 === 1400 && (y0 + y1) / 2 === 300, 'the picture goes to the middle of the sheet on screen', a.made()[2].rect);
  ok([...a.ST.sel].join() === door, 'and what was picked stays picked', [...a.ST.sel]);
  a.ST.at = 'G:0';
  a.insertPicture(file()); await turn(); tick.focus(); await a.readPicture();
  ok(a.made().length === 4, 'a checkbox holds no words: nothing waits for it', a.made().length);
}

// The picture is moved before the box comes (a search was being typed, the next press drags the picture): undoing the move keeps the name.
{
  const a = app();
  const find = a.field(null);
  a.insertPicture(file()); await turn(); find.focus(); await a.readPicture();
  const { id, rect } = a.made()[0], moved = rect.map((v) => v + 50);
  a.store.change('move', (tx) => tx.update(id, { rect: moved }));
  new Node('button').focus(); await wait(); await a.answer('save', 'Ann');
  const is = (at) => a.made()[0]?.author === 'Ann' && a.made()[0].rect.join() === at.join();
  ok(is(moved), 'the moved picture gets the name', a.made()[0]);
  a.undo(); ok(is(rect), 'undoing the move keeps it', a.made()[0]);
  a.undo(); a.redo(); ok(is(rect), 'the picture comes back where it was placed, with the name', a.made()[0]);
  a.redo(); ok(is(moved), 'and the move comes back with it', a.made()[0]);
}

// Edit > More > Paste a picture with no picture to paste: a line half drawn is still there.
{
  const a = app();
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { read: async () => [] } } });
  a.ST.tool = 'polyline'; a.ST.pending = { kind: 'poly' };
  await a.pastePictureMenu();
  ok(a.ST.pending && a.made().length === 0, 'nothing to paste leaves the line alone', a.ST.pending);
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
