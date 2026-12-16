#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
// lane: light
/**
 * MarkupCraft layer colors and handle colors (0.15 VX.9) without a browser: the layer's color field (default from the fixed palette by
 * order, own color cleaned, additive in the saved file), and the pick of a selected markup's outline / grip color (selectionPaint:
 * layer color, 3:1 fallback, off = the normal color).
 *   node bin/test-markupcraft-layer-color.mjs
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
const reader = await imp('pdf-read.js');
const writer = await imp('pdf-write.js');
const hl = await imp('handles-layer.js');
const env = { pdfjs, pdfLib: PDFLib, docOptions: { standardFontDataUrl: path.join(TOOLS, 'pdfjs-dist/standard_fonts/') } };
const open = (bytes, id = 'f1') => reader.openPdf(env, bytes.slice(), { fileId: id, name: 't.pdf' });

let pass = 0, fail = 0;
const ok = (c, label, d) => { if (c) { pass++; console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (d !== undefined ? ' - ' + JSON.stringify(d).slice(0, 300) : '')); } };
const section = (s) => console.log('\n== ' + s);
const author = { name: 'T', id: 't' };

section('Layer color in the store');
{
  const st = new model.Store();
  const a = model.makeMarkup({ sheet: 'L:0', type: 'rect', rect: [10, 10, 60, 60], author, layer: 'Beta' });
  const b = model.makeMarkup({ sheet: 'L:0', type: 'rect', rect: [70, 10, 120, 60], author, layer: 'Alpha' });
  st.load([a, b], {}, {}, [{ name: 'Gamma' }, { name: 'Delta', color: '#AABBCC' }, { name: 'Bad', color: 'red' }, { name: 'Worse', color: '#12345' }]);
  const names = st.layerNames();
  ok(st.layerColor('Alpha') === model.LAYER_PALETTE[names.indexOf('Alpha')] && st.layerColor('Beta') === model.LAYER_PALETTE[names.indexOf('Beta')], 'a layer with no color takes the palette color of its place in the list', names);
  ok(st.layerColor('Alpha') !== st.layerColor('Beta') && st.layerColor('Beta') !== st.layerColor('Gamma'), 'neighbouring layers get distinct colors');
  ok(st.layerColor('Delta') === '#aabbcc', 'an own color is kept (lower-cased)', st.layerColor('Delta'));
  ok(!('color' in st.layerState('Bad')) && !('color' in st.layerState('Worse')), 'an unreadable color is dropped, not stored');
  ok(st.layerColor('') === '', 'no layer, no color');
  st.setLayer('Alpha', { hidden: true });
  ok(!('color' in st.layerState('Alpha')), 'hiding a layer does not store a color for it');
  st.setLayer('Alpha', { color: '#ff0000' }); st.setLayer('Alpha', { locked: true });
  ok(st.layerState('Alpha').color === '#ff0000' && st.layerState('Alpha').locked, 'a color survives a later lock change');
  ok(model.cleanLayerColor('#00FF00') === '#00ff00' && model.cleanLayerColor('javascript:1') === '' && model.cleanLayerColor(null) === '', 'cleanLayerColor');
  ok(model.LAYER_PALETTE.length >= 8 && new Set(model.LAYER_PALETTE).size === model.LAYER_PALETTE.length, 'the palette has eight or more distinct colors');
}

section('Saved file: additive');
{
  const d = await PDFLib.PDFDocument.create(); d.addPage([612, 792]);
  const base = await d.save();
  const m = model.makeMarkup({ sheet: 'L:0', type: 'rect', rect: [50, 50, 150, 120], author, layer: 'Mechanical' });
  const plain = [{ name: 'Architect', hidden: false, locked: true }, { name: 'Mechanical', hidden: true, locked: false }];
  const w1 = await writer.writeMarkedUp(PDFLib, base, { pages: [{ index: 0, markups: [{ ...m, sheet: 'L:0' }], cal: null }], layers: plain });
  const r1 = await open(w1.bytes);
  ok(JSON.stringify(r1.layers) === JSON.stringify(plain), 'layers without a color round-trip byte for byte (no color field appears)', r1.layers);
  const colored = [{ name: 'Architect', hidden: false, locked: true, color: '#d2691e' }, { name: 'Mechanical', hidden: true, locked: false }];
  const w2 = await writer.writeMarkedUp(PDFLib, base, { pages: [{ index: 0, markups: [{ ...m, sheet: 'L:0' }], cal: null }], layers: colored });
  const r2 = await open(w2.bytes);
  ok(JSON.stringify(r2.layers) === JSON.stringify(colored), 'an own color is saved and read back; the other layer stays without one', r2.layers);
  const st = new model.Store(); st.load(r2.markups, {}, {}, r2.layers);
  ok(st.layerColor('Architect') === '#d2691e', 'a reopened set shows the saved color');
  const w3 = await writer.writeMarkedUp(PDFLib, base, { pages: [], layers: [{ name: 'X', color: 'url(x)' }] });
  const r3 = await open(w3.bytes);
  ok(!r3.layers.some((l) => 'color' in l), 'a bad color never reaches the file', r3.layers);
}

section('Selection color');
{
  const st = new model.Store();
  const a = model.makeMarkup({ sheet: 'L:0', type: 'rect', rect: [10, 10, 60, 60], author, layer: 'Red' });
  const n = model.makeMarkup({ sheet: 'L:0', type: 'rect', rect: [10, 10, 60, 60], author });
  st.load([a, n], {}, {}, [{ name: 'Red', color: '#b3122e' }, { name: 'Pale', color: '#f4f4f4' }]);
  const pale = model.makeMarkup({ sheet: 'L:0', type: 'rect', rect: [10, 10, 60, 60], author, layer: 'Pale' });
  ok(hl.selectionPaint(st, a, true, '#ffffff', '#1e48c8') === '#b3122e', 'on: the markup takes its layer color');
  ok(hl.selectionPaint(st, a, false, '#ffffff', '#1e48c8') === '#1e48c8', 'off: the normal handle color');
  ok(hl.selectionPaint(st, n, true, '#ffffff', '#1e48c8') === '#1e48c8', 'a markup on no layer: the normal color');
  ok(hl.selectionPaint(st, pale, true, '#ffffff', '#1e48c8') === '#1e48c8', 'a layer color under 3:1 on the page: the normal color');
  ok(hl.selectionPaint(st, pale, true, '#000000', '#1e48c8') === '#f4f4f4', 'the same color on a dark page shows, so it is used');
  const mem = (v) => ({ getItem: () => v });
  ok(hl.readHandlesSetting(mem(null)) === true && hl.readHandlesSetting(mem('{"handlesLayer":false}')) === false && hl.readHandlesSetting(mem('{"handlesLayer":true}')) === true && hl.readHandlesSetting(mem('{bad')) === true, 'the Global switch: on unless it is false');
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
