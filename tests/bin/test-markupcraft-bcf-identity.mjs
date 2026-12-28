#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
// lane: light
/**
 * A note made from a BCF topic keeps the topic's identity (LR.17, the MarkupCraft part), so it is still recognised after it
 * has been moved. The page's own BCF import and export (list-export-ui.js) and slip-sheet (slip-ui.js), the saved PDF
 * (pdf-write.js, pdf-read.js) and the clipboard (clip.js) are the real modules; only the DOM they touch is stood in for.
 *   node bin/test-markupcraft-bcf-identity.mjs [--verbose]
 */
import fs from 'node:fs';
import os from 'node:os';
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
const { Store, makeMarkup, cleanReply, clone, statusReply } = await imp('model.js');
const { zip, unzip, guidFor, buildBcf } = await imp('bcf.js');
const { makeRecord, recordTopic } = await imp('records.js');
const writer = await imp('pdf-write.js'), reader = await imp('pdf-read.js');
const clipM = await imp('clip.js'), { mountListExport } = await imp('list-export-ui.js'), { mountSlip } = await imp('slip-ui.js');
const env = { pdfjs, pdfLib: PDFLib, docOptions: { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts').replaceAll('\\', '/') + '/' } };   // pdf.js wants the trailing "/", on Windows too
globalThis.requestAnimationFrame = (f) => setTimeout(f, 0);   // the page waits a frame between its busy message and the work

let pass = 0, fail = 0;
const ok = (c, label, detail) => { if (c) { pass++; if (VERBOSE) console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail).slice(0, 300) : '')); } };
const section = (s) => console.log('\n== ' + s);

// ---- another tool's BCF: its own GUIDs, the topic's written in capitals ----
const TOPIC = '3F2A9C1E-5B7D-4E8A-9C0F-1A2B3C4D5E6F', topic = TOPIC.toLowerCase();
const FIRST = '7d1e0b22-9a4c-4f3b-8e2d-5c6b7a8f9012', SECOND = '0c9b8a77-1d2e-4f3a-a4b5-c6d7e8f90123';
const ASKED = [FIRST, 'Is this beam 600 deep?'], ANSWERED = [SECOND, 'Drawing S-2 says 650.'];
const entry = (name, data) => ({ name, data: '<?xml version="1.0" encoding="UTF-8"?>\n' + data });
/** list: [[topic Guid, [[comment Guid, words]], status]] */
const toolTopics = (list) => zip([
  entry('bcf.version', '<Version VersionId="2.1"/>'),
  ...list.map(([id, comments, status = 'Open']) => entry(id + '/markup.bcf', '<Markup>\n<Topic Guid="' + id + '" TopicType="Issue" TopicStatus="' + status + '">\n<Title>Check the beam depth</Title>\n<CreationDate>2026-11-02</CreationDate>\n<CreationAuthor>Dee</CreationAuthor>\n</Topic>\n' +
    comments.map(([guid, words]) => '<Comment Guid="' + guid + '">\n<Date>2026-11-03</Date>\n<Author>Dee</Author>\n<Comment>' + words + '</Comment>\n</Comment>\n').join('') + '</Markup>\n')),
]);
const fromTool = (comments, status = 'Open', id = TOPIC) => toolTopics([[id, comments, status]]);

// ---- files, saving and reopening ----
const sheetsOf = (file) => file.pages.map((page) => ({ page, file }));
const blank = await (async () => { const d = await PDFLib.PDFDocument.create(); d.addPage([612, 792]); d.addPage([612, 792]); return d.save({ useObjectStreams: false }); })();
const open = (bytes, name = 'rev-a.pdf', fileId = 'f1') => reader.openPdf(env, bytes.slice(), { fileId, name });
const loaded = (...files) => { const s = new Store(); for (const f of files) s.load(f.markups); return s; };
const save = async (file, store, notes = null) => (await writer.writeMarkedUp(PDFLib, file.bytes, { removeRefs: file.removeRefs, notes,
  pages: file.pages.map((p) => ({ index: p.index, markups: store.onSheet(p.key), cal: null, calCleared: true, badge: 0, sheetName: null, legendOf: () => [] })) })).bytes;
/** Another program moves every sticky note (not the replies) and keeps our private keys, which no longer fit. */
async function movedElsewhere(bytes, dx, dy) {
  const doc = await PDFLib.PDFDocument.load(bytes), N = (s) => PDFLib.PDFName.of(s), annots = doc.getPage(0).node.Annots();
  for (let i = 0; i < annots.size(); i++) {
    const a = doc.context.lookup(annots.get(i), PDFLib.PDFDict);
    if (a.get(N('Subtype')) !== N('Text') || a.get(N('IRT'))) continue;
    const r = a.lookup(N('Rect'), PDFLib.PDFArray).asRectangle();
    a.set(N('Rect'), doc.context.obj([r.x + dx, r.y + dy, r.x + r.width + dx, r.y + r.height + dy]));
  }
  return doc.save({ useObjectStreams: false });
}
/** Another program pastes a copy of the first sticky note elsewhere on the page, private keys and all. */
async function pastedElsewhere(bytes) {
  const doc = await PDFLib.PDFDocument.load(bytes), N = (s) => PDFLib.PDFName.of(s), annots = doc.getPage(0).node.Annots();
  const a = [...Array(annots.size()).keys()].map((i) => doc.context.lookup(annots.get(i), PDFLib.PDFDict)).find((d) => d.get(N('Subtype')) === N('Text') && !d.get(N('IRT')));
  const copy = a.clone(doc.context), r = a.lookup(N('Rect'), PDFLib.PDFArray).asRectangle();
  copy.set(N('Rect'), doc.context.obj([r.x + 80, r.y - 80, r.x + r.width + 80, r.y + r.height - 80]));
  annots.push(doc.context.register(copy));
  return doc.save({ useObjectStreams: false });
}

/** The page's BCF import and export over open files: what markupcraft.js hands mountListExport, without the DOM. */
function pageFor(store, ...files) {
  const out = [], said = [];
  const sheets = files.flatMap(sheetsOf);
  const ui = mountListExport({
    ui: { busyText: {} }, store, view: { snapshot: async () => null }, files, filters: {}, sheets, author: 'Ann', sel: new Set(),
    curKey: () => sheets[0].page.key, sheetByKey: (k) => sheets.find((s) => s.page.key === k), envOf: () => ({}), styleFor: () => ({}), valueOf: () => '',
    filteredMarkups: () => store.all(), sheetOrder: (m) => sheets.findIndex((s) => s.page.key === m.sheet),
    status: (s) => said.push(s), busy: () => {}, ask: async (title, text) => { throw new Error(title + ': ' + text); },
    dl: (data) => out.push(data), refreshAll: () => {}, cancelOps: () => {}, commitEdit: () => {},
  });
  return {
    importBcf: async (bytes) => { await ui.importBcf({ name: 'from-tool.bcfzip', arrayBuffer: async () => bytes.slice().buffer }); return said.at(-1); },
    exportBcf: async () => { const n = out.length; await ui.exportBcf(); if (out.length === n) throw new Error(said.at(-1)); return { bytes: out.at(-1), files: unzip(out.at(-1)) }; },
  };
}
const topics = (files) => [...files.keys()].filter((k) => k.endsWith('/markup.bcf')).map((k) => k.split('/')[0]);
const xmlOf = (files, guid) => new TextDecoder().decode(files.get(guid + '/markup.bcf')?.data ?? new Uint8Array());
const commentGuids = (xml) => [...xml.matchAll(/<Comment Guid="([^"]+)"/g)].map((m) => m[1]);
const replyIds = (m) => (m?.replies || []).map((r) => r.id);

section('A topic from another tool becomes a note that keeps its identity');
let file = await open(blank), store = loaded(file), page = pageFor(store, file);
await page.importBcf(fromTool([ASKED]));
let note = store.all()[0];
ok(store.all().length === 1 && note.type === 'note' && replyIds(note).join() === 'bcf-' + FIRST, 'one note with its comment', note);
ok(note.bcfGuid === topic, 'the note holds the topic GUID, in small letters', note.bcfGuid);
const imported = clone(note);

section('Moved on the sheet, saved and reopened: still the same issue');
store.change('move', (tx) => tx.update(note.id, { pts: [[420, 300]] }));
file = await open(await save(file, store)); store = loaded(file); page = pageFor(store, file);
note = store.all()[0];
ok(store.all().length === 1 && note.pts[0][0] === 420 && note.bcfGuid === topic, 'the saved PDF keeps the identity with the note', note);
let said = await page.importBcf(fromTool([ASKED]));
ok(store.all().length === 1 && replyIds(store.all()[0]).length === 1 && said === i18n.t('bcfin.nothing', { n: 1 }), 'the same file again adds nothing', { n: store.all().length, said });
await page.importBcf(fromTool([ASKED, ANSWERED], 'Closed'));
note = store.get(note.id);
ok(store.all().length === 1 && replyIds(note).join() === ['bcf-' + FIRST, 'bcf-' + SECOND].join(), 'a newer file adds only its new comment, to the note', { n: store.all().length, replies: replyIds(note) });
ok(note.status === 'Completed' && note.pts[0][0] === 420, 'and its status, with the note where it is now', note);

section('Exported again under the identity it came with');
store.change('reply', (tx) => tx.update(note.id, { replies: [...store.get(note.id).replies, cleanReply({ text: 'Confirmed: 650.', author: 'Ann' })] }));
let out = await page.exportBcf();
let ids = commentGuids(xmlOf(out.files, topic));
ok(topics(out.files).join() === topic && xmlOf(out.files, topic).includes('<Topic Guid="' + topic + '"'), 'the topic has the folder and Guid of the other tool', topics(out.files));
ok(ids.length === 3 && ids[0] === FIRST && ids[1] === SECOND && ![FIRST, SECOND, topic].includes(ids[2]), 'its comments keep their Guids; a reply written here gets one of ours', ids);
const kept = out.bytes;
await page.importBcf(out.bytes);
ok(store.all().length === 1 && replyIds(store.get(note.id)).length === 3, 'our own export read back adds nothing', store.all().map(replyIds));

section('A note another program moved');
file = await open(await movedElsewhere(await save(file, store), 60, -40)); store = loaded(file); page = pageFor(store, file);
note = store.all()[0];
ok(store.all().length === 1 && note.pts[0][0] !== 420 && note.bcfGuid === topic, 'keeps the identity, though the rest is read from the annotation', note);
await page.importBcf(fromTool([ASKED, ANSWERED], 'Closed'));
ok(store.all().length === 1 && replyIds(store.all()[0]).filter((id) => id.startsWith('bcf-')).length === 2, 'so the next import finds it', store.all().map(replyIds));

section('A copy is a new issue');
note = store.all()[0];
const [copy] = clipM.placeClip(clipM.makeClip([note], { sheet: note.sheet }), { sheet: note.sheet, author: 'Ann', delta: [30, -30] });
ok(copy && copy.bcfGuid === undefined, 'a copy does not carry the identity', copy);
store.change('paste', (tx) => tx.add(copy));
out = await page.exportBcf();
ok(topics(out.files).length === 2 && topics(out.files).includes(topic), 'and goes out as a topic of its own', topics(out.files));

section('One GUID never names two topics');
store.change('twin', (tx) => tx.add(makeMarkup({ sheet: note.sheet, type: 'note', pts: [[100, 100]], bcfGuid: TOPIC })));   // two people imported the same file and merged
out = await page.exportBcf();
ok(topics(out.files).length === 3 && topics(out.files).filter((g) => g === topic).length === 1, 'a second holder gets a folder of its own', topics(out.files));
const later = makeMarkup({ id: 'later', sheet: note.sheet, type: 'note', pts: [[50, 50]] });
const clash = makeMarkup({ sheet: note.sheet, type: 'note', pts: [[60, 60]], bcfGuid: await guidFor('topic:later') });
const pair = unzip((await buildBcf([{ markup: clash }, { markup: later }])).bytes);
ok(topics(pair).length === 2 && topics(pair).includes(await guidFor('topic:later')), 'another markup keeps the GUID that is its own', topics(pair));

section('Only a GUID is taken');
ok(['../../up', 'x', 7, [topic], null].every((v) => makeMarkup({ sheet: 'f1:0', type: 'note', pts: [[1, 1]], bcfGuid: v }).bcfGuid === undefined), 'anything else is dropped');
const priv = JSON.parse(writer.privateData(imported, [0, 0, 1, 1]));
ok(reader.fromPrivate(JSON.stringify({ ...priv, bcfGuid: '..\\..\\x' }), { rect: [0, 0, 1, 1] }, 'f1:0').bcfGuid === undefined, 'from a tampered file too');
store.change('bad', (tx) => tx.update(note.id, { bcfGuid: '../../up' }));   // as a Live peer or an add-on could set it
out = await page.exportBcf();
ok(topics(out.files).length === 3 && [...out.files.keys()].every((k) => !k.includes('..')), 'and it never becomes a folder name', [...out.files.keys()]);

section('Show and hide notes keep it in the file');
let fresh = await open(blank);
fresh = await open(await save(fresh, new Store(), { notes: [{ ...clone(imported), scope: 'note', sheet: 0, v: 1 }], sealed: [] }));
const hidden = fresh.markups.find((m) => m.scope === 'note');
ok(hidden?.bcfGuid === topic, 'the notes of the file keep the identity', hidden);

section('Slip-sheet: the issue goes on with the note');
const revA = await open(blank, 'rev-a.pdf', 'f1'), revB = await open(blank, 'rev-b.pdf', 'f2');
store = loaded(revA);
await pageFor(store, revA).importBcf(fromTool([ASKED]));
note = store.all()[0];
await slip(store, revA, revB);
let carried = store.onSheet('f2:0')[0], behind = store.get(note.id);
ok(carried?.bcfGuid === topic && replyIds(carried).join() === 'bcf-' + FIRST, 'the note on the new sheet has the issue and its comment', carried);
ok(behind && !behind.bcfGuid && behind.replies.length === 1 && !replyIds(behind)[0].startsWith('bcf-'), 'the one left behind lets it go', behind);
page = pageFor(store, revA, revB);
await page.importBcf(fromTool([ASKED, ANSWERED]));
ok(store.all().length === 2 && replyIds(store.get(carried?.id)).length === 2 && replyIds(store.get(note.id)).length === 1, 'a later import goes to the new sheet', store.all().map(replyIds));
out = await page.exportBcf();
ok(xmlOf(out.files, topic).includes('<Filename>rev-b.pdf</Filename>') && commentGuids(xmlOf(out.files, topic)).join() === [FIRST, SECOND].join(), 'and the topic is exported from the new sheet', xmlOf(out.files, topic));
store.undo(); store.undo();   // the import, then the whole slip-sheet
ok(store.all().length === 1 && store.get(note.id).bcfGuid === topic && replyIds(store.get(note.id)).join() === 'bcf-' + FIRST, 'undo gives the note its issue back', store.all());

section('Comments written here keep their Guids through a slip-sheet and a move elsewhere');
/** A note from the tool's topic, with a comment and a status change written here, exported once. */
async function answered() {
  const f = await open(blank), s = loaded(f), p = pageFor(s, f);
  await p.importBcf(fromTool([ASKED]));
  const n = s.all()[0];
  s.change('reply', (tx) => tx.update(n.id, { status: 'Accepted', replies: [...n.replies, cleanReply({ text: 'Done on A-101', author: 'Ann' }), statusReply('Accepted', 'Ann')] }));
  return { pdf: f, marks: s, id: n.id, sent: await p.exportBcf() };
}
const viewpoint = (files) => xmlOf(files, topic).match(/<Viewpoints Guid="([^"]+)"/)?.[1];
const sameGuids = (x, y) => commentGuids(xmlOf(x, topic)).join() === commentGuids(xmlOf(y, topic)).join() && viewpoint(x) === viewpoint(y);
let was = await answered();
const next = await open(blank, 'rev-b.pdf', 'f2');
await slip(was.marks, was.pdf, next);
out = await pageFor(was.marks, was.pdf, next).exportBcf();
ok(sameGuids(out.files, was.sent.files), 'after a slip-sheet the comments and the viewpoint have the Guids they were sent with', commentGuids(xmlOf(out.files, topic)));
file = await open(await save(next, was.marks), 'rev-b.pdf', 'f3'); store = loaded(file);
said = await pageFor(store, file).importBcf(was.sent.bytes);
ok(said === i18n.t('bcfin.nothing', { n: 1 }) && store.all()[0].replies.length === 3, 'so what was sent before the slip-sheet adds nothing', { said, replies: store.all().map(replyIds) });
was = await answered();
file = await open(await movedElsewhere(await save(was.pdf, was.marks), 60, -40)); store = loaded(file); page = pageFor(store, file);
out = await page.exportBcf();
ok(store.all()[0].id === was.id && sameGuids(out.files, was.sent.files), 'a note another program moved keeps its id and those Guids', commentGuids(xmlOf(out.files, topic)));
said = await page.importBcf(was.sent.bytes);
ok(said === i18n.t('bcfin.nothing', { n: 1 }) && store.all()[0].replies.length === 3, 'and what was sent before the move adds nothing', { said, replies: store.all().map(replyIds) });

section('Other notes another program moved');
file = await open(blank); store = loaded(file);
await pageFor(store, file).importBcf(fromTool([ASKED], 'Closed'));
file = await open(await movedElsewhere(await save(file, store), 60, -40)); store = loaded(file);
ok(store.all()[0].status === 'Completed' && replyIds(store.all()[0]).join() === 'bcf-' + FIRST, 'a Completed one gains no status comment', store.all()[0]);
file = await open(blank); store = new Store();
store.change('draw', (tx) => tx.add(makeMarkup({ sheet: file.pages[0].key, type: 'note', pts: [[200, 500]], comment: 'Drawn here' })));
const drawn = store.all()[0].id, own = topics((await pageFor(store, file).exportBcf()).files)[0], saved = await save(file, store);
file = await open(await movedElsewhere(saved, 60, -40)); store = loaded(file);
await pageFor(store, file).importBcf(fromTool([ANSWERED], 'Open', own));
ok(store.all().length === 1 && replyIds(store.all()[0]).join() === 'bcf-' + SECOND, 'a note drawn here is still found by its own topic', store.all());
store = loaded(await open(await pastedElsewhere(saved)));
ok(store.all().length === 2 && store.get(drawn)?.pts[0][0] === 200, 'a copy another program pasted does not take the id from the note', store.all());
file = await open(blank); store = loaded(await open(saved));
const offPrint = { ...clone(store.get(drawn)), scope: 'note', sheet: 0, v: 1, comment: 'Kept off the print' };
store = loaded(await open(await movedElsewhere(await save(file, store, { notes: [offPrint], sealed: [] }), 60, -40)));
ok(store.everything().length === 2 && store.get(drawn)?.comment === 'Kept off the print', 'nor from a show and hide note of the file', store.everything());

section('Two notes hold one issue');
file = await open(blank); store = new Store(); page = pageFor(store, file);
store.change('two', (tx) => { for (const [id, p] of [['mc-second', 1], ['mc-first', 0]]) tx.add(makeMarkup({ id, sheet: file.pages[p].key, type: 'note', pts: [[100, 100]], bcfGuid: TOPIC })); });
const theirs = await guidFor('topic:mc-second');
await page.importBcf(toolTopics([[TOPIC, [ASKED]], [theirs, [ANSWERED]]]));
ok(replyIds(store.get('mc-first')).join() === 'bcf-' + FIRST && replyIds(store.get('mc-second')).join() === 'bcf-' + SECOND, 'each topic comes back to the note export sends it from', store.all().map(replyIds));
out = await page.exportBcf();
ok(commentGuids(xmlOf(out.files, theirs)).length === 1 && commentGuids(xmlOf(out.files, theirs))[0] !== SECOND, 'the note without the topic sends its comments as new ones', commentGuids(xmlOf(out.files, theirs)));
const THIRD = '11111111-2222-4333-8444-555555555555', FOURTH = '66666666-7777-4888-9999-aaaaaaaaaaaa';
await page.importBcf(toolTopics([[TOPIC, [[THIRD, 'third']]], [await guidFor('topic:mc-first'), [[FOURTH, 'fourth']]]]));
ok(replyIds(store.get('mc-first')).join() === ['bcf-' + FIRST, 'bcf-' + THIRD, 'bcf-' + FOURTH].join(), 'two topics that come back onto one note both keep their comment', replyIds(store.get('mc-first')));

section('No Guid is used twice');
file = await open(blank); store = new Store();
store.change('add', (tx) => tx.add(makeMarkup({ id: 'mc-orig', sheet: file.pages[0].key, type: 'note', pts: [[100, 100]], replies: [{ id: 'r1', text: 'hello' }] })));
const sentFirst = await pageFor(store, file).exportBcf();
const copies = new Store(), copyPage = pageFor(copies, file);
await copyPage.importBcf(sentFirst.bytes);
copies.change('merge', (tx) => tx.add(clone(store.get('mc-orig'))));
const guidsIn = (files) => topics(files).flatMap((g) => commentGuids(xmlOf(files, g)));
let all = guidsIn((await copyPage.exportBcf()).files);
ok(all.length === 2 && new Set(all).size === 2, 'the original merged back beside the note made from it', all);
const older = makeMarkup({ sheet: file.pages[0].key, type: 'note', pts: [[5, 5]], replies: [{ id: 'bcf-' + await guidFor('comment:mc-orig:r1'), text: 'hello' }] });
all = guidsIn(unzip((await buildBcf([{ markup: older }, { markup: store.get('mc-orig') }])).bytes));
ok(all.length === 2 && new Set(all).size === 2, 'nor beside a note an earlier version made from it', all);
file = await open(blank); store = loaded(file); page = pageFor(store, file);
await page.importBcf(fromTool([ASKED]));
const held = store.all()[0];
store.change('reply', (tx) => tx.update(held.id, { replies: [...held.replies, cleanReply({ text: 'Done', author: 'Ann' })] }));
const written = guidsIn((await page.exportBcf()).files)[1];
store.change('add', (tx) => tx.add(makeMarkup({ sheet: file.pages[0].key, type: 'note', pts: [[5, 5]], replies: [{ id: 'bcf-' + written, text: 'Done' }] })));
all = guidsIn((await page.exportBcf()).files);
ok(all.length === 3 && new Set(all).size === 3, 'nor when that comment was written under a topic from a file', all);

section('A field record keeps its Guids');
file = await open(blank); store = new Store(); page = pageFor(store, file);
const rfi = makeRecord({ type: 'rfi', sheet: file.pages[0].key, title: 'Which door swing?', replies: [{ kind: 'comment', text: 'Outward.', author: 'Bo' }] });
store.change('rfi', (tx) => tx.setRecord(rfi));
const fromRecord = (await buildBcf([{ record: recordTopic(rfi, { title: 'rev-a' }), sheetTitle: 'rev-a', box: [0, 0, 10, 10] }])).bytes;
await page.importBcf(fromRecord);
out = await page.exportBcf();
const theRecord = topics(unzip(fromRecord))[0], theNote = topics(out.files)[0];
ok(theNote !== theRecord && !guidsIn(out.files).includes(guidsIn(unzip(fromRecord))[0]), 'a note made from its BCF file goes out under Guids of its own', { theRecord, theNote });
said = await page.importBcf(fromRecord);
ok(said === i18n.t('bcfin.nothing', { n: 1 }), 'and the same file again adds nothing', said);

section('Notes that do not print still take the import');
for (const where of ['note', 'private', 'pasteboard']) {
  file = await open(blank); store = loaded(file); page = pageFor(store, file);
  if (where !== 'pasteboard') store.defaultScope = where;   // "New markups are"
  await page.importBcf(fromTool([ASKED]));
  if (where === 'pasteboard') store.offPage = () => true;   // the note is dragged off the page
  await page.importBcf(fromTool([ASKED, ANSWERED]));
  ok(store.everything().length === 1 && !store.all().length && replyIds(store.everything()[0]).length === 2, where + ': one note, not one per import', store.everything().map(replyIds));
}

section('The BCF 2.1 schemas');
const py = path.join(ROOT, 'tools/markupcraft-test/venv/bin/python');
if (fs.existsSync(py)) {
  const { spawnSync } = await import('node:child_process');
  const f = path.join(os.tmpdir(), 'markupcraft-bcf-identity.bcfzip');
  fs.writeFileSync(f, kept);
  const r = spawnSync(py, [path.join(ROOT, 'tools/markupcraft-test/bcf_check.py'), f], { encoding: 'utf8' });
  ok(r.status === 0, 'an export with kept GUIDs is valid against the XSDs', r.stdout || r.stderr);
  fs.rmSync(f);
} else console.log('  skip BCF schema check: python3 -m venv tools/markupcraft-test/venv && tools/markupcraft-test/venv/bin/pip install lxml');

console.log(`\n${pass} checks passed, ${fail} failed`);
process.exit(fail ? 1 : 0);

/** Slip-sheet through the page's own code (slip-ui.js): the revised file opens, the first pair is carried, nothing is stamped. */
async function slip(target, oldFile, newFile) {
  const input = { files: [{ name: newFile.name }], value: '', addEventListener(type, fn) { this[type] = fn; } };
  const files = [oldFile];
  const ST = { sheets: sheetsOf(oldFile) };
  globalThis.document = { createElement: (tag) => ({ tagName: tag.toUpperCase(), dataset: {}, setAttribute() {}, append() {}, addEventListener() {} }) };
  await new Promise((done) => {
    mountSlip({
      ST, $: () => input, ui: {}, store: target, files, sheetByKey: (k) => ST.sheets.find((s) => s.page.key === k),
      status: () => {}, ask: async () => {}, askAuthor: async () => 'Ann', commitEdit: () => {}, cancelOps: () => {}, refreshAll: done,
      openFiles: async () => { files.push(newFile); ST.sheets.push(...sheetsOf(newFile)); return true; },
      dialog: async () => ({ key: 'carry', form: { querySelectorAll: () => [{ dataset: { i: '0' } }] } }),
    });
    input.change();
  });
  delete globalThis.document;
}
