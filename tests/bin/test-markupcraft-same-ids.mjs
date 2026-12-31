#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
// lane: light
/**
 * Two PDFs whose markups have the same ids (a saved copy of a file, a reviewer's copy of it) open side by side, and pages of a
 * copy go into the file it was made from: every markup stays on its own sheet and in its own file, and a file keeps the ids it
 * came with. Opening and saving (files-ui.js), the Pages commands (pages-ui.js), notes and private notes (notes-ui.js), a live
 * session (live.js), field records (field-ui.js) and the PDF itself (pdf-read.js, pdf-write.js) are the real modules; only the screen is stood in for.
 *   node bin/test-markupcraft-same-ids.mjs [--verbose]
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
const { Store, makeMarkup, cleanReply, clone } = await imp('model.js');
const { mountFiles } = await imp('files-ui.js'), { mountPages } = await imp('pages-ui.js'), { installNotes } = await imp('notes-ui.js');
const { installField } = await imp('field-ui.js'), { makeRecord } = await imp('records.js');
const { createLive } = await imp('live.js'), { extractPages } = await imp('pages.js');
const docOptions = { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts').replaceAll('\\', '/') + '/' };   // pdf.js wants the trailing "/", on Windows too
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);   // the page waits a frame between its busy message and the work

let pass = 0, fail = 0;
const ok = (c, label, detail) => { if (c) { pass++; if (VERBOSE) console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail).slice(0, 400) : '')); } };
const section = (s) => console.log('\n== ' + s);

/** As much of an element as the notes panel builds. */
class Node {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.dataset = {}; this.kids = []; this.value = ''; }
  setAttribute(k, v) { if (k === 'value') this.value = v; }
  addEventListener() {} querySelector() { return null; } querySelectorAll() { return []; }
  append(...list) { for (const c of list) this.kids.push(typeof c === 'string' ? { textContent: c } : c); }
  replaceChildren(...list) { this.kids = []; this.append(...list); }
  get lastChild() { return this.kids.at(-1); }
}
globalThis.document = { createElement: (tag) => new Node(tag) };
globalThis.window = {};
globalThis.IntersectionObserver = class { observe() {} disconnect() {} };

const PASS = 'a passphrase for this test';
/** The app round its open files: its store, and the real modules that open, save and change them. */
function app({ keys = null } = {}) {
  const none = () => {}, store = new Store(), files = [], saved = [], asked = [], picker = new Map(), picked = [];
  const ST = { libs: { pdfjs, docOptions }, sheets: [], cur: -1, sel: new Set(), fileSeq: 0 };
  const curSheet = () => ST.sheets[ST.cur] || null;
  const ctx = {
    ST, store, files, viewStates: new Map(), segCache: new Map(), shellData: {}, curSheet, status: none, busy: none, loadLibs: async () => {}, pdfLib: async () => PDFLib, dl: none,
    refreshAll: none, refreshToolbar: none, commitEdit: none, cancelOps: none, stopCompare: none, forgetText: none, syncAutosave: none, rebuildSheets: () => { ST.sheets = files.flatMap((file) => file.pages.map((page) => ({ page, file }))); },
    goTo: async (i) => { ST.cur = i; }, autoCloseOn: () => false, view: { clear: none },
    ui: { file: { addEventListener: none }, busyText: {} }, $: () => ({ addEventListener: (type, fn) => picker.set(type, fn), click: none, files: [], value: '' }),
    ask: async (title, text) => { asked.push(title + ': ' + text); return 'cancel'; }, pickedSheets: () => picked,
    dialog: async ({ check }) => { await new Promise((r) => setTimeout(r, 200)); check?.(); return { key: 'ok' }; },   // the box fills itself in first
    host: { kind: 'desktop', save: async ({ data }) => { saved.push(data); return { ok: true, target: 'f' }; }, saveAs: async ({ data }) => { saved.push(data); return { ok: true, target: 'f' }; } },
    fileDirty: () => true, anyDirty: () => false, badgeFor: () => 8, legendOf: () => [], sheetList: () => [], layerList: () => [], shellPack: () => null, labelsOf: () => null,
    baseUi: { bytesFor: async (f) => f.bytes, forget: none },
  };
  ST.notesUi = installNotes({ root: new Node('main'), store, view: {}, status: none, files: () => files, curSheet, sheetTitle: () => '', author: () => 'Ann', tname: (x) => x, clearSelection: none, storage: keys,
    dialog: async ({ body }) => { for (const n of body) if (n.tagName === 'INPUT') n.value = PASS; return { key: 'ok' }; } });
  ST.fieldUi = installField({ root: new Node('main'), store, view: {}, find: () => null, status: none, busy: none, refresh: none, curSheet, curKey: () => curSheet()?.page.key, sheetByKey: (key) => ST.sheets.find((s) => s.page.key === key), libs: async () => ({ pdfjs, docOptions }) });
  const { openFiles, closeSet, saveFiles, bake } = mountFiles(ctx);
  const { pagesOp } = mountPages({ ...ctx, bake });
  const file = (name) => files.find((f) => f.name === name);
  /** Private notes come in a moment after their file. */
  const unsealed = async () => { for (let i = 0; i < 500 && ST.notesUi.keychain.state === 'open' && files.some((f) => f.sealed?.length); i++) await new Promise((r) => setTimeout(r, 10)); await new Promise((r) => setTimeout(r, 20)); };
  const shape = (m) => [m.type, m.comment || m.text, JSON.stringify(m.pts || m.rect)].join(' ');
  return {
    ST, store, files, asked, notes: ST.notesUi, field: ST.fieldUi, closeSet,
    open: async (...list) => { await openFiles(list.map(([name, bytes]) => new File([bytes], name, { type: 'application/pdf' }))); if (asked.length) throw new Error(asked.join()); await unsealed(); },
    /** The markups on a file's own sheets, all kinds. */
    on: (name) => store.everything().filter((m) => m.sheet.startsWith(file(name).id + ':')),
    ids: (name) => store.everything().filter((m) => m.sheet.startsWith(file(name).id + ':')).map((m) => m.id).sort(),
    looks: (name) => store.everything().filter((m) => m.sheet.startsWith(file(name).id + ':')).map(shape).sort(),
    sheet: (name, page) => { ST.cur = ST.sheets.findIndex((s) => s.file.name === name && s.page.index === page); },
    save: async (name) => { ST.cur = ST.sheets.findIndex((s) => s.file.name === name); const all = files.splice(0); files.push(all.find((f) => f.name === name)); try { await saveFiles('all'); } finally { files.splice(0, files.length, ...all); } return saved.at(-1); },
    /** Pages > Insert pages from a PDF, after the open sheet. */
    insert: async (bytes) => { const job = pagesOp('page-insert-pdf'); await choose(ctx, bytes); await job; if (asked.length) throw new Error(asked.join()); await unsealed(); },
    /** Pages > Replace pages from a PDF, all sheets of the file picked; the box offers every page and keeps the markups. */
    replace: async (bytes) => { picked.push(...ST.sheets); const job = pagesOp('page-replace'); await choose(ctx, bytes); await job; picked.length = 0; if (asked.length) throw new Error(asked.join()); },
    pages: (kind) => pagesOp(kind),
  };
}
/** Answer the file picker the Pages command just opened. */
async function choose(ctx, bytes) {
  for (let i = 0; i < 100 && !ctx.ST.insertPick; i++) await new Promise((r) => setTimeout(r, 5));
  ctx.ST.insertPick(new File([bytes], 'copy.pdf', { type: 'application/pdf' }));
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/** A saved PDF opened alone. */
const alone = async (bytes, opts) => { const a = app(opts); await a.open(['x.pdf', bytes]); return a; };

// ---- the file: two sheets, a markup with a thread and a status, and one without ----
const blank = await (async () => { const d = await PDFLib.PDFDocument.create(); d.addPage([612, 792]); d.addPage([612, 792]); return d.save({ useObjectStreams: false }); })();
const mk = (f) => makeMarkup({ type: 'rect', rect: [100, 100, 200, 160], author: 'Ann', created: '2026-12-01T10:00:00Z', ...f });
const first = await (async () => {
  const a = app();
  await a.open(['plan.pdf', blank]);
  const [p0, p1] = a.files[0].pages.map((p) => p.key);
  a.store.change('draw', (tx) => {
    tx.add(mk({ id: 'mc-door', sheet: p0, comment: 'Door 12', replies: [cleanReply({ id: 'mc-r1', text: 'Which side?', author: 'Bo', date: '2026-12-02T10:00:00Z' })] }));
    tx.add(mk({ id: 'mc-beam', sheet: p1, comment: 'Beam 3', rect: [300, 300, 400, 340], status: 'Accepted' }));
    tx.add(mk({ id: 'mc-aside', sheet: p1, type: 'text', text: 'Ask Bo', scope: 'note' }));
  });
  return a.save('plan.pdf');
})();
const IDS = ['mc-aside', 'mc-beam', 'mc-door'];
/** The reviewer's copy: one markup answered, one added. */
const reviewed = await (async () => {
  const a = await alone(first);
  a.store.change('review', (tx) => { tx.update('mc-door', { comment: 'Door 12: swing it out' }); tx.add(mk({ id: 'mc-theirs', sheet: a.files[0].pages[0].key, comment: 'Seen', rect: [20, 20, 60, 60] })); });
  return a.save('x.pdf');
})();

section('A file opened alone');
let a = await alone(first);
const LOOKS = a.looks('x.pdf');
ok(same(a.ids('x.pdf'), IDS), 'keeps its ids', a.ids('x.pdf'));

section('A saved copy opened beside it');
a = app();
await a.open(['plan.pdf', first]);
await a.open(['plan (marked up).pdf', first]);
ok(same(a.looks('plan.pdf'), LOOKS), 'the first file still has all its markups', a.looks('plan.pdf'));
ok(same(a.looks('plan (marked up).pdf'), LOOKS), 'and the copy all of its own', a.looks('plan (marked up).pdf'));
ok(same(a.ids('plan.pdf'), IDS), 'the markups that were on screen keep their ids', a.ids('plan.pdf'));
ok(new Set(a.store.everything().map((m) => m.id)).size === 6, 'no two markups share an id');
for (const name of ['plan.pdf', 'plan (marked up).pdf']) {
  const b = await alone(await a.save(name));
  ok(same(b.looks('x.pdf'), LOOKS), name + ' saved and reopened: every markup', b.looks('x.pdf'));
  ok(same(b.ids('x.pdf'), IDS), 'under the ids it came with', b.ids('x.pdf'));
  const door = b.store.get('mc-door'), beam = b.store.get('mc-beam');
  ok(door?.replies.length === 1 && beam?.status === 'Accepted' && beam.replies.length === 0, 'with its thread and its status', [door?.replies, beam?.status, beam?.replies]);
}

section('A reviewer\u2019s copy');
for (const both of [false, true]) {
  a = app();
  if (both) await a.open(['plan.pdf', first], ['reviewed.pdf', reviewed]); else { await a.open(['reviewed.pdf', reviewed]); await a.open(['plan.pdf', first]); }
  const how = both ? 'opened together: ' : 'opened first: ';
  ok(a.on('plan.pdf').length === 3 && a.on('reviewed.pdf').length === 4, how + 'each file shows its own markups', [a.looks('plan.pdf'), a.looks('reviewed.pdf')]);
  ok(a.on('plan.pdf').some((m) => m.comment === 'Door 12') && a.on('reviewed.pdf').some((m) => m.comment === 'Door 12: swing it out'), how + 'with its own words');
  const b = await alone(await a.save('reviewed.pdf'));
  ok(same(b.ids('x.pdf'), [...IDS, 'mc-theirs']) && b.store.get('mc-door').comment === 'Door 12: swing it out', how + 'and is saved under its own ids', b.ids('x.pdf'));
}
await a.closeSet();
await a.open(['plan.pdf', first]);
ok(same(a.ids('plan.pdf'), IDS), 'closed and opened again: nothing is left of the other ids', a.ids('plan.pdf'));

section('An id that only Undo knows');
a = app();
await a.open(['plan.pdf', first]);
a.store.change('delete', (tx) => tx.remove('mc-door'));
await a.open(['copy.pdf', first]);
a.store.undo();
ok(same(a.looks('plan.pdf'), LOOKS) && same(a.ids('plan.pdf'), IDS), 'deleted, the copy opened, undone: it is back on its sheet', a.looks('plan.pdf'));
ok(same(a.looks('copy.pdf'), LOOKS), 'and the copy still has its own', a.looks('copy.pdf'));
a.store.redo();
ok(a.on('plan.pdf').length === 2 && a.on('copy.pdf').length === 3, 'redone: only the first file lets it go', [a.ids('plan.pdf'), a.ids('copy.pdf')]);

section('Page commands with both open');
a = app();
await a.open(['plan.pdf', first]);
await a.open(['copy.pdf', first]);
for (const name of ['plan.pdf', 'copy.pdf']) {
  const was = a.ids(name);
  a.sheet(name, 0);
  await a.pages('page-rotate-cw');
  ok(same(a.ids(name), was) && a.on('plan.pdf').length === 3 && a.on('copy.pdf').length === 3, name + ' turned: its markups keep the ids they have here', a.ids(name));
  ok(same((await alone(await a.save(name))).ids('x.pdf'), IDS), 'and are saved under the ids of the file');
}

section('Pages of a copy inserted into the file');
for (const page of [0, 1]) {
  a = await alone(first);
  a.sheet('x.pdf', page);
  await a.insert(first);
  const here = (id) => a.store.get(id)?.sheet;
  ok(a.files[0].pages.length === 4 && a.on('x.pdf').length === 5, 'after page ' + (page + 1) + ': the markups of both, but for the copy\u2019s own notes', a.looks('x.pdf'));
  ok(here('mc-door') === 'f1:0' && here('mc-beam') === (page ? 'f1:1' : 'f1:3') && here('mc-aside') === here('mc-beam'), 'the ids stay with the markups that were here', IDS.map(here));
  const b = await alone(await a.save('x.pdf'));
  ok(same(b.ids('x.pdf'), a.ids('x.pdf')) && b.on('x.pdf').length === 5, 'and in the saved file', b.ids('x.pdf'));
}
a = await alone(first);
a.store.change('note', (tx) => tx.update('mc-door', { scope: 'note', comment: 'Off the print' }));
a.sheet('x.pdf', 1);
await a.insert(first);
ok(a.store.get('mc-door')?.comment === 'Off the print' && a.on('x.pdf').length === 5, 'a markup made a note since stays beside the one that came in', a.looks('x.pdf'));
a = app();
await a.open(['plan.pdf', first]);
await a.open(['copy.pdf', first]);
const doorHere = a.on('copy.pdf').find((m) => m.comment === 'Door 12').id;
a.sheet('copy.pdf', 1);
await a.insert(first);
let back = await alone(await a.save('copy.pdf'));
ok(a.on('plan.pdf').length === 3 && a.store.get(doorHere)?.sheet === 'f2:0' && back.on('x.pdf').length === 5 && back.store.get('mc-door')?.sheet === 'f1:0', 'into the second copy: its own markup goes back under its id', [a.store.get(doorHere), back.ids('x.pdf')]);

section('Pages of a copy in place of the file\u2019s own');
const turnedRound = await (async () => { const d = await PDFLib.PDFDocument.create(); for (const p of await d.copyPages(await PDFLib.PDFDocument.load(first), [1, 0])) d.addPage(p); return d.save({ useObjectStreams: false }); })();
a = await alone(first);
a.store.change('edit', (tx) => { tx.update('mc-door', { comment: 'Door 12, mine' }); tx.update('mc-beam', { comment: 'Beam 3, mine' }); });
a.sheet('x.pdf', 0);
await a.replace(turnedRound);
const mineStay = () => a.store.get('mc-door')?.comment === 'Door 12, mine' && a.store.get('mc-door').sheet === 'f1:0' && a.store.get('mc-beam')?.comment === 'Beam 3, mine' && a.store.get('mc-beam').sheet === 'f1:1' && a.store.get('mc-aside')?.sheet === 'f1:1';
const both = () => a.on('x.pdf').length === 5 && a.store.onSheet('f1:0').some((m) => m.comment === 'Beam 3') && a.store.onSheet('f1:1').some((m) => m.comment === 'Door 12');
ok(both() && mineStay(), 'the kept markups keep their ids, whatever order the pages came in', a.on('x.pdf').map((m) => [m.id, m.sheet, m.comment]));
a.store.undo();
for (let i = 0; i < 200 && a.on('x.pdf').length !== 3; i++) await new Promise((r) => setTimeout(r, 20));
ok(mineStay() && same(a.ids('x.pdf'), IDS), 'undone: the file as it was', a.on('x.pdf').map((m) => [m.id, m.sheet]));
a.store.redo();
for (let i = 0; i < 200 && a.on('x.pdf').length !== 5; i++) await new Promise((r) => setTimeout(r, 20));
ok(both() && mineStay(), 'redone: both again', a.on('x.pdf').map((m) => [m.id, m.sheet, m.comment]));

section('A page another program copied');
const twice = await (async () => { const d = await PDFLib.PDFDocument.load(first), [p] = await d.copyPages(await PDFLib.PDFDocument.load(first), [0]); d.addPage(p); return d.save({ useObjectStreams: false }); })();
a = await alone(twice);
ok(a.on('x.pdf').length === 4 && a.store.get('mc-door')?.sheet === 'f1:0' && a.store.onSheet('f1:2').length === 1, 'both pages show their markup, the first keeps the id', a.on('x.pdf').map((m) => [m.id, m.sheet]));
back = await alone(await a.save('x.pdf'));
ok(same(back.ids('x.pdf'), a.ids('x.pdf')), 'and so in the saved file', back.ids('x.pdf'));
let listed = await (async () => {   // one page object, listed twice
  const d = await PDFLib.PDFDocument.load(first), N = PDFLib.PDFName.of, tree = d.catalog.lookup(N('Pages')), kids = tree.lookup(N('Kids'));
  kids.push(kids.get(0)); tree.set(N('Count'), PDFLib.PDFNumber.of(3));
  return d.save({ useObjectStreams: false });
})();
for (let i = 0; i < 2; i++) listed = await (await alone(listed)).save('x.pdf');
ok(same((await alone(listed)).ids('x.pdf'), IDS), 'a page listed twice does not gain markups each time it is saved', (await alone(listed)).ids('x.pdf'));

section('Private notes');
let kept;
const keys = { get: async () => kept, set: async (x) => { kept = x; }, clear: async () => { kept = undefined; } };
a = await alone(first, { keys });
await a.notes.ensureOpen();
a.store.change('private', (tx) => tx.add(mk({ id: 'mc-mine', sheet: 'f1:0', type: 'text', text: 'Only for me', scope: 'private' })));
const sealed = await a.save('x.pdf');
a = app({ keys });
await a.open(['plan.pdf', sealed]);
await a.open(['copy.pdf', sealed]);
const mine = (name) => a.on(name).filter((m) => m.scope === 'private').map((m) => m.text);
ok(same([mine('plan.pdf'), mine('copy.pdf')], [['Only for me'], ['Only for me']]), 'each copy shows its own', [mine('plan.pdf'), mine('copy.pdf')]);
await a.notes.lock();
await a.notes.ensureOpen();
ok(same([mine('plan.pdf'), mine('copy.pdf')], [['Only for me'], ['Only for me']]), 'locked and unlocked too', [mine('plan.pdf'), mine('copy.pdf')]);
for (const name of ['plan.pdf', 'copy.pdf']) {
  back = await alone(await a.save(name), { keys });
  ok(back.store.get('mc-mine')?.text === 'Only for me' && back.on('x.pdf').length === 4, name + ' saved and reopened still has it', back.looks('x.pdf'));
}
a = await alone(sealed, { keys });   // as two copies merged by a version control program: both sealed blocks are in the file
await a.notes.lock();
a.files[0].sealed.push(clone(a.files[0].sealed[0]));
await a.notes.ensureOpen();
ok(a.on('x.pdf').filter((m) => m.scope === 'private').length === 1, 'one note sealed twice in one file is still one note', a.looks('x.pdf'));
const [f0] = a.files, blobs = await (async () => { await a.notes.lock(); return [...f0.sealed]; })();
await a.notes.keychain.unlock(PASS, { remember: true, blobs });
await Promise.all([a.notes.adopt(f0), a.notes.restore(f0, { boardNotes: [], sealed: blobs })]);   // a recovered copy, its file still being read
ok(a.on('x.pdf').filter((m) => m.scope === 'private').length === 1, 'and so is one read twice at the same time', a.looks('x.pdf'));
a.sheet('x.pdf', 1);
const regular = await (async () => { const b = await alone(sealed, { keys }); b.store.change('regular', (tx) => tx.update('mc-mine', { scope: null })); return b.save('x.pdf'); })();
await a.insert(await extractPages(PDFLib, regular, [0]));
ok(a.store.get('mc-mine')?.scope === 'private' && a.store.onSheet('f1:2').some((m) => m.text === 'Only for me'), 'a private note stays beside a copy of it that came in as a regular markup', a.on('x.pdf').map((m) => [m.id, m.sheet, m.scope]));

section('Field records');
a = await alone(first);
a.store.change('rfi', (tx) => { tx.setRecord(makeRecord({ id: 'mc-rfi', type: 'rfi', sheet: 'f1:0', title: 'Hood clearance' })); tx.setRecord(makeRecord({ id: 'mc-log', type: 'log', sheet: 'f1:1', title: 'Tuesday' })); });
const logged = await a.save('x.pdf');
const recs = (x) => [...x.store.records.values()].map((r) => [r.id, r.title, r.sheet]).sort();
a = app();
await a.open(['plan.pdf', logged]);
await a.open(['copy.pdf', logged]);
ok(same(recs(a), [['mc-log', 'Tuesday', 'f1:1'], ['mc-rfi', 'Hood clearance', 'f1:0']]), 'the list has each record once, on the file opened first', recs(a));
for (const name of ['plan.pdf', 'copy.pdf']) {
  back = await alone(await a.save(name));
  ok(same(recs(back), [['mc-log', 'Tuesday', 'f1:1'], ['mc-rfi', 'Hood clearance', 'f1:0']]), name + ' saved and reopened has its records', recs(back));
}
const state = a.field.stateFor(a.files[1]);
ok(state.length === 2 && state.every((r) => Number.isInteger(r.sheet)), 'the recovery copy has them too', state);
a.field.restore(a.files[1], state.slice(0, 1));
ok(a.field.stateFor(a.files[1]).length === 1 && a.store.records.size === 2, 'and what it had is what comes back', a.field.stateFor(a.files[1]));
a = app();
await a.open(['plan.pdf', logged]);
await a.open(['copy.pdf', logged]);
a.sheet('copy.pdf', 0);
await a.insert(blank);   // two sheets after the first
back = await alone(await a.save('copy.pdf'));
ok(same(recs(back), [['mc-log', 'Tuesday', 'f1:3'], ['mc-rfi', 'Hood clearance', 'f1:0']]), 'they move with their page', recs(back));
a = app();
await a.open(['plan.pdf', logged]);
await a.open(['copy.pdf', logged]);
a.sheet('copy.pdf', 0);
await a.pages('page-delete');   // the box has the open sheet's page; the question after it is answered with Cancel
ok(a.asked.length === 1 && /\b2 markups/.test(a.asked[0]) && a.files[1].pages.length === 2, 'the question before a page is deleted counts them', a.asked);
const answered = async (text, day) => { const b = await alone(logged), r = clone(b.store.records.get('mc-rfi')); r.replies.push({ id: 'mc-' + text, author: 'Bo', date: day + 'T10:00:00Z', text, kind: 'comment', status: '' }); b.store.change('reply', (tx) => tx.setRecord(r)); return b.save('x.pdf'); };
const byAnn = await answered('left', '2026-12-28'), byBo = await answered('right', '2026-12-29'), byCy = await answered('ask', '2026-12-30');
for (const [into, other, saidThere, saidHere] of [['copy.pdf', 'plan.pdf', 'left', 'right ask'], ['plan.pdf', 'copy.pdf', 'right', 'left ask']]) {
  a = app();
  await a.open(['plan.pdf', byAnn]);
  await a.open(['copy.pdf', byBo]);
  const said = async (name) => (await alone(await a.save(name))).store.records.get('mc-rfi')?.replies.map((r) => r.text).join(' ');
  const was = [await said(into), await said(other)];
  a.sheet(into, 0);
  await a.field.mergeFile(new File([byCy], 'third.pdf', { type: 'application/pdf' }));
  ok(await said(into) === saidHere && await said(other) === saidThere, 'a third copy merged into ' + into + ': it has both threads, and ' + other + ' still has its own', [await said(into), await said(other)]);
  a.store.undo();
  ok(same([await said(into), await said(other)], was), 'undone: both as they were', [await said(into), await said(other)]);
}

section('A live session');
a = app();
await a.open(['plan.pdf', first]);
const live = createLive(a.store, { files: () => a.files }), sent = [];
live.bind({ localChange: (step) => sent.push(step), undoStack: [], redoStack: [], canUndo: () => true, canRedo: () => false, pending: [] });
a.store.change('delete', (tx) => tx.remove('mc-door'));
live.apply([{ o: 'del', id: 'mc-beam', ly: '' }]);   // somebody else's
await a.open(['copy.pdf', first]);
live.apply(sent[0].inverse);   // my Undo
live.apply([{ o: 'add', id: 'mc-beam', m: mk({ id: 'mc-beam', sheet: 'f1:1', comment: 'Beam 3' }), at: 0 }]);   // theirs
ok(same(a.ids('plan.pdf'), IDS) && same(a.looks('copy.pdf'), LOOKS), 'what Undo brings back takes nothing from a file opened meanwhile', [a.looks('plan.pdf'), a.looks('copy.pdf')]);
a.sheet('plan.pdf', 0);
await a.pages('page-rotate-cw');
ok(same(a.ids('plan.pdf'), IDS), 'and keeps its id when a page is turned after that', a.ids('plan.pdf'));
live.unbind();

console.log(`\n${pass} checks passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
