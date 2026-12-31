#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * Pages > Rotate page must not rename the sheet. A name read from the title block was read again on the turned page, where the
 * block is in another corner: "A-101 — CADCRAFT" became "A-101". Runs what the page command runs (the markups written into the
 * file, the page turned, the file read back) on the app's own sample and on sheets made here, then saves and reopens.
 * Run: node bin/test-markupcraft-sheet-name-turn.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const APP = path.join(ROOT, 'public_html/assets/apps/markupcraft/dev');
const TOOLS = path.join(ROOT, 'tools/markupcraft-test/node_modules');
if (!fs.existsSync(path.join(TOOLS, 'pdfjs-dist'))) { console.error('Run (cd tools/markupcraft-test && npm install) first.'); process.exit(2); }
const imp = (f) => import(pathToFileURL(path.join(APP, f)).href);
const pdfjs = await import(pathToFileURL(path.join(TOOLS, 'pdfjs-dist/legacy/build/pdf.mjs')).href);
const PDFLib = await import(pathToFileURL(path.join(ROOT, 'public_html/assets/vendor/pdf-lib/current/pdf-lib.esm.js')).href);
const i18n = await imp('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const reader = await imp('pdf-read.js');
const writer = await imp('pdf-write.js');
const pagesM = await imp('pages.js');
const { readTitleBlock } = await imp('titleblock.js');
const env = { pdfjs, pdfLib: PDFLib, docOptions: { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts/') } };

let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const N = (s) => PDFLib.PDFName.of(s);

const open = (bytes) => reader.openPdf(env, new Uint8Array(bytes), { fileId: 'f', name: 'set.pdf' });
const names = (rec) => rec.pages.map((p) => p.title);
/** The marked-up copy Save makes. */
const save = async (rec) => (await writer.writeMarkedUp(PDFLib, rec.bytes, { pages: rec.pages.map((p) => ({ index: p.index, markups: [], cal: null, sheetName: rec.sheetNames[p.key] || null })), removeRefs: rec.removeRefs })).bytes;
/** Pages > Rotate page on every page `idx`, as pages-ui.js does it. */
const turn = async (rec, idx, d) => open(await pagesM.rotatePages(PDFLib, await save(rec), idx, d));
/** The name as the page is seen, with nothing remembered: what the released app shows for any file. */
async function asSeen(rec, i) {
  const page = await rec.doc.getPage(i + 1);
  return reader.sheetInfo(rec.pages[i].label, 'set.pdf', i, readTitleBlock((await page.getTextContent()).items, page.getViewport({ scale: 1 }))).title;
}

const W = 1728, H = 1296;
/**
 * One sheet with a title block along its bottom edge. `rotate` is the page's own /Rotate; `lying` (90 or 270) draws the sheet on
 * its side on the paper, so that it stands upright when the page is at that turn. `number`: '' for a sheet that has none; `titleX`: where
 * its title starts.
 */
async function sheet({ rotate = 0, lying = 0, label = '', number = 'A-201', titleX = 1250 } = {}) {
  const doc = await PDFLib.PDFDocument.create();
  const helv = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
  const pg = doc.addPage(lying ? [H, W] : [W, H]);
  pg.setRotation(PDFLib.degrees(rotate));
  const put = (s, x, y, size) => pg.drawText(s, { ...(lying === 90 ? { x: H - y, y: x } : lying ? { x: y, y: W - x } : { x, y }), size, font: helv, rotate: PDFLib.degrees(lying) });
  for (const [s, x, y] of [['LIVING', 500, 800], ['KITCHEN', 500, 600], ['BATH', 900, 640], ['PROJECT', 40, 100], ['SHEET', 1500, 100]]) put(s, x, y, 7);
  put('SAMPLE HOUSE', 40, 80, 14); put('ROOF PLAN', titleX, 60, 13); if (number) put(number, 1500, 45, 40);
  if (label) doc.catalog.set(N('PageLabels'), doc.context.obj({ Nums: [0, doc.context.obj({ P: PDFLib.PDFString.of(label) })] }));
  return doc.save({ useObjectStreams: false });
}

// ---- the sample, its sheets as a person opens them, turned either way and all the way round
{
  const first = await open(fs.readFileSync(path.join(APP, 'samples/markupcraft-sample.pdf')));
  const was = names(first), all = first.pages.map((p) => p.index);
  ok(was[0] === 'A-101 — CADCRAFT', 'the sample\'s first sheet has its number and name', was);
  for (const d of [90, -90]) {
    let rec = first;
    for (let k = 1; k <= 4; k++) {
      rec = await turn(rec, all, d);
      ok(same(names(rec), was) && rec.pages.every((p) => p.rotate === ((d * k) % 360 + 360) % 360), 'the sample turned ' + d * k + '°: every sheet keeps its name', names(rec));
    }
  }
}

// ---- a sheet that comes upright: turned, saved, opened again
{
  const first = await open(await sheet());
  ok(first.pages[0].title === 'A-201 — ROOF PLAN' && first.pages[0].from === 'title block', 'a sheet reads as before when it is opened', first.pages[0].title);
  for (const d of [90, 180, 270]) {
    const rec = await turn(first, [0], d);
    ok(rec.pages[0].title === 'A-201 — ROOF PLAN' && rec.pages[0].sheetNo === 'A-201' && rec.pages[0].from === 'title block', 'turned ' + d + '°: the name stays', rec.pages[0].title);
    const bytes = await save(rec), again = await open(bytes);
    ok(again.pages[0].rotate === d && again.pages[0].title === 'A-201 — ROOF PLAN', 'turned ' + d + '°, saved and opened again: the name stays', again.pages[0].title);
    const pd = await PDFLib.PDFDocument.load(bytes, { updateMetadata: false });
    ok(!Object.keys(again.sheetNames).length && !pd.catalog.get(N('PageLabels')) && !pd.getPage(0).node.get(N('MarkupCraftSheet')), 'turned ' + d + '°: no name nobody typed is written into the file', again.sheetNames);
  }
}

// ---- a sheet whose own /Rotate stands it upright: read as before, and kept when it is turned
{
  const first = await open(await sheet({ rotate: 90, lying: 90 }));
  ok(first.pages[0].title === 'A-201 — ROOF PLAN', 'a file that comes turned: its title block is found', first.pages[0].title);
  for (const d of [90, -90, 180]) ok((await turn(first, [0], d)).pages[0].title === 'A-201 — ROOF PLAN', 'a file that comes turned, turned ' + d + '° more: the name stays');
}

// ---- a page that is turned in a file but was not turned here (the released app, another program) reads as it is seen
for (const [rotate, lying] of [[90, 0], [180, 0], [270, 0], [0, 90], [0, 270], [90, 270], [270, 90]]) {
  const rec = await open(await sheet({ rotate, lying }));
  ok(rec.pages[0].title === await asSeen(rec, 0), 'a file with /Rotate ' + rotate + (lying ? ' and a sheet drawn sideways' : '') + ' reads as it always did', rec.pages[0].title);
}

// ---- a sheet that comes lying on its side still gets its name when it is stood up, and keeps it from then on
{
  let rec = await open(await sheet({ lying: 270 }));
  ok(rec.pages[0].title !== 'A-201 — ROOF PLAN', 'a sheet lying on its side is read poorly (as before)', rec.pages[0].title);
  for (const d of [90, 90, 90, 90]) {
    rec = await turn(rec, [0], d);
    ok(rec.pages[0].title === 'A-201 — ROOF PLAN', 'a sheet that came on its side, now at ' + rec.pages[0].rotate + '°: its name is read upright', rec.pages[0].title);
  }
}

// ---- the same for a sheet without a number: upright it keeps its title, on its side it gets it when it is turned
{
  const first = await open(await sheet({ number: '' }));
  ok(first.pages[0].title === 'ROOF PLAN' && first.pages[0].sheetNo === '', 'a sheet without a number is named by its title', first.pages[0].title);
  for (const d of [90, 180, 270]) ok((await turn(first, [0], d)).pages[0].title === 'ROOF PLAN', 'a sheet without a number, turned ' + d + '°: the name stays');
  let rec = await open(await sheet({ number: '', lying: 270 }));
  ok(rec.pages[0].title !== 'ROOF PLAN', 'without a number, lying on its side: read poorly (as before)', rec.pages[0].title);
  for (const d of [-90, -90, -90, -90]) {
    rec = await turn(rec, [0], d);
    ok(rec.pages[0].title === 'ROOF PLAN', 'without a number, came on its side, now at ' + rec.pages[0].rotate + '°: its title is read upright', rec.pages[0].title);
  }
}

// ---- a sheet on its side whose title is found there but is too far from the number upright: a turn does not take the title away
{
  const first = await open(await sheet({ lying: 90, titleX: 940 })), up = await open(await sheet({ titleX: 940 }));
  ok(first.pages[0].title === 'A-201 — ROOF PLAN' && up.pages[0].title === 'A-201', 'the title is found on its side and not upright', [first.pages[0].title, up.pages[0].title]);
  for (const d of [90, 180, 270]) { const rec = await turn(first, [0], d); ok(rec.pages[0].title === 'A-201 — ROOF PLAN', 'a full name read on its side stays, turned ' + d + '°', rec.pages[0].title); }
}

// ---- a typed name and a page label still come first
{
  let rec = await open(await sheet());
  rec.sheetNames['f:0'] = { number: '', title: 'Roof, revised' };
  rec = await turn(rec, [0], 90);
  ok(rec.pages[0].title === 'A-201 — Roof, revised' && rec.pages[0].from === 'manual' && rec.pages[0].tb.title === 'ROOF PLAN', 'a typed title stays, and what the file says is still there under it', [rec.pages[0].title, rec.pages[0].tb]);
  rec = await turn(await open(await sheet({ label: 'S-7' })), [0], 90);
  ok(rec.pages[0].title === 'S-7 — ROOF PLAN' && rec.pages[0].from === 'label', 'a page label stays', rec.pages[0].title);
}

// ---- what is kept on the page is untrusted, and stays with its page
{
  const turned = (await turn(await open(await sheet()), [0], 90)).bytes;
  for (const bad of [PDFLib.PDFNumber.of(45), PDFLib.PDFNumber.of(-90), PDFLib.PDFString.of('0'), PDFLib.PDFName.of('x')]) {
    const pd = await PDFLib.PDFDocument.load(turned, { updateMetadata: false });
    pd.getPage(0).node.set(N('MarkupCraftTurn'), bad);
    const rec = await open(await pd.save({ useObjectStreams: false }));
    ok(rec.pages.length === 1 && rec.pages[0].title === await asSeen(rec, 0), 'a turn that is no quarter turn is ignored: ' + bad, rec.pages[0].title);
  }
  const two = await pagesM.insertPages(PDFLib, turned, await sheet({ rotate: 90 }), 0);
  const rec = await open(two.bytes);
  ok(rec.pages[1].title === 'A-201 — ROOF PLAN' && rec.pages[0].title === await asSeen(rec, 0), 'pages put in before a turned page: each is read its own way', names(rec));
}

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
