#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
// lane: light
/**
 * What is changed while a file is being saved is not in the file that is written, so it stays unsaved: the file keeps its "changed"
 * mark, closing it asks, its recovery copy stays, and the next Save has it. Saving a large set takes many seconds, and in the
 * desktop app the time the save dialog is open counts too. The Pages commands write the file the same way and then read it back in
 * its own place: what is changed meanwhile is not thrown away with the file that is replaced, the pages stay as they were. Saving
 * and closing (files-ui.js), the Pages commands (pages-ui.js), the store (model.js), notes (notes-ui.js), field records
 * (field-ui.js) and the PDF itself (pdf-write.js, pdf-read.js, pages.js, forms.js) are the real modules; the screen and the host
 * are stood in for, and the stand-ins let something be changed at each moment of the work.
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
const { mountFiles } = await imp('files-ui.js'), { mountPages } = await imp('pages-ui.js'), { installNotes } = await imp('notes-ui.js');
const { installField } = await imp('field-ui.js'), { makeRecord } = await imp('records.js');
const { presetCalibration } = await imp('units.js');
const docOptions = { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts').replaceAll('\\', '/') + '/' };   // pdf.js wants the trailing "/", on Windows too
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);   // the page waits a frame between its busy message and the work

let pass = 0, fail = 0;
const ok = (c, label, detail) => { if (c) { pass++; if (VERBOSE) console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail).slice(0, 400) : '')); } };
const section = (s) => console.log('\n== ' + s);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const until = async (fn) => { for (let i = 0; i < 2000 && !fn(); i++) await new Promise((r) => setTimeout(r, 5)); if (!fn()) throw new Error('waited in vain: ' + fn); };

/** As much of an element as the notes panel and the Replace pages box build. */
class Node {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.dataset = {}; this.kids = []; this.value = ''; }
  setAttribute(k, v) { if (k === 'value' || k === 'id') this[k] = v; }
  addEventListener() {} querySelector() { return null; } querySelectorAll() { return []; }
  append(...list) { for (const c of list) this.kids.push(typeof c === 'string' ? { textContent: c } : c); }
  replaceChildren(...list) { this.kids = []; this.append(...list); }
  get lastChild() { return this.kids.at(-1); }
}
globalThis.document = { createElement: (tag) => new Node(tag) };
globalThis.window = {};
globalThis.IntersectionObserver = class { observe() {} disconnect() {} };
const byId = (list, id) => { for (const n of list) { const hit = n.id === id ? n : byId(n.kids || [], id); if (hit) return hit; } return null; };

/** The app round its open files. `at(moment, fn)`: fn runs once, the next time the app gets there. */
function app() {
  const none = () => {}, store = new Store(), files = [], saved = [], asked = [], hooks = new Map();
  let working = false;
  const reach = async (moment) => { const fn = hooks.get(moment); hooks.delete(moment); await fn?.(); };
  const lib = { ...PDFLib, PDFDocument: { create: (...a) => PDFLib.PDFDocument.create(...a), load: async (...a) => { await reach('write'); return PDFLib.PDFDocument.load(...a); } } };
  const ST = { libs: { pdfjs: { ...pdfjs, getDocument: (...a) => { reach('open'); return pdfjs.getDocument(...a); } }, docOptions }, sheets: [], cur: -1, sel: new Set(), fileSeq: 0 };
  const curSheet = () => ST.sheets[ST.cur] || null;
  const fileDirty = (f) => [...store.dirtySheets].some((k) => k.startsWith(f.id + ':')), anyDirty = () => files.some(fileDirty);   // as markupcraft.js has them
  const write = async ({ data }) => { const answer = app.answer; await reach('save'); if (answer instanceof Error) throw answer; if (answer) return answer; saved.push(data); return { ok: true, target: 'f' }; };
  const app = { ST, store, files, saved, asked, fileDirty, anyDirty, copies: {}, answer: null, reply: () => 'cancel', at: (moment, fn) => hooks.set(moment, fn), waiting: () => hooks.size };
  const ctx = {
    ST, store, files, viewStates: new Map(), segCache: new Map(), shellData: {}, curSheet, status: none, busy: (text) => { working = !!text; }, dl: none, loadLibs: async () => {}, pdfLib: async () => lib,
    refreshAll: none, refreshToolbar: none, commitEdit: none, cancelOps: none, stopCompare: none, forgetText: none, rebuildSheets: () => { ST.sheets = files.flatMap((file) => file.pages.map((page) => ({ page, file }))); },
    syncAutosave: () => { for (const f of files) app.copies[f.name] = fileDirty(f) ? 'kept' : 'removed'; },   // as markupcraft.js decides it
    goTo: async (i) => { ST.cur = i; }, autoCloseOn: () => false, view: { clear: none }, ui: { file: { addEventListener: none }, busyText: {} },
    ask: async (title, text) => { asked.push(title); app.told = text; return app.reply(); },
    $: () => ({ addEventListener: none, click: none, files: [], value: '' }), labelsOf: () => null,
    dialog: async ({ body, check }) => { await new Promise((r) => setTimeout(r, 150)); byId(body, 'mc-dlg-replace-pages').value = '1'; byId(body, 'mc-dlg-replace-keep').checked = false; check(); return { key: 'ok' }; },   // the box fills itself in first
    host: { kind: 'desktop', save: write, saveAs: write, recentPicture: none },
    fileDirty, anyDirty, badgeFor: () => 8, legendOf: () => [], sheetList: () => [], layerList: () => [], shellPack: () => null,
    baseUi: { bytesFor: async (f) => { await reach('read'); return f.bytes; }, forget: none },
  };
  ST.notesUi = installNotes({ root: new Node('main'), store, view: {}, status: none, files: () => files, curSheet, sheetTitle: () => '', author: () => 'Ann', tname: (x) => x, clearSelection: none, dialog: async () => ({ key: 'cancel' }), storage: { get: async () => undefined, set: async () => {} } });
  ST.fieldUi = installField({ root: new Node('main'), store, view: {}, find: () => null, status: none, busy: none, refresh: none, curSheet, curKey: () => curSheet()?.page.key, sheetByKey: (key) => ST.sheets.find((s) => s.page.key === key), libs: async () => ({ pdfjs, docOptions }) });
  // the values typed in a form: in the file's formEdits at once, its sheets marked a moment later or when flush() is called (form-ui.js)
  let typed = [];
  ST.formUi = { prepare: async () => 0, forget: none, flush: () => { for (const key of typed) store.dirtySheets.add(key); typed = []; } };
  app.type = (f, value) => { f.form = { fields: [] }; (f.formEdits ||= new Map()).set('Inspector', value); typed.push(f.id + ':0'); };
  store.on(() => ctx.syncAutosave());
  Object.assign(app, mountFiles(ctx));
  Object.assign(app, mountPages({ ...ctx, bake: app.bake }));
  app.settled = async () => { await new Promise((r) => setTimeout(r, 20)); await until(() => !working); await new Promise((r) => setTimeout(r, 20)); };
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
    records: [...a.store.records.values()].map((x) => x.title), bookmarks: f.bookmarks.map((b) => b.title), form: (await PDFLib.PDFDocument.load(bytes)).getForm().getTextField('Inspector').getText() || '', sealed: f.sealed?.length || 0 };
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

  a.store.change('draw', (tx) => { tx.add(box(A, 0, 'again')); tx.add(box(B, 0, 'again')); });
  a.at('save', async () => { a.ST.cur = a.ST.sheets.findIndex((s) => s.file === B); await a.pagesOp('page-move-down'); });
  await a.saveFiles('dirty');
  const r = await inside(a.saved[4]);
  ok(a.saved.length === 5 && a.files[1] !== B && !a.anyDirty() && r.marks.filter((x) => x.startsWith('1 ')).length === 2 && r.marks.some((x) => x.startsWith('0 early in b')), 'a file whose pages are moved while another one is saved is saved with its pages as they are now', r);

  a.store.change('draw', (tx) => { for (const f of a.files) tx.add(box(f, 0, 'the last one')); });
  a.reply = () => 'discard';
  a.at('save', () => a.closeSet());
  await a.saveFiles('dirty');
  ok(a.saved.length === 6 && !a.files.length, 'a set closed without saving while its first file is saved: the others are left alone, not written without their markups', a.saved.length);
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

section('Something changed while the pages of the file are changed: it is kept, and the pages stay as they were');
const second = (fn) => (a, f) => a.at('write', () => fn(a, f));   // the PDF writer reads the file twice: to write the markups, to move the pages
const BUSY = { read: 'while the page edits are waited for', write: 'while the markups are written', move: 'while the pages are moved', open: 'while the file is read back' };
for (const [what, [change, has]] of Object.entries(CHANGES)) for (const [moment, when] of Object.entries(BUSY)) {
  if (moment !== 'open' && what !== 'a markup drawn') continue;   // the last moment for every kind of change, every moment for one
  const a = app(), label = what + ' ' + when;
  await a.open('set.pdf');
  const f = a.files[0];
  a.at(moment === 'move' ? 'write' : moment, () => (moment === 'move' ? second(change) : change)(a, f));
  await a.pagesOp('page-move-down');
  ok(!a.waiting() && a.files.length === 1 && a.files[0] === f && a.fileDirty(f) && same(a.asked, [i18n.t('pages.failed')]) && a.told === i18n.t('pages.err.changed'), label + ': the pages were not moved, and a message says why', { asked: a.asked, told: a.told });
  await a.pagesOp('page-move-down');
  ok(a.asked.length === 1 && a.files[0] !== f, label + ': done again, they are', a.told);
  await a.saveFiles('ask');
  const r = await inside(a.saved[0]), turned = { ...r, scales: r.scales.toReversed(), names: r.names.toReversed() };
  ok(has(turned) && r.marks.every((x) => !x.includes('first') || x.startsWith('1 ')), label + ': the change is in the file, on its page', r);
}
{
  const a = app();
  await a.open('set.pdf');
  const f = a.files[0];
  a.type(f, 'Ann Lee');
  await a.pagesOp('page-move-down');
  ok(!a.asked.length && a.files[0] !== f, 'a value typed just before is no reason to leave the pages as they were', a.told);
}
{
  const a = app();
  await a.open('set.pdf');
  const f = a.files[0];
  a.at('open', () => a.type(f, 'Ann Lee'));
  await a.pagesOp('page-move-down');
  ok(a.files[0] === f && f.formEdits.get('Inspector') === 'Ann Lee' && a.told === i18n.t('pages.err.changed'), 'a value typed just before the file is read back, its sheet not marked yet: it is kept, and the pages stay', a.told);
  await a.pagesOp('page-move-down');
  await a.saveFiles('ask');
  ok(a.files[0] !== f && (await inside(a.saved[0])).form === 'Ann Lee', 'done again, the pages are moved and the value is in the file', a.told);
}
for (const late of [false, true]) {
  const a = app();
  await a.open('set.pdf');
  const f = a.files[0];
  let two;
  a.at('write', () => { if (late) a.store.change('draw', (tx) => tx.add(box(f, 1, 'meanwhile'))); two = a.pagesOp('page-move-down'); });
  await a.pagesOp('page-move-down');
  await two;
  const marks = a.store.all().map((m) => m.comment + m.sheet.slice(2)).sort().join();
  if (late) ok(a.files[0] === f && marks === 'first:0,meanwhile:1' && same(a.asked, [i18n.t('pages.failed')]), 'something changed, and a second page command before the first is done: the change is kept, and the pages stay', { marks, asked: a.asked });
  else ok(a.files.length === 1 && a.files[0] !== f && marks === 'first:1' && !a.asked.length, 'a second page command before the first is done: the pages are changed once', { marks, asked: a.asked });
  await a.pagesOp('page-move-up');
  ok(a.asked.length === (late ? 1 : 0), 'and they can be changed again afterwards', a.told);
}
{
  const a = app();
  await a.open('set.pdf');
  a.at('save', () => a.pagesOp('page-move-down'));
  await a.saveFiles('ask');
  ok(!a.asked.length && a.store.all()[0].sheet === 'f1:1' && a.fileDirty(a.files[0]), 'pages moved while the file is saved are unsaved', [...a.store.dirtySheets]);
}

section('Pages replaced, and Undo and Redo of it, with something changed meanwhile');
{
  const a = app(), marks = () => a.store.all().map((m) => m.comment).sort().join();
  const late = (comment) => () => a.store.change('draw', (tx) => tx.add(box(a.files[0], 1, comment)));
  const replace = async () => { const job = a.pagesOp('page-replace'); await until(() => a.ST.insertPick); a.ST.insertPick(new File([PLAIN], 'revised.pdf', { type: 'application/pdf' })); await job; };
  const step = async (way) => { a.store[way](); await a.settled(); };
  await a.open('set.pdf');
  a.ST.cur = 0;
  const f = a.files[0];
  a.at('write', late('one'));
  await replace();
  ok(a.files[0] === f && marks() === 'first,one' && a.told === i18n.t('pages.err.changed'), 'Replace: the change is kept and the page stays', [marks(), a.told]);
  a.told = '';
  await replace();
  ok(a.files[0] !== f && marks() === 'one' && !a.told && a.store.canUndo, 'done again, the page is replaced', [marks(), a.told]);
  a.at('open', late('two'));
  await step('undo');
  ok(marks() === 'one,two' && a.told === i18n.t('pages.err.changed') && a.store.undoStack.length === 2 && !a.store.canRedo, 'Undo: the change is kept, the page stays replaced, and both can still be undone', [marks(), a.told, a.store.undoStack.map((s) => s.label)]);
  a.told = '';
  await step('undo');
  ok(marks() === 'one' && !a.told, 'Undo takes the change back first', [marks(), a.told]);
  await step('undo');
  ok(marks() === 'first,one' && !a.told && a.store.canRedo && !a.store.canUndo, 'and then puts the old page back', [marks(), a.told]);
  a.at('open', late('three'));
  await step('redo');
  ok(marks() === 'first,one,three' && a.told === i18n.t('pages.err.changed') && a.store.undoStack.length === 1 && !a.store.canRedo, 'Redo: the change is kept and the old page stays', [marks(), a.told, a.store.undoStack.map((s) => s.label)]);
  await a.saveFiles('ask');
  ok(!a.anyDirty() && (await inside(a.saved[0])).marks.length === 3, 'and all of it is saved', [...a.store.dirtySheets]);

  // what is not a step on the history (a bookmark, another person's markup) leaves Redo where it is: pressed before the Undo is done, there is nothing to redo
  await replace();
  const g = a.files[0];
  a.at('open', () => { CHANGES['a bookmark'][0](a, g); a.store.redo(); });
  await step('undo');
  ok(a.files[0] === g && g.bookmarks.length === 1 && a.told === i18n.t('pages.err.changed') && a.store.undoStack.length === 1 && !a.store.canRedo, 'Undo, a bookmark and Redo right after each other: the bookmark is kept and the page stays replaced', [a.told, g.bookmarks.length, a.store.undoStack.length]);
}

section('A host that keeps the private notes itself: it is written after the PDF, and can refuse');
for (const refuses of [false, true]) {
  const kept = new Map(), a = app(), what = refuses ? 'the store refuses' : 'the store takes them';
  let during = null;   // runs once, while the store is written
  window.ccPrivateNotesStore = { read: async (uid) => kept.get(uid) || [], write: async (uid, blobs) => { const fn = during; during = null; fn?.(); if (refuses) throw new Error('read-only'); kept.set(uid, blobs); } };
  await a.open('set.pdf');
  const f = a.files[0], draw = (comment, more) => a.store.change('draw', (tx) => tx.add(box(f, 1, comment, more)));
  await a.ST.notesUi.keychain.unlock('a passphrase for this test', { remember: false, blobs: [] });
  draw('for me only', { scope: 'private' });
  during = () => draw('meanwhile');
  await a.saveFiles('ask');
  const has = async (i, word) => (await inside(a.saved[i])).marks.some((x) => x.includes(word));
  if (!refuses) {
    ok(a.saved.length === 1 && kept.size === 1 && !(await has(0, 'meanwhile')) && a.fileDirty(f) && a.copies['set.pdf'] === 'kept', what + ': a markup drawn while it is written is not in the PDF, and is unsaved', { saved: a.saved.length, kept: kept.size, unsaved: [...a.store.dirtySheets] });
    await a.saveFiles('ask');
    ok(await has(1, 'meanwhile') && !a.fileDirty(f) && a.copies['set.pdf'] === 'removed', what + ': the next Save has it', [...a.store.dirtySheets]);
  } else {
    ok(a.saved.length === 2 && await has(1, 'meanwhile') && (await inside(a.saved[0])).sealed === 0 && (await inside(a.saved[1])).sealed === 1 && !a.fileDirty(f), what + ': the PDF is written again with the notes, and with a markup drawn meanwhile', { saved: a.saved.length, unsaved: [...a.store.dirtySheets] });
    during = () => a.at('save', () => draw('later still'));
    await a.saveFiles('ask');
    ok(a.saved.length === 4 && !(await has(3, 'later still')) && a.fileDirty(f) && a.copies['set.pdf'] === 'kept', what + ': a markup drawn during that second writing is unsaved', { saved: a.saved.length, unsaved: [...a.store.dirtySheets] });
    a.answer = null;
    during = () => { a.answer = { ok: false, cancelled: true }; };
    await a.saveFiles('ask');
    ok(a.saved.length === 5 && a.fileDirty(f) && a.copies['set.pdf'] === 'kept', what + ', and the second writing does not come to a file: everything is as unsaved as it was', [...a.store.dirtySheets]);
  }
}
delete window.ccPrivateNotesStore;

section('A file with nothing unsaved: its private note, sealed in the PDF by a browser, goes to the host\u2019s store when it is saved');
{
  const PASS = 'a passphrase for this test', kept = new Map(), web = app();
  await web.open('set.pdf');
  await web.ST.notesUi.keychain.unlock(PASS, { remember: false, blobs: [] });
  web.store.change('draw', (tx) => tx.add(box(web.files[0], 0, 'for me only', { scope: 'private' })));
  await web.saveFiles('ask');
  let refuses = true, during = null;
  window.ccPrivateNotesStore = { read: async (uid) => kept.get(uid) || [], write: async (uid, blobs) => { const fn = during; during = null; await fn?.(); if (refuses) throw new Error('read-only'); kept.set(uid, blobs); } };
  const again = async () => {
    const a = app();
    await a.openFiles([new File([web.saved[0]], 'set.pdf', { type: 'application/pdf' })]);
    await a.ST.notesUi.keychain.unlock(PASS, { remember: false, blobs: a.files[0].sealed });
    return await a.ST.notesUi.adopt(a.files[0]) === 1 && !a.anyDirty() && a;
  };
  for (const [answer, what] of [[{ ok: false, cancelled: true }, 'is cancelled'], [{ ok: false, error: new Error('The disk is full') }, 'fails'], [new Error('No such folder'), 'throws']]) {
    const a = await again();
    during = () => { a.answer = answer; };
    await a.saveFiles('ask');
    ok(a.saved.length === 1 && !(await inside(a.saved[0])).sealed && !kept.size && a.anyDirty() && a.copies['set.pdf'] === 'kept', 'the store refuses, and the second writing ' + what + ': the note is in no file, so the file is unsaved', [...a.store.dirtySheets]);
    a.answer = null;
    await a.saveFiles('ask');
    ok(a.saved.length === 3 && (await inside(a.saved[2])).sealed === 1 && !a.anyDirty(), 'and the next Save has it', [...a.store.dirtySheets]);
  }
  {
    const a = await again();
    during = () => a.closeSet();
    await a.saveFiles('ask');
    ok(a.asked[0] === i18n.t('unsaved.title') && a.files.length === 1 && a.saved.length === 2 && (await inside(a.saved[1])).sealed === 1 && !a.anyDirty(), 'Close while the store is written: it asks, as the store can still refuse', a.asked);
  }
  refuses = false;
  {
    const a = await again();
    during = () => a.store.change('draw', (tx) => tx.add(box(a.files[0], 0, 'meanwhile')));
    await a.saveFiles('ask');
    ok(kept.size === 1 && a.anyDirty(), 'a markup drawn on the same sheet while the store is written is unsaved', [...a.store.dirtySheets]);
    await a.saveFiles('ask');
    const before = JSON.stringify([...kept]);
    a.at('read', () => a.closeSet());
    await a.saveFiles('ask');
    ok(a.saved.length === 2 && !a.files.length && !a.asked.length && JSON.stringify([...kept]) === before, 'closed while the file is read: it is not written without its markups, and the store keeps its notes', { saved: a.saved.length, asked: a.asked });
  }
  {
    const a = await again();
    let go;
    a.at('save', () => new Promise((r) => { go = r; }));
    const first = a.saveFiles('ask');
    await until(() => go);
    a.store.change('draw', (tx) => tx.add(box(a.files[0], 1, 'meanwhile')));
    await a.saveFiles('ask');
    const clean = !a.anyDirty();
    go();
    await first;
    ok(clean && a.saved.length === 2 && !(await inside(a.saved[1])).marks.some((x) => x.includes('meanwhile')) && a.anyDirty(), 'Save pressed twice, and the first one is written last, over the second: what only the second had is unsaved', [...a.store.dirtySheets]);
  }
  {
    const a = await again();
    a.at('read', () => a.pagesOp('page-move-down'));
    await a.saveFiles('ask');
    const form = (await PDFLib.PDFDocument.load(a.saved[0])).getPages().findIndex((p) => p.node.Annots()?.asArray().some((x) => String(p.doc.context.lookup(x).get(PDFLib.PDFName.of('Subtype'))) === '/Widget'));
    ok(a.saved.length === 1 && form === 1 && (await inside(a.saved[0])).marks[0].startsWith('1 first'), 'a page moved while the file is read: its markups are on it in the file', { form, marks: (await inside(a.saved[0])).marks });
  }
}
delete window.ccPrivateNotesStore;

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
