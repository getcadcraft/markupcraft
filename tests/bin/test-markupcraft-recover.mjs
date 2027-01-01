#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
// lane: light
/**
 * "Recover your work?": everything the recovery copy has comes back, and stays unsaved until it is in a file. Opening private notes
 * can take a while: a Save, a Close or a page command in that time must not cost anything, nor may the recovery copy go before the
 * rest is back. A part that cannot be put back does not keep the others out, and two copies recovered at once do not mix.
 * The copies (app-autosave.js, its list included), putting them back (cut out of markupcraft.js), opening, saving and closing
 * (files-ui.js), the Pages commands (pages-ui.js), notes (notes-ui.js), field records (field-ui.js), the form (form-ui.js) and the
 * PDF itself are the real modules; the screen, the host and the page edits are stood in for.
 *   node bin/test-markupcraft-recover.mjs [--verbose]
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
const i18n = await imp('i18n.js'), { t } = i18n;
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { Store, makeMarkup, clone } = await imp('model.js');
const { mountFiles } = await imp('files-ui.js'), { mountPages } = await imp('pages-ui.js'), { installNotes } = await imp('notes-ui.js');
const { installField } = await imp('field-ui.js'), { installForms } = await imp('form-ui.js'), { makeRecord } = await imp('records.js');
const { createKeychain } = await imp('private-notes.js'), { cleanBookmarks } = await imp('bookmarks.js'), { ocrState, cleanOcrState } = await imp('ocr.js');
const { Autosave, memoryStore } = await imp('app-autosave.js'), { objectJournal, recoverState, recoverExtras } = await imp('history/index.js');
const docOptions = { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts').replaceAll('\\', '/') + '/' };   // pdf.js wants the trailing "/", on Windows too
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);   // the page waits a frame between its busy message and the work

let pass = 0, fail = 0;
const ok = (c, label, detail) => { if (c) { pass++; if (VERBOSE) console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail).slice(0, 500) : '')); } };
const section = (s) => console.log('\n== ' + s);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const until = async (fn) => { for (let i = 0; i < 2000 && !fn(); i++) await new Promise((r) => setTimeout(r, 5)); if (!fn()) throw new Error('waited in vain: ' + fn); };

/** As much of an element as the recovery list and the panels build. */
class Node {
  constructor(tag) { this.tagName = tag.toUpperCase(); this.dataset = {}; this.attrs = {}; this.kids = []; this.on = {}; this.value = ''; this.style = {}; this.classList = { add() {}, remove() {}, toggle() {} }; }
  setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'value' || k === 'id') this[k] = v; }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(type, fn) { (this.on[type] ||= []).push(fn); }
  append(...list) { for (const c of list) { const n = typeof c === 'string' ? { textContent: c } : c; n.parent = this; this.kids.push(n); } }
  appendChild(n) { this.append(n); }
  replaceChildren(...list) { this.kids = []; this.append(...list); }
  remove() { const k = this.parent?.kids; if (k) k.splice(k.indexOf(this), 1); this.parent = null; }
  get lastChild() { return this.kids.at(-1); }
  querySelectorAll(sel) { const name = /^\[([\w-]+)\]$/.exec(sel)?.[1]; return this.kids.filter((n) => n instanceof Node).flatMap((n) => [...(name in n.attrs ? [n] : []), ...n.querySelectorAll(sel)]); }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  click() { return Promise.all((this.on.click || []).map((fn) => fn({ target: this }))); }
}
const body = new Node('body');
globalThis.document = { createElement: (tag) => new Node(tag), querySelector: () => null, body };
globalThis.window = { markupcraft: {}, ccShellT: (key, v) => key + (v?.reason ? ' ' + v.reason : '') };
globalThis.IntersectionObserver = class { observe() {} disconnect() {} };

// ---- the app's own code for the copies, out of init() ----
const source = fs.readFileSync(path.join(APP, 'markupcraft.js'), 'utf8');
const part = (from, to) => { const a = source.indexOf(from), b = source.indexOf(to, a + 1); if (a < 0 || b < 0) throw new Error('markupcraft.js no longer has "' + from + '" before "' + to + '"'); return source.slice(a, b); };
const { mountCopies } = await import('data:text/javascript,' + encodeURIComponent(
  'export function mountCopies({ ST, store, files, autosave, baseUi, status, openFiles, fileDirty, rebuildSheets, goTo, layerList, t, clone, ocrState, cleanOcrState, cleanBookmarks, objectJournal, recoverState, recoverExtras }) {\n'
  + part('function fileState(f) {', '// ---- handoff (') + '\nreturn { recover, syncAutosave };\n}'));

const PASS = 'a passphrase for this test', EDITED = 'its page was edited';
const still = { setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {} };   // the copies are written when flush() is called
let sessions = 0;
/** What stays when a tab is gone: the recovery copies and the keys to the private notes. */
const machine = () => { let kept; return { copies: memoryStore(), keys: { get: async () => kept, set: async (x) => { kept = x; }, clear: async () => { kept = undefined; } } }; };
/** The app in one tab. */
function app({ copies, keys } = machine()) {
  const none = () => {}, store = new Store(), files = [], saved = [], asked = [], said = [], session = 's' + (++sessions);
  const ST = { libs: { pdfjs, docOptions }, sheets: [], cur: -1, sel: new Set(), fileSeq: 0 };
  const curSheet = () => ST.sheets[ST.cur] || null, status = (text) => said.push(text);
  const fileDirty = (f) => [...store.dirtySheets].some((k) => k.startsWith(f.id + ':')), anyDirty = () => files.some(fileDirty);   // as markupcraft.js has them
  const write = async ({ data }) => { saved.push(data); return { ok: true, target: 'f' }; };
  const rebuildSheets = () => { ST.sheets = files.flatMap((file) => file.pages.map((page) => ({ page, file }))); }, goTo = async (i) => { ST.cur = i; }, layerList = () => [];
  const autosave = new Autosave({ app: 'markupcraft', store: copies, session, alive: async () => [session], locks: null, timers: still, delay: 1 });
  const baseUi = {   // page edits as base-ui.js keeps them, by page; a page that has some is seen in the file's title here
    fileState: (f) => Object.fromEntries(f.pages.filter((pg) => store.base.has(pg.key)).map((pg) => [pg.index, store.base.get(pg.key)])),
    restore: (f, saved) => { for (const pg of f.pages) if (saved?.[pg.index]) { store.base.set(pg.key, saved[pg.index]); store.dirtySheets.add(pg.key); } },
    bytesFor: async (f) => { if (!f.pages.some((pg) => store.base.has(pg.key))) return f.bytes; const d = await PDFLib.PDFDocument.load(f.bytes); d.setTitle(EDITED); return d.save({ useObjectStreams: false }); },
    forget: none,
  };
  const a = { ST, store, files, saved, asked, said, copies, autosave, baseUi, fileDirty, anyDirty, reply: () => 'cancel' };
  const ctx = {
    ST, store, files, baseUi, viewStates: new Map(), segCache: new Map(), shellData: {}, curSheet, status, busy: none, dl: none, loadLibs: async () => {}, pdfLib: async () => PDFLib,
    refreshAll: none, refreshToolbar: none, commitEdit: none, cancelOps: none, stopCompare: none, forgetText: none, rebuildSheets, goTo, syncAutosave: () => a.syncAutosave(),
    autoCloseOn: () => false, view: { clear: none }, ui: { file: { addEventListener: none }, busyText: {} }, ask: async (title) => { asked.push(title); return a.reply(); },
    $: () => ({ addEventListener: none, click: none, files: [], value: '' }), labelsOf: () => null, dialog: async () => ({ key: 'ok' }),
    host: { kind: 'desktop', save: write, saveAs: write, recentPicture: none },
    fileDirty, anyDirty, badgeFor: () => 8, legendOf: () => [], sheetList: () => [], layerList, shellPack: () => null,
  };
  const root = new Node('main'), view = { invalidate: none };
  ST.notesUi = installNotes({ root, store, view, status: none, files: () => files, curSheet, sheetTitle: () => '', author: () => 'Ann', tname: (x) => x, clearSelection: none, storage: keys,
    dialog: async ({ body }) => { for (const n of body) if (n.tagName === 'INPUT') n.value = PASS; return { key: 'ok' }; } });
  ST.fieldUi = installField({ root, store, view, find: () => null, status: none, busy: none, refresh: none, curSheet, curKey: () => curSheet()?.page.key, sheetByKey: (key) => ST.sheets.find((s) => s.page.key === key), libs: async () => ({ pdfjs, docOptions }) });
  ST.formUi = installForms({ layer: new Node('div'), view, sheet: curSheet, pdfLib: async () => PDFLib, on: () => false, changed: (f, pages) => { for (const i of pages) store.dirtySheets.add(f.pages[i].key); a.syncAutosave(); } });
  Object.assign(a, mountFiles(ctx));
  Object.assign(a, mountCopies({ ST, store, files, autosave, baseUi, status, openFiles: a.openFiles, fileDirty, rebuildSheets, goTo, layerList, t, clone, ocrState, cleanOcrState, cleanBookmarks, objectJournal, recoverState, recoverExtras }));
  Object.assign(a, mountPages({ ...ctx, bake: a.bake }));
  a.open = (name, bytes) => a.openFiles([new File([bytes], name, { type: 'application/pdf' })]);
  /** "Recover your work?" comes up; press(name) presses Recover beside a copy. → when that is done, what its row says */
  a.offered = async () => {
    body.replaceChildren();
    autosave.offer({ list: await autosave.orphans(), onRecover: a.recover });
    const rows = body.querySelectorAll('[data-autosave-row]');
    return { names: rows.map((row) => row.querySelectorAll('[class]').find((n) => n.attrs.class === 'shell-recover-what').kids[0].kids[0].textContent).sort(),
      press: async (name) => { const row = rows.find((r) => JSON.stringify(text(r)).includes(name)); await row.querySelector('[data-autosave-recover]').click(); return { left: !!row.parent, says: row.querySelectorAll('[role]')[0].textContent || '', again: !row.querySelector('[data-autosave-recover]').disabled }; } };
  };
  /** The copies kept now: which tab wrote them. */
  a.kept = async () => { await autosave.flush(); return (await autosave.records()).map((r) => (r.session === session ? 'this tab' : 'the lost tab')).sort().join(); };
  /** Private notes take their time: `which` blob waits until go() is called. */
  a.slow = (which = () => true) => {
    const chain = ST.notesUi.keychain, open = chain.openPayload, w = { reached: false };
    const wait = new Promise((r) => { w.go = r; });
    chain.openPayload = async (blob) => { if (which(blob)) { w.reached = true; await wait; } return open(blob); };
    return w;
  };
  return a;
}
const text = (n) => (n.kids ? n.kids.map(text) : n.textContent);
const PLAIN = await (async () => {
  const d = await PDFLib.PDFDocument.create();
  for (let i = 0; i < 2; i++) d.addPage([612, 792]);
  d.getForm().createTextField('Inspector').addToPage(d.getPages()[0], { x: 40, y: 40, width: 120, height: 18 });
  return d.save({ useObjectStreams: false });
})();
const mark = (f, comment, more = {}) => makeMarkup({ type: 'rect', sheet: f.id + ':0', rect: [60, 60, 160, 80], comment, author: 'Ann', ...more });
/** One of everything a file can have unsaved; `who` tells the files apart. */
async function work(a, f, who = '') {
  await a.ST.notesUi.ensureOpen();
  a.store.change('draw', (tx) => { tx.add(mark(f, who + 'markup')); tx.add(mark(f, who + 'note', { scope: 'note' })); tx.add(mark(f, who + 'private', { scope: 'private' })); });
  a.store.change('record', (tx) => tx.setRecord(makeRecord({ type: 'rfi', sheet: f.id + ':1', title: who + 'record' })));
  a.store.base.set(f.id + ':0', { o: {}, add: [{ id: 'x' }] });
  f.formEdits.set('Inspector', who + 'typed');
  f.bookmarks = [{ title: who + 'bookmark', page: 1, kids: [] }]; f.bookmarksEdited = true;
  f.ocr = new Map([[1, { items: [{ str: who + 'scanned', transform: [1, 0, 0, 1, 50, 50], width: 40 }], langs: ['eng'] }]]);
  a.store.dirtySheets.add(f.id + ':0'); a.syncAutosave();
}
const ALL = (who = '') => ({ marks: ['markup', 'note', 'private'].map((x) => who + x), records: [who + 'record'], bookmarks: [who + 'bookmark'], form: who + 'typed', edited: true });
/** What a saved file holds, read by opening it on the same machine. */
async function inside(bytes, pc) {
  const a = app(pc);
  await a.open('again.pdf', bytes);
  await a.ST.notesUi.adopt(a.files[0]);   // its private notes come in a moment after it
  const d = await PDFLib.PDFDocument.load(bytes, { updateMetadata: false });
  return { marks: a.store.everything().map((m) => m.comment).sort(), records: [...a.store.records.values()].map((x) => x.title), bookmarks: a.files[0].bookmarks.map((b) => b.title), form: d.getForm().getTextField('Inspector').getText() || '', edited: d.getTitle() === EDITED };
}
/** The text read from a scan that the app has of a file. */
const scanned = (f) => f.ocr?.get(1)?.items[0]?.str;
/** A tab with these files and unsaved work in each is lost. → the machine it ran on */
async function lost(...names) {
  const pc = machine(), a = app(pc);
  for (const name of names) await a.open(name, PLAIN);
  for (const f of a.files) await work(a, f, names.length > 1 ? f.name[0] + ' ' : '');
  await a.autosave.flush();
  return pc;
}

section('A copy recovered');
{
  const pc = await lost('plan.pdf'), a = app(pc), list = await a.offered();
  const row = await list.press('plan.pdf'), f = a.files[0];
  ok(same(list.names, ['plan.pdf']) && !row.left && a.fileDirty(f) && a.said.at(-1) === t('recover.done', { file: 'plan.pdf', n: 1 }), 'it is open and unsaved, and the list is done with it', [list.names, row, a.said.at(-1)]);
  ok(await a.kept() === 'this tab', 'this tab keeps a copy of its own now', await a.kept());
  await a.saveFiles('ask');
  ok(same(await inside(a.saved[0], pc), ALL()) && scanned(f) === 'scanned' && !a.fileDirty(f) && await a.kept() === '', 'saved, everything is in the file, nothing is unsaved and no copy is left', await inside(a.saved[0], pc));
}

section('Something done while its private notes are still being opened');
{
  const pc = await lost('plan.pdf'), a = app(pc), notes = a.slow(), list = await a.offered();
  const pressed = list.press('plan.pdf');
  await until(() => notes.reached);
  const f = a.files[0];
  ok(a.fileDirty(f) && await a.kept() === 'the lost tab,this tab', 'the file counts as unsaved already, and the lost copy is still there', await a.kept());
  await a.saveFiles('ask');
  ok(same(await inside(a.saved[0], pc), ALL()) && scanned(f) === 'scanned', 'Save: everything is in the file, the private notes sealed as they were', await inside(a.saved[0], pc));
  ok((await a.autosave.orphans()).length === 1, 'the lost copy stays until all is back');
  notes.go();
  const row = await pressed;
  ok(!row.left && a.fileDirty(f) && await a.kept() === 'this tab', 'then the file is unsaved, with a copy of its own', [row, [...a.store.dirtySheets], await a.kept()]);
  await a.saveFiles('ask');
  ok(same(await inside(a.saved[1], pc), ALL()) && !a.fileDirty(f), 'and the next Save has everything too', await inside(a.saved[1], pc));
}
for (const answer of ['save', 'discard']) {
  const pc = await lost('plan.pdf'), a = app(pc), notes = a.slow(), list = await a.offered();
  const pressed = list.press('plan.pdf');
  await until(() => notes.reached);
  a.reply = () => answer;
  await a.closeSet();
  notes.go();
  await pressed;
  ok(!a.files.length && same(a.asked, [t('unsaved.title')]) && await a.kept() === 'the lost tab', 'Close, answered with "' + answer + '": it asked, and the recovery copy stays', [a.asked, await a.kept()]);
  if (answer === 'save') ok(same(await inside(a.saved[0], pc), ALL()), 'and everything is in the file that was saved first', await inside(a.saved[0], pc));
}
{
  const pc = await lost('plan.pdf'), a = app(pc), notes = a.slow(), list = await a.offered();
  const pressed = list.press('plan.pdf');
  await until(() => notes.reached);
  await a.pagesOp('page-move-down');
  notes.go();
  await pressed;
  await until(() => !a.files[0].sealed?.length);
  ok(!a.asked.length && a.anyDirty() && await a.kept() === 'the lost tab,this tab', 'a page moved: it is, and the recovery copy stays', [a.asked, await a.kept()]);
  await a.saveFiles('ask');
  const r = await inside(a.saved[0], pc);
  ok(same(r, ALL()), 'and the next Save has everything', r);
}
{
  // the program around the app keeps the private notes (ccPrivateNotesStore); one of them is another person's
  const pc = machine(), filed = new Map(), other = createKeychain({ storage: machine().keys });
  await other.unlock('another person, another phrase');
  const theirs = await other.sealPayload({ writer: 'Bo', markups: [] });
  window.ccPrivateNotesStore = { read: async (uid) => [...(filed.get(uid) || [])], write: async (uid, list) => { filed.set(uid, [...list]); } };
  const before = app(pc);
  await before.open('plan.pdf', PLAIN);
  await before.ST.notesUi.ensureOpen();
  before.store.change('draw', (tx) => tx.add(mark(before.files[0], 'earlier', { scope: 'private' })));
  await before.saveFiles('ask');
  for (const blobs of filed.values()) blobs.push(theirs);
  const gone = app(pc);
  await gone.open('plan.pdf', before.saved[0]);
  await gone.ST.notesUi.ensureOpen();
  await until(() => gone.store.everything().length === 1);
  await work(gone, gone.files[0]);
  await gone.autosave.flush();

  const a = app(pc);
  const notes = a.slow((blob) => blob.ct === theirs.ct && a.fileDirty(a.files[0]));   // not when the PDF is opened: once its work is being put back
  const list = await a.offered(), pressed = list.press('plan.pdf');
  await until(() => notes.reached);
  await a.saveFiles('ask');
  const sealed = (await inside(a.saved[0], pc)).marks.includes('private');
  notes.go();
  await pressed;
  ok(sealed && a.fileDirty(a.files[0]) && await a.kept() === 'this tab', 'Save when the PDF\u2019s private notes are read and the other ones are not: they are in the file, and it is unsaved again once all are in', { sealed, unsaved: [...a.store.dirtySheets], kept: await a.kept() });
  await a.saveFiles('ask');
  const r = await inside(a.saved[1], pc);
  ok(same(r, { ...ALL(), marks: ['earlier', 'markup', 'note', 'private'] }) && [...filed.values()][0].some((b) => b.ct === theirs.ct), 'and the next Save has them, and leaves the other person\u2019s alone', r);
  delete window.ccPrivateNotesStore;
}
{
  // the PDF has an older copy of a private note; the passphrase is given while it is being opened, so that copy is read too
  const pc = machine(), first = app(pc);
  await first.open('plan.pdf', PLAIN);
  await work(first, first.files[0]);
  await first.saveFiles('ask');
  const gone = app(pc), own = (x) => x.store.everything().filter((m) => m.scope === 'private');
  await gone.open('plan.pdf', first.saved[0]);
  await gone.ST.notesUi.ensureOpen();
  await until(() => own(gone).length === 1);
  gone.store.change('edit', (tx) => tx.update(own(gone)[0].id, { comment: 'changed since' }));
  await gone.autosave.flush();

  const a = app(pc), notes = a.slow(), { prepare } = a.ST.formUi, list = await a.offered();
  let early;
  a.ST.formUi.prepare = async (f) => { early = a.ST.notesUi.adopt(f); await until(() => notes.reached); return prepare(f); };
  const pressed = list.press('plan.pdf');
  await until(a.anyDirty);
  notes.go();
  await Promise.all([early, pressed]);
  ok(same(own(a).map((m) => m.comment), ['changed since']), 'Private notes unlocked just then: the recovered ones are kept, not the older ones of the PDF', own(a).map((m) => m.comment));
}

section('A part that cannot be put back');
const PARTS = { 'the notes': ['notesUi', { marks: ['markup'] }], 'the page edits': ['baseUi', { edited: false }], 'the field records': ['fieldUi', { records: [] }], 'the form': ['formUi', { form: '' }] };
for (const [what, [name, without]] of Object.entries(PARTS)) {
  const pc = await lost('plan.pdf'), a = app(pc), list = await a.offered(), owner = name === 'baseUi' ? a.baseUi : a.ST[name], why = new Error('broken');
  owner.restore = name === 'notesUi' ? async () => { throw why; } : () => { throw why; };
  const row = await list.press('plan.pdf'), told = t('recover.part', { file: 'plan.pdf', reason: 'broken' });
  ok(row.left && row.again && row.says.includes(told) && a.said.at(-1) === told && a.fileDirty(a.files[0]) && await a.kept() === 'the lost tab,this tab', what + ': the list and the message line say so, the recovery copy stays, the file is unsaved', [row, a.said.at(-1), await a.kept()]);
  await a.saveFiles('ask');
  const r = await inside(a.saved[0], pc);
  ok(same(r, { ...ALL(), ...without }) && scanned(a.files[0]) === 'scanned', what + ': all the rest is back', r);
}

section('Two copies recovered at once, and another file opened meanwhile');
{
  const pc = await lost('a.pdf', 'b.pdf'), a = app(pc), list = await a.offered();
  const other = a.open('c.pdf', PLAIN);
  const rows = await Promise.all([list.press('a.pdf'), list.press('b.pdf')]);
  await other;
  ok(same(list.names, ['a.pdf', 'b.pdf']) && rows.every((r) => !r.left) && same(a.files.filter(a.fileDirty).map((f) => f.name).sort(), ['a.pdf', 'b.pdf']) && a.files.length === 3 && await a.kept() === 'this tab,this tab', 'both are open and unsaved, the other file is as it was opened', [rows, a.files.map((f) => [f.name, a.fileDirty(f)]), await a.kept()]);
  await a.saveFiles('dirty');
  const names = a.files.map((f) => f.name).filter((n) => n !== 'c.pdf');
  for (const [i, name] of names.entries()) { const r = a.saved[i] && await inside(a.saved[i], pc); ok(same(r, ALL(name[0] + ' ')) && scanned(a.files.find((f) => f.name === name)) === name[0] + ' scanned', name + ' has its own work, all of it', r); }
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
