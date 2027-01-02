#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * MarkupCraft groups of markups (NOTES.2) without a browser: the model and its one-step undo, picking, the clipboard, Live's
 * wire ops, and the file: PDF grouped annotations (/IRT with /RT /Group) out and back, groups made by another program, and a
 * file without groups.
 *   node bin/test-markupcraft-groups.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.join(ROOT, 'public_html/assets/apps/markupcraft/dev');
const TOOLS = path.join(ROOT, 'tools/markupcraft-test/node_modules');
const imp = (f) => import(pathToFileURL(path.join(APP, f)).href);
const pdfjs = await import(pathToFileURL(path.join(TOOLS, 'pdfjs-dist/legacy/build/pdf.mjs')).href);
const PDFLib = await import(pathToFileURL(path.join(ROOT, 'public_html/assets/vendor/pdf-lib/current/pdf-lib.esm.js')).href);
const i18n = await imp('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const model = await imp('model.js');
const groups = await imp('groups.js');
const reader = await imp('pdf-read.js');
const writer = await imp('pdf-write.js');
const clipM = await imp('clip.js');
const liveM = await imp('live.js');
const env = { pdfjs, pdfLib: PDFLib, docOptions: { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts') + '/' } };

let pass = 0, fail = 0;
const ok = (c, label, d) => { if (c) { pass++; console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (d !== undefined ? ' — ' + JSON.stringify(d)?.slice(0, 300) : '')); } };
const section = (s) => console.log('\n== ' + s);

const N = (s) => PDFLib.PDFName.of(s);
const open = (bytes) => reader.openPdf(env, bytes.slice(), { fileId: 'f1', name: 't.pdf' });
const pageOf = (i, markups) => ({ index: i, markups, cal: null, calCleared: true, badge: 0, sheetName: null, legendOf: () => [] });
const save = (bytes, markups, removeRefs = new Set(), notes = null) => writer.writeMarkedUp(PDFLib, bytes, { pages: [pageOf(0, markups)], removeRefs, notes });
async function blankPdf() { const d = await PDFLib.PDFDocument.create(); d.addPage([612, 792]); return d.save({ useObjectStreams: false }); }
/** The sticky notes the released readers (0.16, 0.17) lose on open and save: they never read a /Text with /IRT and /RT /Group as a
 *  markup (not even with our private data on it), and saving drops it when the annotation it names is one they rewrite. */
const releasedLose = (annots) => annots.filter((a) => a.sub === 'Text' && a.rt === 'Group' && annots.some((h) => h.ref === a.irt && h.mine)).map((a) => a.nm);
/** The first page's annotations as the file holds them. */
async function raw(bytes) {
  const d = await PDFLib.PDFDocument.load(bytes, { updateMetadata: false });
  const arr = d.getPage(0).node.lookupMaybe(N('Annots'), PDFLib.PDFArray);
  return (arr?.asArray() || []).map((ref) => {
    const a = d.context.lookup(ref), text = (k) => a.get(N(k))?.decodeText?.() ?? '';
    return { ref: String(ref), sub: String(a.get(N('Subtype'))).slice(1), irt: a.get(N('IRT')) ? String(a.get(N('IRT'))) : '', rt: a.get(N('RT')) ? String(a.get(N('RT'))).slice(1) : '', nm: text('NM'), contents: text('Contents'), mine: text('MarkupCraft') };
  });
}

const rect = (id, x, extra = {}) => model.makeMarkup({ id, sheet: 'f1:0', type: 'rect', rect: [x, 100, x + 60, 150], author: 'Ann', ...extra });
const word = (n) => 'Group ' + n;
function storeWith(...ms) { const st = new model.Store(); st.load(ms.map((m) => ({ ...m }))); return st; }
const gid = (st, id) => st.get(id).group?.id || '';

section('Group and ungroup');
let st = storeWith(rect('a', 10), rect('b', 100), rect('c', 200), rect('d', 300), rect('far', 10, { sheet: 'f1:1' }), rect('ro', 400, { locked: true }));
ok(!groups.canGroup(st, ['a']) && !groups.canGroup(st, ['a', 'ro']) && !groups.canGroup(st, ['a', 'far']), 'one markup, a read-only one or two sheets do not group');
ok(groups.makeGroup(st, ['a'], 'g', word) === null && st.undoStack.length === 0, 'and leave no undo step');
const made = groups.makeGroup(st, ['a', 'b', 'ro'], 'group', word);
ok(made.name === 'Group 1' && made.n === 2 && gid(st, 'a') === made.id && gid(st, 'b') === made.id && !st.get('ro').group, 'two markups make Group 1; the read-only one stays out', made);
ok(st.undoStack.length === 1, 'one undo step');
st.undo();
ok(!st.get('a').group && !st.get('b').group, 'undo takes the group away');
st.redo();
ok(gid(st, 'a') === made.id && gid(st, 'b') === made.id, 'redo brings it back');
ok([...groups.withMembers(st, ['b'])].sort().join() === 'a,b', 'picking a member picks them all');
ok(!groups.canGroup(st, ['a', 'b']) && !groups.canGroup(st, ['a']), 'a whole group is not grouped again');
ok(groups.canUngroup(st, ['a']) && !groups.canUngroup(st, ['c']), 'Ungroup is offered on a member only');
const two = groups.makeGroup(st, ['c', 'd'], 'group', word);
ok(two.name === 'Group 2', 'the next one is Group 2');
ok(groups.renameGroup(st, 'a', '  Doors\u0007 ', 'rename') && st.get('a').group.name === 'Doors' && st.get('b').group.name === 'Doors', 'a new name goes on every member');
ok(!groups.renameGroup(st, 'a', '   ', 'rename') && !groups.renameGroup(st, 'far', 'x', 'rename'), 'an empty name or a markup with no group changes nothing');
st.undo();
ok(st.get('a').group.name === 'Group 1' && st.get('b').group.name === 'Group 1', 'renaming is one undo step');
const all = groups.makeGroup(st, ['a', 'c'], 'group', word);
ok(all.n === 4 && ['a', 'b', 'c', 'd'].every((id) => gid(st, id) === all.id), 'grouping members of two groups makes one of all four', all);
st.undo();
ok(gid(st, 'a') === made.id && gid(st, 'c') === two.id, 'undo gives the two groups back');
const before = st.undoStack.length;
ok(groups.ungroup(st, ['b'], 'ungroup').n === 2 && !st.get('a').group && !st.get('b').group && !!st.get('c').group && st.undoStack.length === before + 1, 'ungroup takes apart the whole group, only that one, in one step');
st.undo();
ok(gid(st, 'a') === made.id, 'undo groups it again');
st.change('del', (tx) => tx.remove('b'));
ok(!groups.groupsOf(st.everything()).has('a') && !groups.canUngroup(st, ['a']), 'one member left is a plain markup');
st.undo();
ok(groups.groupsOf(st.everything()).get('a')?.members.length === 2, 'undo of the delete brings the group back');

section('Locked layers and drags');
st = storeWith(rect('a', 10), rect('b', 100, { layer: 'L' }), rect('c', 200), rect('d', 300));
groups.makeGroup(st, ['a', 'b'], 'group', word);
ok(groups.heldByLayer(st, st.everyOn('f1:0')).size === 0, 'nothing held while layers are open');
st.setLayer('L', { locked: true });
ok([...groups.heldByLayer(st, st.everyOn('f1:0'))].sort().join() === 'a,b', 'a member on a locked layer holds the whole group');
ok(groups.pickFromList(st, ['a', 'b']).length === 0, 'so a list does not take it either');
ok(groups.keptOnLock(st, ['a', 'c']).join() === 'c', 'a member chosen before the lock is let go with its held group');
ok(!groups.canUngroup(st, ['a']) && groups.ungroup(st, ['a'], 'ungroup').n === 0 && gid(st, 'a') === gid(st, 'b') && !!gid(st, 'a'), 'nor can it be ungrouped, even from a member on an open layer');
ok(groups.renameGroup(st, 'a', 'Other', 'rename') === false && st.get('a').group.name !== 'Other', 'or renamed');
ok(!groups.canGroup(st, ['a', 'c']) && groups.makeGroup(st, ['a', 'c'], 'group', word) === null, 'or grouped into another');
ok(!groups.canGroup(st, ['b', 'd']) && groups.lockBars(st, ['b', 'd']) && !groups.lockBars(st, ['c', 'd']), 'and no markup on a locked layer is grouped');
groups.makeGroup(st, ['c', 'd'], 'group', word);
ok(groups.ungroup(st, ['a', 'c'], 'ungroup').n === 2 && !!gid(st, 'a') && !gid(st, 'c'), 'with a held and a free group chosen, only the free one is taken apart');
st.setLayer('L', { locked: false });
const shown = st.everyOn('f1:0');
ok([...groups.pickedWith(st, [st.get('a'), st.get('c')], shown, true)].join() === 'c', 'a window that must hold things leaves out a half-held group');
ok([...groups.pickedWith(st, [st.get('a')], shown, false)].sort().join() === 'a,b', 'a crossing drag takes the whole group');
ok([...groups.pickedWith(st, [st.get('a'), st.get('b'), st.get('d')], shown, true)].sort().join() === 'a,b,d', 'a window round all of it takes it');
ok(groups.pickFromList(st, ['a', 'b']).sort().join() === 'a,b', 'unlocked, a list takes all of it');
st.setLayer('L', { hidden: true });
ok(groups.pickFromList(st, ['a', 'b']).join() === 'a', 'and only the members that can be seen');
ok([...groups.withMembers(st, ['a'])].join() === 'a' && [...groups.withMembers(st, ['a'], { hidden: true })].sort().join() === 'a,b', 'a member on a hidden layer is not selected with its group');
ok(groups.canGroup(st, ['a', 'c']) && groups.makeGroup(st, ['a', 'c'], 'group', word).n === 3 && gid(st, 'b') === gid(st, 'c'), 'but grouping again takes it along, so no group is split');

section('Clipboard');
st = storeWith(rect('a', 10), rect('b', 100), rect('c', 200));
const g0 = groups.makeGroup(st, ['a', 'b'], 'group', word);
const clip = clipM.cleanClip(JSON.stringify(clipM.makeClip(st.everything(), {})));
const p1 = clipM.placeClip(clip, { sheet: 'f1:0', delta: [5, -5] });
const p2 = clipM.placeClip(clip, { sheet: 'f1:0', delta: [9, -9] });
ok(p1[0].group && p1[0].group.id === p1[1].group.id && p1[0].group.id !== g0.id && !p1[2].group, 'a pasted group is a group of its own', p1.map((m) => m.group));
ok(p2[0].group.id !== p1[0].group.id && p1[0].group.name === 'Group 1', 'each paste is another, with the same name');
const lone = clipM.placeClip(clipM.makeClip([st.get('a')], {}), { sheet: 'f1:0', delta: [0, 0] });
ok(!lone[0].group, 'one copied member is a plain markup');

section('Live');
const host = storeWith(rect('a', 10), rect('b', 100)), far = storeWith(rect('a', 10), rect('b', 100));
const lh = liveM.createLive(host, { files: () => [] }), lf = liveM.createLive(far, { files: () => [] });
const sent = [];
host.on((kind, info) => { if (kind === 'change') sent.push(lh.opsOf(info.ops)); });
const live1 = groups.makeGroup(host, ['a', 'b'], 'group', word);
ok(sent.length === 1 && lf.validate(sent[0]) === null, 'grouping is one batch the others accept', sent);
lf.apply(sent[0]);
ok(far.get('a').group?.id === live1.id && far.get('b').group?.id === live1.id && far.get('b').group.name === 'Group 1', 'they get the group');
groups.ungroup(host, ['a'], 'ungroup');
lf.apply(sent[1]);
ok(!far.get('a').group && !far.get('b').group, 'and lose it when it is taken apart');

section('A file without groups');
const base = await blankPdf();
const plain = await save(base, [rect('a', 10), rect('b', 100)]);
let annots = await raw(plain.bytes);
ok(annots.length === 2 && annots.every((a) => !a.irt && !a.rt && !JSON.parse(a.mine).group && !a.mine.includes('"group"')), 'nothing of groups is written', annots);
const old = await open(plain.bytes);
ok(old.markups.length === 2 && old.markups.every((m) => !m.group), 'and it opens with no group');

section('Our groups in a PDF');
st = storeWith(rect('a', 10, { comment: 'first words' }), rect('b', 100, { comment: 'second words' }), rect('c', 200),
  model.makeMarkup({ id: 'n', sheet: 'f1:0', type: 'note', pts: [[50, 400]], comment: 'note words', author: 'Ann' }));
const g1 = groups.makeGroup(st, ['a', 'b', 'n'], 'group', word);
groups.renameGroup(st, 'a', 'Doors', 'rename');
const first = await save(base, st.everyOn('f1:0'));
annots = await raw(first.bytes);
const head = annots.find((a) => a.nm === 'a');
ok(head && !head.irt && annots.filter((a) => a.irt === head.ref && a.rt === 'Group').map((a) => a.nm).join() === 'b', 'the others name the first with /IRT and /RT /Group, a sticky note does not', annots.map((a) => [a.nm, a.irt, a.rt]));
ok(!annots.find((a) => a.nm === 'c').irt, 'a markup outside the group does not');
let back = await open(first.bytes);
const bm = (id) => back.markups.find((m) => m.id === id);
ok(back.markups.length === 4 && ['a', 'b', 'n'].every((id) => bm(id)?.group?.id === g1.id && bm(id).group.name === 'Doors') && !bm('c').group, 'it reopens as the same group, the note member too', back.markups.map((m) => [m.id, m.group]));
ok(bm('b').comment === 'second words' && bm('n').comment === 'note words' && bm('n').type === 'note' && back.replyCount === 0, 'each member keeps its own words; none reads as a reply');
const again = await save(back.bytes, back.markups, back.removeRefs);
annots = await raw(again.bytes);
ok(annots.length === 4 && annots.filter((a) => a.rt === 'Group').length === 1 && annots.every((a) => !a.irt || annots.some((h) => h.ref === a.irt)), 'saved again: the same annotations, pointing at each other');
st = storeWith(...back.markups);
groups.ungroup(st, ['a'], 'ungroup');
const apart = await save(back.bytes, st.everything(), back.removeRefs);
annots = await raw(apart.bytes);
ok(annots.length === 4 && annots.every((a) => !a.irt && !a.rt) && (await open(apart.bytes)).markups.every((m) => !m.group), 'ungrouped, then saved: no trace');
const noteFile = await save(base, [rect('a', 10, { group: { id: 'gx', name: 'Mixed' } })], new Set(), { notes: [{ ...rect('s', 300, { group: { id: 'gx', name: 'Mixed' } }), scope: 'note', sheet: 0, v: 1 }], sealed: [] });
back = await open(noteFile.bytes);
ok(back.markups.length === 2 && back.markups.every((m) => m.group?.id === 'gx'), 'a note keeps its group in the notes stream', back.markups.map((m) => [m.id, m.group]));

section('A copy of the same PDF open beside it');
{
  const from = storeWith(rect('p1', 10), rect('p2', 100), rect('p3', 200));
  groups.makeGroup(from, ['p1', 'p2'], 'group', word);
  const bytes = (await save(await blankPdf(), from.onSheet('f1:0'))).bytes;
  const one = await open(bytes), copy = await reader.openPdf(env, bytes.slice(), { fileId: 'f2', name: 'copy.pdf' });
  const both = new model.Store();
  both.load(one.markups); both.load(copy.markups);
  const there = both.onSheet('f2:0'), member = there.find((m) => m.group);
  const got = [...groups.withMembers(both, [member.id])].map((id) => both.get(id).sheet);
  ok(both.onSheet('f1:0').length === 3 && there.length === 3 && got.length === 2 && got.every((k) => k === 'f2:0'), 'picking the group in the copy takes nothing of the first file', got);
  both.change('delete', (tx) => { for (const id of groups.withMembers(both, [member.id])) tx.remove(id); });
  ok(both.onSheet('f1:0').length === 3 && groups.groupsOf(both.onSheet('f1:0')).size === 2 && both.onSheet('f2:0').length === 1, 'deleting it there leaves the first file and its group whole');
  both.undo();
  const { bytes: out } = await writer.writeMarkedUp(PDFLib, copy.bytes, { pages: [pageOf(0, both.onSheet('f2:0'))], removeRefs: copy.removeRefs, ids: both.idsInFile('f2:') });
  const back = await raw(out), first = back.find((x) => x.nm === 'p1'), second = back.find((x) => x.nm === 'p2');
  ok(back.length === 3 && !!first && second?.irt === first.ref && second.rt === 'Group', 'the copy is saved with its own ids and its group', back.map((x) => [x.nm, x.irt, x.rt]));
}

section('Sticky notes in a group and the released readers');
const note = (id, x) => model.makeMarkup({ id, sheet: 'f1:0', type: 'note', pts: [[x, 400]], comment: 'words of ' + id, author: 'Ann' });
st = storeWith(rect('a', 10), note('n', 50), note('m', 90), rect('b', 100), note('p', 300), note('q', 340), rect('r', 400));
groups.makeGroup(st, ['a', 'n', 'm', 'b'], 'group', word);
groups.makeGroup(st, ['p', 'q', 'r'], 'group', word);   // a sticky note is first here
const sticky = await save(base, st.everyOn('f1:0'));
const resticky = await open(sticky.bytes);
const sticky2 = await save(resticky.bytes, resticky.markups, resticky.removeRefs);
for (const [when, out] of [['saved', sticky], ['reopened and saved again', sticky2]]) {
  annots = await raw(out.bytes);
  ok(annots.length === 7 && releasedLose(annots).length === 0, when + ': the released readers keep every sticky note', releasedLose(annots));
  const ref = (nm) => annots.find((x) => x.nm === nm).ref, irt = (nm) => annots.find((x) => x.nm === nm).irt;
  ok(irt('b') === ref('a') && irt('r') === ref('p'), when + ': shapes still name the first member, a sticky note too', annots.map((x) => [x.nm, x.irt, x.rt]));
  back = await open(out.bytes);
  const of = (id) => back.markups.find((m) => m.id === id);
  ok(['n', 'm', 'b'].every((id) => of(id)?.group?.id === of('a').group.id) && ['q', 'r'].every((id) => of(id)?.group?.id === of('p').group.id) && of('a').group.id !== of('p').group.id && back.replyCount === 0, when + ': every note is still in its group here', back.markups.map((m) => [m.id, m.group?.id]));
}

section('Groups from another program');
async function theirs() {
  const d = await PDFLib.PDFDocument.create();
  const page = d.addPage([612, 792]);
  const s = (v) => PDFLib.PDFString.of(v);
  const add = (o) => d.context.register(d.context.obj({ Type: 'Annot', F: 4, T: s('Bob'), C: [1, 0, 0], ...o }));
  const a = add({ Subtype: 'Square', Rect: [100, 100, 200, 160], Contents: s('primary words'), NM: s('sq1') });
  const b = add({ Subtype: 'Square', Rect: [220, 100, 320, 160], Contents: s('own words'), NM: s('sq2'), IRT: a, RT: 'Group' });
  const c = add({ Subtype: 'Text', Rect: [340, 138, 362, 160], Contents: s('note words'), NM: s('nt1'), IRT: a, RT: 'Group' });
  const stamp = add({ Subtype: 'Stamp', Rect: [100, 300, 200, 340], NM: s('st1'), IRT: a, RT: 'Group' });
  const held = add({ Subtype: 'Stamp', Rect: [100, 400, 200, 440], NM: s('st2') });
  const e = add({ Subtype: 'Circle', Rect: [220, 400, 320, 440], NM: s('ci1'), IRT: held, RT: 'Group' });
  page.node.set(N('Annots'), d.context.obj([a, b, c, stamp, held, e]));
  return d.save({ useObjectStreams: false });
}
const file = await theirs();
let other = await open(file);
const byComment = (w) => other.markups.find((m) => m.comment === w);
const A = byComment('primary words'), B = byComment('own words'), C = byComment('note words');
ok(A && B && C && A.group?.id && B.group?.id === A.group.id && C.group?.id === A.group.id && C.type === 'note', 'their group comes in as one, each with its own words', other.markups.map((m) => [m.type, m.comment, m.group?.id]));
ok(other.markups.filter((m) => m.type === 'foreign').length === 2 && other.markups.filter((m) => m.type === 'foreign').every((m) => !m.group), 'read-only annotations are not members');
ok(!other.markups.find((m) => m.type === 'ellipse').group, 'a markup grouped only with a read-only one comes in on its own');
ok(other.replyCount === 0 && other.markups.length === 6, 'all six annotations are there, none as a reply');
const resaved = await save(other.bytes, other.markups, other.removeRefs);
annots = await raw(resaved.bytes);
const lead = annots.find((x) => x.nm === A.id), kept = annots.find((x) => x.nm === 'st1'), circle = annots.find((x) => x.sub === 'Circle'), stamp2 = annots.find((x) => x.nm === 'st2');
ok(annots.length === 6 && kept && kept.irt === lead.ref && kept.rt === 'Group', 'the read-only member stays, pointed at the rewritten first one', annots.map((x) => [x.sub, x.nm, x.irt, x.rt]));
ok(circle.irt === stamp2.ref && circle.rt === 'Group', 'a markup grouped with a read-only annotation still is after a save');
ok(releasedLose(annots).length === 0, 'their sticky note is written so that the released readers keep it', releasedLose(annots));
other = await open(resaved.bytes);
ok(other.markups.filter((m) => m.group).length === 3 && new Set(other.markups.filter((m) => m.group).map((m) => m.group.id)).size === 1, 'the group survives the round trip');
const gone = await save(other.bytes, other.markups.filter((m) => !m.group), other.removeRefs);
annots = await raw(gone.bytes);
ok(annots.length === 3 && !annots.find((x) => x.nm === 'st1').irt && !annots.find((x) => x.nm === 'st1').rt, 'the group deleted: the read-only one is left, grouped with nothing');
// Their stamp names their sticky note, which is itself grouped with a square. The released readers leave that note alone and so
// keep the stamp; naming the note as it is written again would have them drop the stamp.
async function chained() {
  const d = await PDFLib.PDFDocument.create();
  const page = d.addPage([612, 792]);
  const add = (o) => d.context.register(d.context.obj({ Type: 'Annot', F: 4, ...o }));
  const a = add({ Subtype: 'Square', Rect: [100, 100, 200, 160] });
  const b = add({ Subtype: 'Text', Rect: [220, 138, 242, 160], IRT: a, RT: 'Group' });
  const c = add({ Subtype: 'Stamp', Rect: [100, 300, 200, 340], IRT: b, RT: 'Group' });
  page.node.set(N('Annots'), d.context.obj([a, b, c]));
  return d.save({ useObjectStreams: false });
}
const chain = await chained();
const opened = await open(chain);
annots = await raw((await save(chain, opened.markups, opened.removeRefs)).bytes);
ok(annots.length === 3 && annots.every((x) => !x.irt && !x.rt), 'a read-only annotation grouped with their sticky note stands on its own, so the released readers keep it', annots.map((x) => [x.sub, x.irt, x.rt]));

section('Untrusted group data');
ok(model.cleanGroup(null) === undefined && model.cleanGroup('x') === undefined && model.cleanGroup({ id: '../x' }) === undefined, 'a bad group is dropped');
ok(model.cleanGroup({ id: 'g1', name: 'a\nb' + 'x'.repeat(200) }).name.length === 80 && !model.cleanGroup({ id: 'g1', name: 'a\nb' }).name.includes('\n'), 'a name is one line of at most 80 characters');

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
