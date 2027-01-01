#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
// lane: light
/**
 * Pages > Replace pages, Undo and Redo: the notes, the private notes and the field records are written in a file by page number, not on
 * its pages. Undo puts each of them back on the page it was on, whatever number of pages came in for how many; Redo puts them where the
 * replacement had put them. Opening and saving (files-ui.js), the Pages commands (pages-ui.js), notes (notes-ui.js), field records
 * (field-ui.js) and the PDF itself (pages.js, pdf-read.js, pdf-write.js) are the real modules; only the screen, and the store a host
 * keeps private notes in, are stood in for. That store is only written when a file was saved, and a PDF keeps the name its notes have there
 * when it is saved without one, as in a browser: the last sections.
 *   node bin/test-markupcraft-replace-undo.mjs [--verbose]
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
const { Store, makeMarkup, clone } = await imp('model.js');
const { mountFiles } = await imp('files-ui.js'), { mountPages } = await imp('pages-ui.js'), { installNotes } = await imp('notes-ui.js');
const { installField } = await imp('field-ui.js'), { makeRecord } = await imp('records.js'), { writeOutline } = await imp('bookmarks.js');
const docOptions = { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts').replaceAll('\\', '/') + '/' };   // pdf.js wants the trailing "/", on Windows too
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);   // the page waits a frame between its busy message and the work

let pass = 0, fail = 0;
const ok = (c, label, detail) => { if (c) { pass++; if (VERBOSE) console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail).slice(0, 600) : '')); } };
const section = (s) => console.log('\n== ' + s);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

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

const PASS = 'a passphrase for this test';
/** The app round its open files: its store, and the real modules that open, save and change them. `keys`: where the passphrase's keys are remembered. */
function app({ keys = null, author = 'Ann' } = {}) {
  const none = () => {}, store = new Store(), files = [], saved = [], asked = [], told = [], picked = [], me = { disk: null };   // disk: what a save answers in place of writing
  const put = async ({ data }) => { const r = me.disk?.(); if (r) return r; saved.push(data); return { ok: true, target: 'f' }; };
  const ST = { libs: { pdfjs, docOptions }, sheets: [], cur: -1, sel: new Set(), fileSeq: 0 };
  const curSheet = () => ST.sheets[ST.cur] || null;
  let box = null, working = false;
  const ctx = {
    ST, store, files, viewStates: new Map(), segCache: new Map(), shellData: {}, curSheet, status: none, busy: (text) => { working = !!text; }, loadLibs: async () => {}, pdfLib: async () => { await wait(1); return PDFLib; }, dl: none,   // other work gets its turn while a PDF is read, as in a browser
    refreshAll: none, refreshToolbar: none, commitEdit: none, cancelOps: none, stopCompare: none, forgetText: none, syncAutosave: none, rebuildSheets: () => { ST.sheets = files.flatMap((file) => file.pages.map((page) => ({ page, file }))); },
    goTo: async (i) => { ST.cur = i; }, autoCloseOn: () => false, view: { clear: none },
    ui: { file: { addEventListener: none }, busyText: {} }, $: () => ({ addEventListener: none, click: none, files: [], value: '' }),
    ask: async (title, text) => { (title === i18n.t('pnotes.unfiled.title') ? told : asked).push(title + ': ' + text); return 'cancel'; }, pickedSheets: () => picked,
    dialog: async ({ body, check }) => { await wait(150); byId(body, 'mc-dlg-replace-pages').value = box.pages; byId(body, 'mc-dlg-replace-keep').checked = box.keep; check(); return { key: 'ok' }; },   // the box fills itself in first
    host: { kind: 'desktop', save: put, saveAs: put },
    fileDirty: () => true, anyDirty: () => false, badgeFor: () => 8, legendOf: () => [], sheetList: () => [], layerList: () => [], shellPack: () => null,
    labelsOf: (f) => f.pages.map((pg) => store.sheetNames.get(pg.key)?.number || pg.label || ''),
    baseUi: { bytesFor: async (f) => f.bytes, forget: none },
  };
  ST.notesUi = installNotes({ root: new Node('main'), store, view: {}, status: none, files: () => files, curSheet, sheetTitle: () => '', author: () => author, tname: (x) => x, clearSelection: none, storage: keys,
    dialog: async ({ body }) => { for (const n of body) if (n.tagName === 'INPUT') n.value = PASS; return { key: 'ok' }; } });
  ST.fieldUi = installField({ root: new Node('main'), store, view: {}, find: () => null, status: none, busy: none, refresh: none, curSheet, curKey: () => curSheet()?.page.key, sheetByKey: (key) => ST.sheets.find((s) => s.page.key === key), libs: async () => ({ pdfjs, docOptions }) });
  const { openFiles, closeSet, saveFiles, bake } = mountFiles(ctx);
  const { pagesOp } = mountPages({ ...ctx, bake });
  const file = (name) => files.find((f) => f.name === name);
  /** The work is done, and the private notes have come in: they do a moment after their file. */
  const settled = async () => { for (let quiet = 0, n = 0; quiet < 6 && n < 3000; quiet = working ? 0 : quiet + 1, n++) await wait(10); if (asked.length) throw new Error(asked.join()); };
  const text = (m) => m.text || m.comment;
  return Object.assign(me, {
    ST, store, files, saved, asked, told, notes: ST.notesUi, closeSet, settled, openFiles,
    bake: (name, how) => bake(file(name), PDFLib, how),
    /** A command of the Pages menu, on page `at`. */
    pages: async (name, at, kind) => { ST.cur = ST.sheets.findIndex((s) => s.file.name === name && s.page.index === at); await pagesOp(kind); await settled(); },
    open: async (...list) => { await openFiles(list.map(([name, bytes]) => new File([bytes], name, { type: 'application/pdf' }))); await settled(); },
    /** What a file holds, page by page: its markups of every kind and its records, each with its id; and the names, scales, labels and bookmarks of its pages. */
    whole: (name) => {
      const f = file(name), page = (key) => +key.split(':')[1], mine = (x) => x.sheet.startsWith(f.id + ':');
      return { pages: f.pages.length, marks: store.everything().filter(mine).map((m) => [page(m.sheet), text(m), m.scope || '', m.id]).sort(),
        records: [...store.records.values()].filter(mine).map((r) => [page(r.sheet), r.title, r.removed ? 'removed' : '', r.id]).sort(),
        names: f.pages.map((pg) => store.sheetNames.get(pg.key) || null), scales: f.pages.map((pg) => store.calibrations.get(pg.key) || null),
        labels: f.pages.map((pg) => pg.label), titles: f.pages.map((pg) => pg.title), bookmarks: f.bookmarks };
    },
    save: async (name) => { ST.cur = ST.sheets.findIndex((s) => s.file.name === name); const all = files.splice(0); files.push(all.find((f) => f.name === name)); try { await saveFiles('all'); } finally { files.splice(0, files.length, ...all); } await settled(); return saved.at(-1); },
    /** Pages > Replace pages from a PDF: `count` pages from `at`, by the pages typed in the box, with or without the markups. */
    replace: async (name, at, count, bytes, pages, keep) => {
      const run = ST.sheets.filter((s) => s.file.name === name && s.page.index >= at && s.page.index < at + count);
      ST.cur = ST.sheets.indexOf(run[0]); if (count > 1) picked.push(...run); box = { pages, keep };
      const job = pagesOp('page-replace');
      for (let i = 0; i < 100 && !ST.insertPick; i++) await wait(5);
      ST.insertPick(new File([bytes], 'revised.pdf', { type: 'application/pdf' }));
      await job; picked.length = 0; await settled();
    },
    undo: async () => { store.undo(); await settled(); },
    redo: async () => { store.redo(); await settled(); },
  });
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** Where a and b differ, for the message of a failed check. */
const diff = (a, b) => Object.keys(a).filter((k) => !same(a[k], b[k])).map((k) => [k, a[k], b[k]]);

// ---- the files: five sheets with labels and bookmarks; and a revised PDF of three sheets, the same size ----
const pdf = async (n, more) => { const d = await PDFLib.PDFDocument.create(); for (let i = 0; i < n; i++) d.addPage([612, 792]); more?.(d); return d.save({ useObjectStreams: false }); };
const plain = await pdf(5, (d) => {
  const { PDFName, PDFHexString } = PDFLib;
  d.catalog.set(PDFName.of('PageLabels'), d.context.obj({ Nums: [0, 1, 2, 3, 4].flatMap((i) => [i, d.context.obj({ P: PDFHexString.fromText('A-10' + (i + 1)) })]) }));
  writeOutline(PDFLib, d, [0, 1, 2, 3, 4].map((i) => ({ title: 'Sheet ' + (i + 1), page: i, children: i === 1 ? [{ title: 'Detail', page: 3, children: [] }] : [] })));
});
const revised = await pdf(3);
const mk = (f) => makeMarkup({ type: 'rect', rect: [100, 100, 200, 160], author: 'Ann', created: '2026-12-01T10:00:00Z', ...f });
let kept;
const keys = { get: async () => kept, set: async (x) => { kept = x; }, clear: async () => { kept = undefined; } };
/** On every sheet a markup, a note, a private note and a record; a removed record; a typed name; two scales. */
const fill = async (a) => {
  await a.notes.ensureOpen();
  a.store.change('draw', (tx) => {
    a.files[0].pages.forEach(({ key }, i) => {
      tx.add(mk({ id: 'mc-m' + i, sheet: key, comment: 'mark ' + i }));
      tx.add(mk({ id: 'mc-n' + i, sheet: key, type: 'text', text: 'note ' + i, scope: 'note' }));
      tx.add(mk({ id: 'mc-p' + i, sheet: key, type: 'text', text: 'private ' + i, scope: 'private' }));
      tx.setRecord(makeRecord({ id: 'mc-r' + i, type: ['rfi', 'submittal', 'log'][i % 3], sheet: key, title: 'record ' + i }));
    });
    tx.setRecord({ ...makeRecord({ id: 'mc-gone', type: 'rfi', sheet: 'f1:4', title: 'taken back' }), removed: '2026-12-02T10:00:00Z' });
    tx.setSheetName('f1:3', { number: 'S-9', title: 'Roof' });
    tx.setCalibration('f1:0', { mmPerPt: 17.5, unit: 'mm', label: '1:50' });
    tx.setCalibration('f1:4', { mmPerPt: 35, unit: 'm', label: '1:100' });
  });
};
const set = await (async () => { const a = app({ keys }); await a.open(['set.pdf', plain]); await fill(a); return a.save('set.pdf'); })();
const opened = async (bytes) => { const a = app({ keys }); await a.open(['set.pdf', bytes]); return a; };
const AS_SAVED = (await opened(set)).whole('set.pdf');
ok(AS_SAVED.marks.length === 15 && AS_SAVED.records.length === 6 && AS_SAVED.names[3]?.title === 'Roof' && AS_SAVED.scales.filter(Boolean).length === 2 && AS_SAVED.bookmarks.length === 5, 'the set for these checks has everything', AS_SAVED);

/** Where the page numbers go when `count` pages from `at` make way for `added`. */
const moved = (at, count, added, keep) => (k) => (k < at ? k : k >= at + count ? k - count + added : !keep ? -1 : added === count ? k : k === at ? at : -1);
/** [what, first page, how many go, pages of the revised PDF, how many come in, keep the markups] */
const CASES = [
  ['one page by two', 0, 1, '1-2', 2, true], ['one page by two, its markups left off', 1, 1, '1-2', 2, false],
  ['two pages by one', 1, 2, '3', 1, true], ['two pages by one, their markups left off', 2, 2, '3', 1, false],
  ['two pages by two, their markups left off', 0, 2, '1-2', 2, false], ['the last two pages by three', 3, 2, 'all', 3, true], ['all the pages by one', 0, 5, '1', 1, false],
];
const texts = (w) => [...w.marks.map((x) => x[0] + ' ' + x[1]), ...w.records.map((x) => x[0] + ' ' + x[1])].sort();
const expected = (map) => [...[0, 1, 2, 3, 4].flatMap((i) => ['mark', 'note', 'private', 'record'].map((w) => [map(i), w + ' ' + i])), [map(4), 'taken back']].filter(([i]) => i >= 0).map(([i, w]) => i + ' ' + w).sort();

for (const [what, at, count, pages, added, keep] of CASES) {
  section(what[0].toUpperCase() + what.slice(1));
  const a = await opened(set), before = a.whole('set.pdf');
  await a.replace('set.pdf', at, count, revised, pages, keep);
  const after = a.whole('set.pdf');
  ok(after.pages === 5 - count + added && same(texts(after), expected(moved(at, count, added, keep))), 'replaced: everything is on its page', texts(after));
  await a.undo();
  ok(same(a.whole('set.pdf'), before), 'undone: the file as it was', diff(before, a.whole('set.pdf')));
  await a.redo();
  ok(same(a.whole('set.pdf'), after), 'redone: as it was replaced', diff(after, a.whole('set.pdf')));
  await a.undo();
  ok(same(a.whole('set.pdf'), before), 'undone again', diff(before, a.whole('set.pdf')));
  const back = (await opened(await a.save('set.pdf'))).whole('set.pdf');
  ok(same(back, AS_SAVED), 'saved after that and opened again: the same', diff(AS_SAVED, back));
}

section('Drawn after the replacement');
let a = await opened(set), before = a.whole('set.pdf');
await a.replace('set.pdf', 0, 1, revised, '1-2', true);
const after = a.whole('set.pdf');
a.store.change('draw', (tx) => { tx.add(mk({ id: 'mc-new', sheet: 'f1:1', type: 'text', text: 'new note', scope: 'note' })); tx.update('mc-n4', { text: 'changed' }); tx.update('mc-p4', { text: 'changed too' }); });
a.store.change('record', (tx) => { tx.setRecord({ ...clone(a.store.records.get('mc-r2')), title: 'answered' }); tx.setRecord(makeRecord({ id: 'mc-new-r', type: 'rfi', sheet: 'f1:5', title: 'new' })); });
a.store.undo(); a.store.undo();
ok(same(a.whole('set.pdf'), after), 'the edits undone: as it was replaced', diff(after, a.whole('set.pdf')));
await a.undo();
ok(same(a.whole('set.pdf'), before), 'the replacement undone: the file as it was', diff(before, a.whole('set.pdf')));
a.store.change('draw', (tx) => tx.add(mk({ id: 'mc-later', sheet: 'f1:4', type: 'text', text: 'later', scope: 'note' })));
const later = await opened(await a.save('set.pdf'));
ok(later.store.get('mc-later')?.sheet === 'f1:4' && later.store.get('mc-n4')?.sheet === 'f1:4' && later.store.records.get('mc-r4')?.sheet === 'f1:4', 'what is drawn after that is saved with the rest', later.whole('set.pdf'));

section('Undo and Redo pressed at once');
a = await opened(set);
await a.replace('set.pdf', 0, 1, revised, '1-2', true);
const { decrypt } = crypto.subtle;
for (const slow of [0, 150]) {   // and with private notes that take a while to open
  if (slow) crypto.subtle.decrypt = async (...x) => { await wait(slow); return decrypt.apply(crypto.subtle, x); };
  const how = slow ? 'private notes slow to open, ' : '', done = async () => { await a.settled(); await wait(2 * slow); };
  a.store.undo(); a.store.redo(); await done();
  ok(same(a.whole('set.pdf'), after), how + 'Undo, Redo: as it was replaced', diff(after, a.whole('set.pdf')));
  a.store.undo(); a.store.redo(); a.store.undo(); await done();
  ok(same(a.whole('set.pdf'), before), how + 'Undo, Redo, Undo: the file as it was', diff(before, a.whole('set.pdf')));
  a.store.redo(); await done();
  ok(same(a.whole('set.pdf'), after), how + 'and Redo still works', diff(after, a.whole('set.pdf')));
}
delete crypto.subtle.decrypt;

section('Two copies of the PDF open');
for (const name of ['set.pdf', 'copy.pdf']) {
  a = app({ keys });
  await a.open(['set.pdf', set]);
  await a.open(['copy.pdf', set]);
  const other = name === 'set.pdf' ? 'copy.pdf' : 'set.pdf', was = a.whole(name), there = a.whole(other);
  const marks = (n) => [a.whole(n).marks, a.whole(n).bookmarks, a.whole(n).scales];
  const here = marks(name);
  await a.replace(name, 1, 1, revised, '1-2', false);
  await a.undo(); await a.redo(); await a.undo();
  ok(same(marks(name), here), name + ' undone: its markups and notes as they were, under the ids they have here', diff(was, a.whole(name)));
  ok(same(a.whole(other).marks, there.marks), other + ' is not touched', diff(there, a.whole(other)));
  for (const n of [name, other]) { const back = (await opened(await a.save(n))).whole('set.pdf'); ok(same(back, AS_SAVED), n + ' saved and opened alone has everything', diff(AS_SAVED, back)); }
}

section('A private note of somebody else');
let bosKeys;
const bo = { keys: { get: async () => bosKeys, set: async (x) => { bosKeys = x; }, clear: async () => {} }, author: 'Bo' };
a = app(bo);
await a.open(['set.pdf', set]);
await a.notes.keychain.unlock('another passphrase, of Bo', { remember: true, blobs: [] });
a.store.change('private', (tx) => tx.add(mk({ id: 'mc-bo', sheet: 'f1:4', type: 'text', text: 'only for Bo', scope: 'private' })));
const boths = await a.save('set.pdf');
a = await opened(boths);
ok(a.files[0].sealed.length === 1 && same(a.whole('set.pdf').marks, AS_SAVED.marks), 'it stays sealed for the others', a.whole('set.pdf').marks);
await a.replace('set.pdf', 0, 2, revised, '1', false);
await a.undo();
const bos = app(bo);
await bos.open(['set.pdf', await a.save('set.pdf')]);
ok(bos.store.get('mc-bo')?.sheet === 'f1:4' && bos.files[0].sealed.length === 1, 'and is there for its writer, on its page, after an Undo and a save', bos.whole('set.pdf').marks);

section('A host that keeps the private notes itself');
const kept2 = new Map();
window.ccPrivateNotesStore = { read: async (uid) => clone(kept2.get(uid) || []), write: async (uid, blobs) => { kept2.set(uid, clone(blobs)); } };
a = app({ keys });
await a.open(['set.pdf', plain]);
await fill(a);
const filed = await a.save('set.pdf');
const [uid] = kept2.keys(), stored = () => JSON.stringify(kept2.get(uid)), stored0 = stored();
ok(kept2.size === 1 && a.files[0].notesUid === uid && same((await opened(filed)).whole('set.pdf'), AS_SAVED), 'the notes are in its store and come back with the file', (await opened(filed)).whole('set.pdf').marks);
for (const [what, at, count, pages, added, keep] of [CASES[0], CASES[3]]) {
  a = await opened(filed);
  before = a.whole('set.pdf');
  await a.replace('set.pdf', at, count, revised, pages, keep);
  const then = a.whole('set.pdf');
  ok(same(texts(then), expected(moved(at, count, added, keep))), what + ': everything is on its page', texts(then));
  await a.undo();
  ok(same(a.whole('set.pdf'), before), 'undone: the file as it was', diff(before, a.whole('set.pdf')));
  await a.redo();
  ok(same(a.whole('set.pdf'), then), 'redone: as it was replaced', diff(then, a.whole('set.pdf')));
  await a.undo();
  ok(same(a.whole('set.pdf'), before), 'undone again', diff(before, a.whole('set.pdf')));
  ok(stored() === stored0 && same((await opened(filed)).whole('set.pdf'), AS_SAVED), 'not saved: the PDF on disk still finds its notes where they are', diff(AS_SAVED, (await opened(filed)).whole('set.pdf')));
  // saved as replaced, then undone and saved again: the store follows each save
  await a.redo();
  const replaced = await opened(await a.save('set.pdf'));
  ok(kept2.size === 1 && same(texts(replaced.whole('set.pdf')), texts(then)), 'saved as replaced: the notes of the new pages', texts(replaced.whole('set.pdf')));
  a.store.change('private', (tx) => tx.add(mk({ id: 'mc-extra', sheet: 'f1:0', type: 'text', text: 'one more', scope: 'private' })));
  const more = await a.save('set.pdf'), storedMore = stored();
  a.store.undo();
  await a.undo();
  ok(stored() === storedMore && (await opened(more)).store.get('mc-extra')?.text === 'one more', 'undone and left unsaved: nothing goes from what was saved', (await opened(more)).whole('set.pdf').marks);
  const back = await opened(await a.save('set.pdf'));
  ok(same(back.whole('set.pdf'), AS_SAVED), 'undone and saved: the notes of the old pages', diff(AS_SAVED, back.whole('set.pdf')));
  kept2.set(uid, JSON.parse(stored0));
}
// a crash before the save: the recovery copy (its PDF and its notes) has the new pages, the store still the old ones
const { now } = Date;
for (const back of [0, 864e5]) {   // and on a computer whose clock was a day ahead at the last save
  Date.now = () => now() - back;
  a = await opened(filed);
  await a.replace('set.pdf', 0, 1, revised, '1-2', true);
  const { sealed } = await a.notes.stateFor(a.files[0]), found = app({ keys: { get: async () => undefined, set: async () => {} } });   // its passphrase is typed again
  Date.now = now;
  await found.open(['set.pdf', a.files[0].bytes]);
  await found.notes.restore(found.files[0], { sealed });
  await found.notes.ensureOpen();
  await found.settled();
  ok(same(found.whole('set.pdf').marks, after.marks), 'recovered after a crash' + (back ? ', the clock put back since the save' : '') + ': the private notes are on the new pages', diff(after, found.whole('set.pdf')));
}
// an older copy of the PDF: saved by somebody else, it still has the private notes inside, and the store got newer ones since
const byBo = app(bo);   // unlocked above, and remembered
await byBo.open(['set.pdf', set]);
byBo.store.change('add', (tx) => tx.add(mk({ id: 'mc-bo', sheet: 'f1:4', type: 'text', text: 'only for Bo', scope: 'private' })));
const older = await byBo.save('set.pdf');
a = await opened(older);
a.store.change('edit', (tx) => tx.update('mc-p4', { text: 'changed since' }));
await a.save('set.pdf');
ok((await opened(older)).store.get('mc-p4').text === 'changed since', 'an older copy of the PDF opened again: the newer private note of the store counts');
// all of them go with their pages: gone from the store as well, at the save and not before; Undo has them all the same
a = await opened(filed);
await a.replace('set.pdf', 0, 5, revised, '1', false);
ok(stored() === stored0, 'not saved yet: the store is as it was', JSON.parse(stored()).length);
await a.save('set.pdf');
ok(stored() === '[]', 'saved without its private notes: the store has none of them either', JSON.parse(stored()).length);
await a.undo();
const again = (await opened(await a.save('set.pdf'))).whole('set.pdf');
ok(same(again, AS_SAVED), 'undone and saved: they are all back', diff(AS_SAVED, again));
// a store that answers late: the pages are replaced, the file is saved, or the notes are locked, before the ones it keeps have come in
const host = window.ccPrivateNotesStore, { read } = host, one = (tx) => tx.add(mk({ id: 'mc-extra', sheet: 'f1:0', type: 'text', text: 'one more', scope: 'private' }));
const withOne = [...AS_SAVED.marks, [0, 'one more', 'private', 'mc-extra']].sort();
const late = async (work) => {
  kept2.set(uid, JSON.parse(stored0));
  let answer;
  host.read = async (id) => { await new Promise((r) => { answer = r; }); return read(id); };
  a = await opened(filed);
  host.read = read;
  const job = work();
  await wait(500); answer(); await job; await a.settled();
};
await late(() => a.replace('set.pdf', 0, 1, revised, '1-2', true));
ok(same(a.whole('set.pdf'), after), 'replaced before the store has answered: everything is on its page', diff(after, a.whole('set.pdf')));
await a.undo();
let late1 = (await opened(await a.save('set.pdf'))).whole('set.pdf');
ok(same(late1, AS_SAVED), 'undone and saved: the file as it was', diff(AS_SAVED, late1));
await late(async () => { a.store.change('private', one); await a.save('set.pdf'); });
late1 = (await opened(filed)).whole('set.pdf').marks;
ok(same(late1, withOne), 'saved before the store has answered: it has the old ones and the new one', late1);
await late(async () => { a.store.change('private', one); await a.notes.lock(); });
await a.notes.ensureOpen();
ok(same(a.whole('set.pdf').marks, withOne), 'locked before the store has answered: all of them open again', a.whole('set.pdf').marks);
// a store that cannot be read: it is not written either, and what is new waits in the PDF
const broken = async (work) => { kept2.set(uid, JSON.parse(stored0)); host.read = async () => { throw new Error('no answer'); }; a = await opened(filed); await work(); host.read = read; };
let unread;
await broken(async () => { a.store.change('private', one); unread = await a.save('set.pdf'); });
const readAgain = await opened(unread);
ok(stored() === stored0 && same(readAgain.whole('set.pdf').marks, withOne), 'saved while the store cannot be read: it is as it was, and the new note is there with the old ones', readAgain.whole('set.pdf').marks);
await readAgain.save('set.pdf');
ok(same((await opened(filed)).whole('set.pdf').marks, withOne), 'and in the store after the next save', (await opened(filed)).whole('set.pdf').marks);
await broken(async () => { a.store.change('private', one); await a.notes.lock(); unread = await a.save('set.pdf'); await a.notes.ensureOpen(); });
ok(stored() === stored0 && same((await opened(unread)).whole('set.pdf').marks, withOne), 'locked and saved while it cannot be read: the same', (await opened(unread)).whole('set.pdf').marks);
await broken(() => a.replace('set.pdf', 0, 1, revised, '1-2', true));
await a.undo();
late1 = (await opened(await a.save('set.pdf'))).whole('set.pdf');
ok(same(late1, AS_SAVED), 'replaced while it cannot be read, then undone and saved: the file as it was', diff(AS_SAVED, late1));

/** What a saved PDF has for its notes; `any`: null when there is nothing. */
const entry = async (bytes, any) => {
  const doc = await PDFLib.PDFDocument.load(bytes, { updateMetadata: false }), at = doc.catalog.get(PDFLib.PDFName.of('MarkupCraftNotes'));
  return at ? JSON.parse(new TextDecoder().decode(PDFLib.decodePDFRawStream(doc.context.lookup(at)).decode())) : any ? null : { sealed: [] };
};
/** The same PDF in a browser, which has no store. */
const inBrowser = async (work) => { delete window.ccPrivateNotesStore; try { return await work(); } finally { window.ccPrivateNotesStore = host; } };
const reset = () => { kept2.clear(); kept2.set(uid, JSON.parse(stored0)); };
const mine = (w) => w.marks.filter((x) => x[2] === 'private').map((x) => x[0] + ' ' + x[1]);
const ALL = [0, 1, 2, 3, 4].map((i) => i + ' private ' + i), stillThere = async (what) => ok(stored() === stored0 && same((await opened(filed)).whole('set.pdf'), AS_SAVED), what + ': the PDF it was made from still has all of its own', mine((await opened(filed)).whole('set.pdf')));

section('Saved in a browser, which has no such store, and back');
reset();
let web = await inBrowser(async () => { a = await opened(filed); a.store.change('private', one); return a.save('set.pdf'); });
ok((await entry(web)).uid === uid && (await entry(web)).sealed.length === 1 && !JSON.stringify(await entry(web)).includes('one more'), 'the PDF keeps the name of its notes, the new one is sealed in it', await entry(web));
a = await opened(web);
ok(same(a.whole('set.pdf').marks, withOne), 'back in the desktop app: the old ones and the new one', a.whole('set.pdf').marks);
a.store.change('edit', (tx) => { tx.remove('mc-p1'); tx.update('mc-p2', { text: 'changed' }); });
let desk = await a.save('set.pdf');
const now2 = mine((await opened(desk)).whole('set.pdf'));
ok(same(now2, ['0 one more', '0 private 0', '2 changed', '3 private 3', '4 private 4']) && !(await entry(desk)).sealed.length, 'saved there: they are in the store as they are now', now2);
await stillThere('one deleted and one changed in the copy');
const names = kept2.size;
await a.save('set.pdf');
ok(kept2.size === names, 'and saved once more: under the same name', kept2.size);
kept2.delete((await entry(desk)).uid);   // the project was closed without being saved: what it was given since is gone
ok(same(mine((await opened(desk)).whole('set.pdf')), ALL), 'the store does not have them under that name: the older ones are found');
reset();
desk = await (async () => { a = await opened(web); a.store.change('delete', (tx) => { for (const m of a.store.everything()) if (m.scope === 'private') tx.remove(m.id); }); return a.save('set.pdf'); })();
ok(!mine((await opened(desk)).whole('set.pdf')).length, 'all of them deleted in the copy: they stay deleted', mine((await opened(desk)).whole('set.pdf')));
await stillThere('all deleted in the copy');
// by somebody who has no private notes there, twice; then by somebody whose own store knows nothing of this PDF
web = await inBrowser(async () => { let b = filed; for (let i = 0; i < 2; i++) { a = app(bo); await a.open(['set.pdf', b]); a.store.change('draw', (tx) => tx.add(mk({ id: 'mc-b' + i, sheet: 'f1:0', comment: 'by Bo' }))); b = await a.save('set.pdf'); } return b; });
ok(same(mine((await opened(web)).whole('set.pdf')), ALL), 'saved by somebody else in a browser: its writer has all of them', mine((await opened(web)).whole('set.pdf')));
const elsewhere = new Map(), bosHost = { read: async (id) => clone(elsewhere.get(id) || []), write: async (id, blobs) => { elsewhere.set(id, clone(blobs)); } };
const bySomebody = async (bytes, work) => { window.ccPrivateNotesStore = bosHost; try { a = app(bo); await a.open(['set.pdf', bytes]); work?.(); return [await a.save('set.pdf'), mine(a.whole('set.pdf'))]; } finally { window.ccPrivateNotesStore = host; } };
for (const [what, from] of [['a PDF of the desktop app', filed], ['a PDF saved in a browser', web]]) {
  elsewhere.clear();
  let [theirs] = await bySomebody(from);
  ok(!elsewhere.size && same(mine((await opened(theirs)).whole('set.pdf')), ALL), what + ' saved with another project: its writer still has all of them', [elsewhere.size, mine((await opened(theirs)).whole('set.pdf'))]);
  [theirs] = await bySomebody(theirs, () => a.store.change('private', (tx) => tx.add(mk({ id: 'mc-bo', sheet: 'f1:4', type: 'text', text: 'only for Bo', scope: 'private' }))));
  const again1 = await opened(theirs);
  ok(same(mine(again1.whole('set.pdf')), ALL), what + ', and with private notes of theirs', mine(again1.whole('set.pdf')));
  const through = await inBrowser(async () => { a = await opened(await again1.save('set.pdf')); return a.save('set.pdf'); });
  const [, his] = await bySomebody(await (await opened(through)).save('set.pdf'));
  ok(same(his, ['4 only for Bo']), what + ': back with them, after its writer and a browser, theirs are there', his);
  reset();
  const [without] = await bySomebody(theirs, () => a.store.change('delete', (tx) => tx.remove('mc-bo')));
  ok(same(mine((await opened(without)).whole('set.pdf')), ALL), what + ', and theirs deleted again: its writer still has all of them', mine((await opened(without)).whole('set.pdf')));
  ok(!(await bySomebody(without))[1].length, what + ', and theirs deleted again: for them they stay deleted');
}

section('Pages changed in a browser');
for (const [what, work] of [['a page put in', () => a.pages('set.pdf', 0, 'page-insert-blank')], ['a page moved', () => a.pages('set.pdf', 0, 'page-move-down')],
  ['two pages replaced by one', () => a.replace('set.pdf', 1, 2, revised, '1', false)], ['replaced and undone', async () => { await a.replace('set.pdf', 1, 2, revised, '1', false); await a.undo(); }]]) {
  web = await inBrowser(async () => { a = await opened(filed); await work(); return a.save('set.pdf'); });
  a = await opened(web);
  const last = a.whole('set.pdf').pages - 1, want = ALL.map((x, i) => Math.min(i, last) + ' private ' + i).sort();
  ok(same(mine(a.whole('set.pdf')), want), what + ': none is lost, each is on the page with its old number, at worst the last', mine(a.whole('set.pdf')));
  await a.save('set.pdf');
  await stillThere(what + ', and saved in the desktop app');
  reset();
}

section('The store is written when the PDF was');
for (const [what, answer, said] of [['Cancel', { ok: false, cancelled: true }, 0], ['a full disk', { ok: false, error: new Error('no space') }, 1]]) for (const from of [filed, await inBrowser(async () => { a = await opened(filed); return a.save('set.pdf'); })]) {
  reset();
  const how = what + (from === filed ? '' : ', a PDF saved in a browser');
  a = await opened(from);
  a.store.change('edit', (tx) => { one(tx); tx.remove('mc-p1'); });
  a.disk = () => answer;
  await a.save('set.pdf').catch(() => {});
  ok(!a.saved.length && a.asked.splice(0).length === said && kept2.size === 1 && stored() === stored0, how + ' in place of saving: the store is as it was', [...kept2.values()].map((x) => x.length));
  a.disk = null;
  const then = mine((await opened(await a.save('set.pdf'))).whole('set.pdf'));
  ok(same(then, ['0 one more', ...ALL.filter((x) => !x.endsWith('1'))]), how + ', then saved: as it is on the sheets', then);
}
reset();
a = app({ keys });
await a.open(['new.pdf', plain]);
a.store.change('private', one);
a.disk = () => ({ ok: false, cancelled: true });
await a.save('new.pdf');
ok(kept2.size === 1, 'a new file, Cancel: nothing is put in the store', kept2.size);
for (const [what, work, map] of [['a page put in', () => a.pages('set.pdf', 0, 'page-insert-blank'), (k) => (k ? k + 1 : 0)], ['a page moved', () => a.pages('set.pdf', 0, 'page-move-down'), (k) => [1, 0][k] ?? k]]) {
  a = await opened(filed);
  await work();
  ok(same(mine(a.whole('set.pdf')), ALL.map((x, i) => map(i) + ' private ' + i).sort()), what + ': each is on its page', mine(a.whole('set.pdf')));
  await stillThere(what + ' and not saved');
  const then = mine(a.whole('set.pdf'));
  ok(same(mine((await opened(await a.save('set.pdf'))).whole('set.pdf')), then) && kept2.size === 1, what + ' and saved: so in the store', JSON.parse(stored()).length);
  reset();
}
await (await opened(filed)).bake('set.pdf', { burn: true, keepNotes: true, hold: true });
ok(stored() === stored0, 'a copy for a report: the store is not touched');
for (const [what, how] of [['a clean copy, pages taken out', { burn: true }], ['a print', { flatten: 'all' }], ['a flattened copy', { flatten: 'all', burn: true }], ['a client review', {}]])
  for (const from of [filed, web]) ok(await entry((await (await opened(from)).bake('set.pdf', how)).bytes, true) === null, what + ' does not name them');

section('A store that does not take them');
const noWrite = async (work) => { const { write } = host; host.write = async () => { throw new Error('read-only'); }; try { return await work(); } finally { host.write = write; } };
reset();
a = await opened(filed);
a.store.change('private', one);
let held = await noWrite(() => a.save('set.pdf'));
ok(a.told.length === 1 && a.saved.length === 2 && (await entry(held)).sealed.length === 1 && stored() === stored0, 'the person is told, and the PDF has them, sealed', [a.told, a.saved.length, (await entry(held)).sealed.length]);
ok(same((await opened(held)).whole('set.pdf').marks, withOne), 'opened again: all of them', (await opened(held)).whole('set.pdf').marks);
held = await a.save('set.pdf');
ok(a.told.length === 1 && !(await entry(held)).sealed.length && same((await opened(held)).whole('set.pdf').marks, withOne), 'saved again when it does: in the store, not in the PDF', (await entry(held)).sealed.length);
reset();
a = await opened(filed);
a.store.change('private', one);
await a.notes.lock();   // sealed in memory only, not on a sheet any more
held = await noWrite(() => a.save('set.pdf'));
await a.notes.ensureOpen();
ok(same((await opened(held)).whole('set.pdf').marks, withOne), 'locked before the save: all of them too', (await opened(held)).whole('set.pdf').marks);
reset();
a = await opened(filed);
a.store.change('private', one);
let writes = 0;
a.disk = () => (++writes > 1 ? { ok: false, error: new Error('no space') } : null);
await noWrite(() => a.save('set.pdf').catch(() => {}));
ok(a.asked.splice(0).length === 1 && same(a.whole('set.pdf').marks, withOne) && stored() === stored0, 'nor can the PDF be written again: that is said, and they are still open here', a.whole('set.pdf').marks);

section('Two PDFs with one name in the store, both open');
reset();
const two = [await opened(filed), await opened(filed)];
two[0].store.change('private', one);
two[1].store.change('private', (tx) => tx.add(mk({ id: 'mc-other', sheet: 'f1:1', type: 'text', text: 'in the other', scope: 'private' })));
for (const x of [two[0], two[1], two[0]]) await x.save('set.pdf');
const both = mine((await opened(filed)).whole('set.pdf'));
ok(same(both, ['0 one more', '0 private 0', '1 in the other', ...ALL.slice(1)].sort()) && JSON.parse(stored()).length === 2, 'each saved: neither takes out what the other put in', [both, JSON.parse(stored()).length]);

section('Recovered after a crash');
for (const [what, before] of [['never saved', null], ['saved before', async () => { await a.save('set.pdf'); }], ['locked before', async () => { await a.save('set.pdf'); a.store.change('draw', (tx) => tx.add(mk({ id: 'mc-two', sheet: 'f1:2', type: 'text', text: 'two more', scope: 'private' }))); await a.notes.lock(); }],
  ['one deleted since the save', async () => { a.store.change('draw', (tx) => tx.add(mk({ id: 'mc-two', sheet: 'f1:2', type: 'text', text: 'two more', scope: 'private' }))); await a.save('set.pdf'); a.store.change('delete', (tx) => tx.remove('mc-extra')); }]]) {
  kept2.clear();
  a = app({ keys });
  await a.open(['set.pdf', plain]);
  a.store.change('private', one);
  await before?.();
  const st = JSON.parse(JSON.stringify(await a.notes.stateFor(a.files[0])));
  await a.notes.ensureOpen();
  const found = app({ keys });
  await found.openFiles([new File([a.files[0].bytes], 'set.pdf', { type: 'application/pdf' })], { recovering: true });
  await found.notes.restore(found.files[0], st);
  await found.settled();
  const want = { 'locked before': ['0 one more', '2 two more'], 'one deleted since the save': ['2 two more'] }[what] || ['0 one more'];
  ok(same(mine(found.whole('set.pdf')), want), what + ': all of them, as they were', mine(found.whole('set.pdf')));
  const size = kept2.size;
  ok(same(mine((await opened(await found.save('set.pdf'))).whole('set.pdf')), want) && kept2.size === Math.max(1, size), what + ', and saved: under the name they had', kept2.size);
}
delete window.ccPrivateNotesStore;

console.log(`\n${pass} checks passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
