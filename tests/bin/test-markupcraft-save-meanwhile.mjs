#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
// lane: light
/**
 * What is changed while a file is being saved is not in the file that is written, so it stays unsaved: the file keeps its "changed"
 * mark, closing it asks, its recovery copy stays, and the next Save has it. Saving a large set takes many seconds, and in the
 * desktop app the time the save dialog is open counts too. Saving and closing (files-ui.js), the store (model.js), notes
 * (notes-ui.js), field records (field-ui.js) and the PDF itself (pdf-write.js, pdf-read.js, forms.js) are the real modules; the
 * screen and the host are stood in for, and the stand-ins let something be changed at each moment of a save.
 *   node bin/test-markupcraft-save-meanwhile.mjs [--verbose]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERBOSE = process.argv.includes('--verbose');
const APP = path.join(ROOT, 'public_html/assets/apps/markupcraft/dev');
const TOOLS = path.join(ROOT, 'tools/markupcraft-test/node_modules');
const imp = (f) => import(pathToFileURL(path.join(APP, f)).href);
const pdfjs = await import(pathToFileURL(path.join(TOOLS, 'pdfjs-dist/legacy/build/pdf.mjs')).href);
const PDFLib = await import(pathToFileURL(path.join(ROOT, 'public_html/assets/vendor/pdf-lib/current/pdf-lib.esm.js')).href);
const i18n = await imp('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { Store, makeMarkup } = await imp('model.js');
const { mountFiles } = await imp('files-ui.js'), { installNotes } = await imp('notes-ui.js');
const { installField } = await imp('field-ui.js'), { makeRecord } = await imp('records.js');
const { presetCalibration } = await imp('units.js');
const docOptions = { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts').replaceAll('\\', '/') + '/' };   // pdf.js wants the trailing "/", on Windows too
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);   // the page waits a frame between its busy message and the work

let pass = 0, fail = 0;
const ok = (c, label, detail) => { if (c) { pass++; if (VERBOSE) console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail).slice(0, 400) : '')); } };
const section = (s) => console.log('\n== ' + s);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const until = async (fn) => { for (let i = 0; i < 2000 && !fn(); i++) await new Promise((r) => setTimeout(r, 5)); if (!fn()) throw new Error('waited in vain: ' + fn); };

/** As much of an element as the notes panel builds. */
class Node {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.dataset = {}; this.kids = []; this.value = ''; }
  setAttribute() {} addEventListener() {} querySelector() { return null; } querySelectorAll() { return []; }
  append(...list) { for (const c of list) this.kids.push(typeof c === 'string' ? { textContent: c } : c); }
  replaceChildren(...list) { this.kids = []; this.append(...list); }
  get lastChild() { return this.kids.at(-1); }
}
globalThis.document = { createElement: (tag) => new Node(tag) };
globalThis.window = {};
globalThis.IntersectionObserver = class { observe() {} disconnect() {} };

/** The app round its open files. `at(moment, fn)`: fn runs once, the next time the app gets there. */
function app() {
  const none = () => {}, store = new Store(), files = [], saved = [], asked = [], said = [], hooks = new Map();
  const reach = async (moment) => { const fn = hooks.get(moment); hooks.delete(moment); await fn?.(); };
  const lib = { ...PDFLib, PDFDocument: { create: (...a) => PDFLib.PDFDocument.create(...a), load: async (...a) => { await reach('write'); return PDFLib.PDFDocument.load(...a); } } };
  const ST = { libs: { pdfjs, docOptions }, sheets: [], cur: -1, sel: new Set(), fileSeq: 0 };
  const curSheet = () => ST.sheets[ST.cur] || null;
  const fileDirty = (f) => [...store.dirtySheets].some((k) => k.startsWith(f.id + ':')), anyDirty = () => files.some(fileDirty);   // as markupcraft.js has them
  const write = async ({ data }) => { const answer = app.answer; await reach('save'); if (answer instanceof Error) throw answer; if (answer) return answer; saved.push(data); return { ok: true, target: 'f' }; };
  const app = { ST, store, files, saved, asked, said, fileDirty, anyDirty, copies: {}, answer: null, reply: () => 'cancel', at: (moment, fn) => hooks.set(moment, fn), waiting: () => hooks.size };
  const ctx = {
    ST, store, files, viewStates: new Map(), segCache: new Map(), shellData: {}, curSheet, status: (s) => said.push(s), busy: none, loadLibs: async () => {}, pdfLib: async () => lib,
    refreshAll: none, refreshToolbar: none, commitEdit: none, cancelOps: none, stopCompare: none, forgetText: none, rebuildSheets: () => { ST.sheets = files.flatMap((file) => file.pages.map((page) => ({ page, file }))); },
    syncAutosave: () => { for (const f of files) app.copies[f.name] = fileDirty(f) ? 'kept' : 'removed'; },   // as markupcraft.js decides it
    goTo: async (i) => { ST.cur = i; }, autoCloseOn: () => false, view: { clear: none }, ui: { file: { addEventListener: none }, busyText: {} },
    ask: async (title, text, buttons) => { asked.push(title); return app.reply(title, buttons); },
    host: { kind: 'desktop', save: write, saveAs: write, recentPicture: none },
    fileDirty, anyDirty, badgeFor: () => 8, legendOf: () => [], sheetList: () => [], layerList: () => [], shellPack: () => null,
    baseUi: { bytesFor: async (f) => { await reach('read'); return f.bytes; }, forget: none },
  };
  ST.notesUi = installNotes({ root: new Node('main'), store, view: {}, status: none, files: () => files, curSheet, sheetTitle: () => '', author: () => 'Ann', tname: (x) => x, clearSelection: none, dialog: async () => ({ key: 'cancel' }) });
  ST.fieldUi = installField({ root: new Node('main'), store, view: {}, find: () => null, status: none, busy: none, refresh: none, curSheet, curKey: () => curSheet()?.page.key, sheetByKey: (key) => ST.sheets.find((s) => s.page.key === key), libs: async () => ({ pdfjs, docOptions }) });
  // the values typed in a form: in the file's formEdits at once, its sheets marked a moment later or when flush() is called (form-ui.js)
  let typed = [];
  ST.formUi = { prepare: async () => 0, forget: none, flush: () => { for (const key of typed) store.dirtySheets.add(key); typed = []; } };
  app.type = (f, value) => { f.form = { fields: [] }; (f.formEdits ||= new Map()).set('Inspector', value); typed.push(f.id + ':0'); };
  store.on(() => ctx.syncAutosave());
  Object.assign(app, mountFiles(ctx));
  app.open = async (...names) => { await app.openFiles(names.map((name) => new File([PLAIN], name, { type: 'application/pdf' }))); store.change('draw', (tx) => { for (const f of files) tx.add(box(f, 0, 'first')); }); };
  return app;
}
const PLAIN = await (async () => {
  const d = await PDFLib.PDFDocument.create();
  for (let i = 0; i < 2; i++) d.addPage([612, 792]);
  d.getForm().createTextField('Inspector').addToPage(d.getPages()[0], { x: 40, y: 40, width: 120, height: 18 });
  return d.save({ useObjectStreams: false });
})();
let boxes = 0;
const box = (f, page, comment, more = {}) => makeMarkup({ type: 'rect', sheet: f.id + ':' + page, rect: [60, 60 + 30 * (boxes % 20), 160, 80 + 30 * (boxes++ % 20)], comment, author: 'Ann', ...more });
/** What a saved file holds, read by opening it. */
async function inside(bytes) {
  const a = app();
  await a.openFiles([new File([bytes], 'again.pdf', { type: 'application/pdf' })]);
  const f = a.files[0], of = (key) => +key.split(':')[1];
  const r = { marks: a.store.everything().map((m) => [of(m.sheet), m.comment, m.author, Math.round(m.rect[0]), m.scope || ''].join(' ')).sort(), scales: f.pages.map((pg) => a.store.calibrations.get(pg.key)?.label || ''), names: f.pages.map((pg) => a.store.sheetNames.get(pg.key)?.number || ''),
    records: [...a.store.records.values()].map((x) => x.title), bookmarks: f.bookmarks.map((b) => b.title), form: (await PDFLib.PDFDocument.load(bytes)).getForm().getTextField('Inspector').getText() || '' };
  await a.closeSet();
  return r;
}

// ---- every kind of change, at every moment of a save ----
const scale = presetCalibration(`1/4" = 1'-0"`, 48, 'ft-in');
const drawn = (a) => a.store.all().find((m) => m.comment === 'first').id;
const CHANGES = {   // what is changed, and how to see it in a file
  'a markup drawn': [(a, f) => a.store.change('draw', (tx) => tx.add(box(f, 1, 'meanwhile'))), (r) => r.marks.some((x) => x.includes('meanwhile'))],
  'a markup moved': [(a) => a.store.change('move', (tx) => tx.update(drawn(a), { rect: [200, 200, 300, 220] })), (r) => r.marks.some((x) => x.includes(' 200 '))],
  'a markup deleted': [(a) => a.store.change('delete', (tx) => tx.remove(drawn(a))), (r) => !r.marks.some((x) => x.includes('first'))],
  'the last step undone': [(a) => a.store.undo(), (r) => !r.marks.some((x) => x.includes('first'))],
  'a name given late': [(a) => a.store.amend([drawn(a)], { author: 'Ben' }), (r) => r.marks.some((x) => x.includes('first Ben'))],
  'a markup of another person in a shared session': [(a, f) => { const m = box(f, 1, 'from Cleo', { author: 'Cleo' }); a.store.markups.set(m.id, m); a.store.dirtySheets.add(m.sheet); a.store.emit('change', { ops: [] }); }, (r) => r.marks.some((x) => x.includes('from Cleo'))],   // as live.js applies it
  'a note': [(a, f) => a.store.change('note', (tx) => tx.add(box(f, 1, 'to myself', { scope: 'note' }))), (r) => r.marks.some((x) => x.includes('to myself') && x.endsWith(' note'))],
  'a scale': [(a, f) => a.store.change('scale', (tx) => tx.setCalibration(f.id + ':1', scale)), (r) => r.scales[1] === scale.label],
  'a sheet name': [(a, f) => a.store.change('name', (tx) => tx.setSheetName(f.id + ':1', { number: 'A-102', title: '' })), (r) => r.names[1] === 'A-102'],
  'a field record': [(a, f) => a.store.change('record', (tx) => tx.setRecord(makeRecord({ type: 'rfi', sheet: f.id + ':1', title: 'Which door?' }))), (r) => r.records.includes('Which door?')],
  'a bookmark': [(a, f) => { f.bookmarks = [{ title: 'Ground floor', page: 1, kids: [] }]; f.bookmarksEdited = true; for (const pg of f.pages) a.store.dirtySheets.add(pg.key); }, (r) => r.bookmarks.includes('Ground floor')],   // as bookmarks-ui.js marks it
  'a value typed in the form': [(a, f) => { a.type(f, 'Ann Lee'); a.ST.formUi.flush(); }, (r) => r.form === 'Ann Lee'],
};
const MOMENTS = { read: 'while the page edits are waited for', write: 'while the PDF is written', save: 'while the save dialog is open' };

section('Something changed while the file is saved stays unsaved until it is in a file');
for (const [what, [change, has]] of Object.entries(CHANGES)) for (const [moment, when] of Object.entries(MOMENTS)) {
  const a = app(), label = what + ' ' + when;
  await a.open('set.pdf');
  const f = a.files[0];
  let before = false;
  a.at(moment, () => { before = a.fileDirty(f); change(a, f); });
  await a.saveFiles('ask');
  const one = a.saved.length === 1 && await inside(a.saved[0]);
  ok(before && !a.waiting() && one && a.fileDirty(f) && a.copies['set.pdf'] === 'kept', label + ': the file was unsaved then, and still is when the save is done', { before, saved: a.saved.length, unsaved: [...a.store.dirtySheets], copies: a.copies });
  if (moment === 'save') ok(one && !has(one), label + ': it is not in the file (so this test looks at the right thing)', one);
  await a.saveFiles('ask');
  const two = a.saved.length === 2 && await inside(a.saved[1]);
  ok(two && has(two) && !a.fileDirty(f) && a.copies['set.pdf'] === 'removed', label + ': the next Save has it, and nothing is unsaved then', { two, unsaved: [...a.store.dirtySheets], copies: a.copies });
}

section('A save with nothing changed meanwhile, and one that does not come to a file');
{
  const a = app();
  await a.open('set.pdf');
  const f = a.files[0], first = [f.id + ':0'];
  await a.saveFiles('ask');
  ok(!a.fileDirty(f) && !a.store.dirtySheets.size && a.copies['set.pdf'] === 'removed', 'a plain save: nothing is unsaved', [...a.store.dirtySheets]);
  a.type(f, 'Ann Lee');
  await a.saveFiles('ask');
  a.ST.formUi.flush();
  ok((await inside(a.saved[1])).form === 'Ann Lee' && !a.fileDirty(f), 'a value typed just before Save is in the file, and does not count as unsaved afterwards', [...a.store.dirtySheets]);

  a.store.change('draw', (tx) => tx.add(box(f, 0, 'second')));
  for (const [answer, what] of [[{ ok: false, cancelled: true }, 'the save dialog is cancelled'], [{ ok: false, error: new Error('The disk is full') }, 'the host cannot write'], [new Error('No such folder'), 'the host throws']]) {
    const n = a.saved.length;
    a.answer = answer;
    await a.saveFiles('ask');
    ok(a.saved.length === n && same([...a.store.dirtySheets], first) && a.copies['set.pdf'] === 'kept', what + ': the file is as unsaved as it was', [...a.store.dirtySheets]);
    a.at('save', () => a.store.change('draw', (tx) => tx.add(box(f, 1, 'third'))));
    await a.saveFiles('ask');
    ok(a.saved.length === n && a.store.dirtySheets.has(f.id + ':0') && a.store.dirtySheets.has(f.id + ':1'), what + ': what was changed meanwhile is unsaved too', [...a.store.dirtySheets]);
    a.store.undo(); a.store.dirtySheets.delete(f.id + ':1');
  }
  a.answer = null;
  await a.saveFiles('ask');
  ok(!a.fileDirty(f) && (await inside(a.saved.at(-1))).marks.length === 2, 'saved after all', [...a.store.dirtySheets]);
}

section('Closing');
{
  const a = app();
  await a.open('set.pdf');
  const f = a.files[0];
  a.at('save', () => a.store.change('draw', (tx) => tx.add(box(f, 1, 'meanwhile'))));
  await a.saveFiles('ask');
  await a.closeSet();
  ok(a.files.length === 1 && a.asked.length === 1 && a.asked[0] === i18n.t('unsaved.title'), 'Close asks about what was changed while the file was saved', a.asked);
  a.reply = () => 'save';
  a.at('save', () => a.store.change('draw', (tx) => tx.add(box(f, 1, 'and once more'))));
  await a.closeSet();
  ok(a.files.length === 1 && a.fileDirty(f) && a.store.all().length === 3, '"Save first" does not close a file that was changed during that save', { open: a.files.length, marks: a.store.all().length });
  await a.closeSet();
  ok(a.files.length === 0 && (await inside(a.saved.at(-1))).marks.length === 3, 'and closes it once everything is in the file', a.files.length);
}

section('Several files in one go');
{
  const a = app();
  await a.open('a.pdf', 'b.pdf');
  const [A, B] = a.files;
  const order = [];
  a.at('save', () => {   // a.pdf is being saved: something is changed on both
    order.push('a'); a.store.change('draw', (tx) => { tx.add(box(A, 1, 'late in a')); tx.add(box(B, 1, 'early in b')); });
    a.at('save', () => { order.push('b'); a.store.change('draw', (tx) => tx.add(box(A, 0, 'later in a'))); });   // and while b.pdf is
  });
  await a.saveFiles('dirty');
  ok(order.join('') === 'ab' && a.store.dirtySheets.has(A.id + ':0') && a.store.dirtySheets.has(A.id + ':1') && !a.fileDirty(B) && a.copies['a.pdf'] === 'kept' && a.copies['b.pdf'] === 'removed', 'the file that was being saved is unsaved, the one whose turn came later has the change', { unsaved: [...a.store.dirtySheets], copies: a.copies });
  ok(!(await inside(a.saved[0])).marks.some((x) => x.includes('late')) && (await inside(a.saved[1])).marks.some((x) => x.includes('early in b')), 'as their files show');
  await a.saveFiles('dirty');
  ok(a.saved.length === 3 && !a.anyDirty() && (await inside(a.saved[2])).marks.length === 3, '"Every changed file" then saves the first one only', a.saved.length);
}

section('Save pressed again while a save is running');
for (const [last, label] of [['second', 'the second one is written last: everything is in the file'], ['first', 'the first one is written last, over the second: what only the second had is unsaved']]) {
  const a = app();
  await a.open('set.pdf');
  const f = a.files[0];
  let one, two, go1, go2;
  a.at('save', () => { one = true; return new Promise((r) => { go1 = r; }); });
  const first = a.saveFiles('ask');
  await until(() => one);
  a.store.change('draw', (tx) => tx.add(box(f, 1, 'meanwhile')));
  a.at('save', () => { two = true; return new Promise((r) => { go2 = r; }); });
  const second = a.saveFiles('ask');
  await until(() => two);
  if (last === 'second') { go1(); await first; go2(); await second; } else { go2(); await second; go1(); await first; }
  const there = (await inside(a.saved.at(-1))).marks.some((x) => x.includes('meanwhile'));
  ok(a.saved.length === 2 && there === (last === 'second') && a.fileDirty(f) === !there, label, { there, unsaved: [...a.store.dirtySheets] });
}

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
