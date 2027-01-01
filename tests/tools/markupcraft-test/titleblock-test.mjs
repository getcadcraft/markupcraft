#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * titleblock-test.mjs — FX.1118: the sheet number read from a title block is never a transformer vector group (YNd11), and a labelled
 * drawing number (DWG NO NPT-E-GA-001) is read whole. Plain sheet numbers keep working. Run: node tools/markupcraft-test/titleblock-test.mjs
 * (npm test runs it as bin/test-markupcraft-titleblock.mjs). The two substation sheets the fault was found on are not public: a sheet
 * with the same trap is made here with pdf-lib and read back through pdf.js, and the two real ones are read as well where they are.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const { readTitleBlock } = await import(pathToFileURL(path.join(REPO, 'public_html/assets/apps/markupcraft/dev/titleblock.js')).href);
let pass = 0, fail = 0;
const ok = (c, m, x = '') => { if (c) { pass++; console.log('  ok   ' + m); } else { fail++; console.log('  FAIL ' + m + ' ' + x); } };

const vp = { transform: [1, 0, 0, -1, 0, 1000], width: 1000, height: 1000 };
const item = (str, x, yUp, size = 12) => ({ str, transform: [size, 0, 0, size, x, yUp], width: str.length * size * 0.5 });
const read = (...items) => readTitleBlock(items, vp);

console.log('== synthetic');
ok(read(item('YNd11', 500, 400), item('A-101', 800, 80), item('FLOOR PLAN', 800, 120, 20)).number === 'A-101', 'A-101 wins over YNd11');
ok(read(item('YNd11', 500, 400)) === null, 'a lone YNd11 is no sheet number');
for (const g of ['YNd11', 'Dyn11', 'Yzn1', 'Dd0', 'YNyn0', 'Yy0', 'DYN5']) ok(!read(item(g, 800, 80))?.number, g + ' is a vector group');
for (const n of ['A-101', 'A1.01', 'KA1-1', 'M-201A', 'E2.1', 'A101']) ok(read(item(n, 800, 80))?.number === n.toUpperCase(), n + ' is still a sheet number');
ok(read(item('DWG NO NPT-E-GA-001', 800, 80), item('YNd11', 300, 500)).number === 'NPT-E-GA-001', 'a labelled drawing number is read whole');
ok(read(item('Drawing No. E-GA-01', 800, 80)).number === 'E-GA-01', 'Drawing No. label');

const pdfjs = await import(pathToFileURL(path.join(REPO, 'tools/markupcraft-test/node_modules/pdfjs-dist/legacy/build/pdf.mjs')).href);
const PDFLib = await import(pathToFileURL(path.join(REPO, 'public_html/assets/vendor/pdf-lib/current/pdf-lib.esm.js')).href);
async function readSheet(bytes) {
  const task = pdfjs.getDocument({ data: bytes, useSystemFonts: true }), doc = await task.promise;
  const page = await doc.getPage(1);
  const { items } = await page.getTextContent();
  const r = readTitleBlock(items, page.getViewport({ scale: 1 }));
  await task.destroy();
  return { r, words: items.map((it) => it.str.trim()).filter(Boolean) };
}

/** An A1 single-line diagram whose only bare look-alike of a sheet number is the transformer's vector group, in larger letters than its title block. */
async function substationSheet(rev) {
  const doc = await PDFLib.PDFDocument.create();
  const font = await doc.embedFont(PDFLib.StandardFonts.Helvetica);
  const W = 2384, H = 1684, page = doc.addPage([W, H]);
  const text = (s, x, y, size) => page.drawText(s, { x, y, size, font });
  const line = (x1, y1, x2, y2) => page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 1 });
  page.drawRectangle({ x: 40, y: 40, width: W - 80, height: H - 80, borderWidth: 2 });
  // the body: an incoming line, the transformer with its rating, the busbar; revision C adds a feeder
  line(900, 1500, 900, 1160);
  page.drawCircle({ x: 900, y: 1120, size: 40, borderWidth: 2 });
  page.drawCircle({ x: 900, y: 1060, size: 40, borderWidth: 2 });
  line(900, 1020, 900, 800);
  line(500, 800, 1500, 800);
  text('132/33 kV', 960, 1120, 18);
  text('60 MVA', 960, 1090, 18);
  text('YNd11', 960, 1060, 18);
  for (const x of rev === 'C' ? [600, 1000, 1400] : [600, 1000]) { line(x, 800, x, 600); text('FEEDER', x + 12, 620, 14); }
  // the title block, lower right
  page.drawRectangle({ x: 1784, y: 40, width: 560, height: 260, borderWidth: 2 });
  text('SINGLE LINE DIAGRAM', 1800, 240, 16);
  text('SCALE', 1800, 190, 8); text('NTS', 1850, 190, 8);
  text('DATE', 1800, 170, 8); text('2026-11-02', 1850, 170, 8);
  text('DWG NO NPT-E-GA-001', 1800, 110, 10);
  text('REV ' + rev, 2200, 110, 10);
  return doc.save();
}

console.log('== a sheet made here, read back through pdf.js');
for (const rev of ['B', 'C']) {
  const { r, words } = await readSheet(await substationSheet(rev));
  ok(words.includes('YNd11') && words.includes('REV ' + rev), `rev ${rev}: the sheet has the vector group in its body`, JSON.stringify(words));
  ok(r && r.number === 'NPT-E-GA-001', `rev ${rev}: the sheet number is NPT-E-GA-001`, JSON.stringify(r));
}

console.log('== the showcase sheets');
for (const rev of ['B', 'C']) {
  const f = path.join(REPO, `fixtures/showcase/cadcraft-substation-rev-${rev}.pdf`);
  if (!fs.existsSync(f)) { console.log(`  (fixtures/showcase/${path.basename(f)} is not public and not here: only the sheet made above is read)`); continue; }
  const { r } = await readSheet(new Uint8Array(fs.readFileSync(f)));
  ok(r && r.number === 'NPT-E-GA-001', `rev ${rev}: the sheet number is NPT-E-GA-001`, JSON.stringify(r));
}
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
