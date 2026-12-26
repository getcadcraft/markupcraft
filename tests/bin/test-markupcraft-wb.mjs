#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
// lane: browser
/**
 * MarkupCraft visitor rows WB.1 to WB.5, without a browser (DOM-free modules of the dev build):
 *   WB.1 hatch fill for closed shapes          (hatch.js, shapes.js, style kept in the file and the clipboard)
 *   WB.2 turn a markup by any angle            (rotate.js)
 *   WB.3 legend filters                        (legend.js, kept in the file)
 *   WB.4 legend swatch with the real shape     (shapes.js legendSwatch)
 *   WB.5 typed length / area replaces the measured one (shapes.js, kept in the file and the PDF comment)
 *   node bin/test-markupcraft-wb.mjs [--verbose]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERBOSE = process.argv.includes('--verbose');
const APP = path.join(ROOT, 'public_html/assets/apps/markupcraft/dev');
const PLAN = path.join(ROOT, 'fixtures/pdf/kitchen-plan-sheet.pdf');
const commentsOf = async (PDFLib, bytes) => {   // every annotation's /Contents, read with pdf-lib
  const doc = await PDFLib.PDFDocument.load(bytes), out = [];
  const annots = doc.getPage(0).node.Annots();
  for (let i = 0; i < (annots?.size() || 0); i++) { const d = doc.context.lookup(annots.get(i)); const c = d?.get(PDFLib.PDFName.of('Contents')); if (c) out.push(c.decodeText ? c.decodeText() : String(c)); }
  return out;
};
const imp = (f) => import(pathToFileURL(path.join(APP, f)).href);
const model = await imp('model.js'), shapesM = await imp('shapes.js'), legM = await imp('legend.js'), hatchM = await imp('hatch.js');
const rotM = await imp('rotate.js'), clipM = await imp('clip.js'), chestM = await imp('chest.js'), writer = await imp('pdf-write.js'), reader = await imp('pdf-read.js');
const i18n = await imp('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });

let pass = 0, fail = 0;
const ok = (c, label, detail) => { if (c) { pass++; if (VERBOSE) console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail) : '')); } };
const section = (s) => console.log('\n== ' + s);
const near = (a, b, e = 1e-6) => Math.abs(a - b) <= e;
const mk = (type, extra = {}) => model.makeMarkup({ sheet: 'G:0', type, author: 'T', ...extra });
const RECT = [0, 0, 1, 1];
const SQ = [[100, 100], [200, 100], [200, 200], [100, 200]];

section('WB.1 hatch fill');
{
  const segs = hatchM.hatchSegments([SQ], 'horiz', 10);
  ok(segs.length >= 9 && segs.every((s) => near(s[1], s[3]) && near(Math.abs(s[2] - s[0]), 100, 1e-3)), 'horizontal lines span the square', segs.length);
  const dg = hatchM.hatchSegments([SQ], 'diag', 10);
  ok(dg.length > 10 && dg.every((s) => near(Math.abs(s[3] - s[1]), Math.abs(s[2] - s[0]), 1e-3)), 'diagonal lines run at 45 degrees');
  const inside = (p) => p[0] >= 99.999 && p[0] <= 200.001 && p[1] >= 99.999 && p[1] <= 200.001;
  ok(dg.every((s) => inside([s[0], s[1]]) && inside([s[2], s[3]])), 'every line ends on or inside the outline');
  const L = [[0, 0], [100, 0], [100, 100], [50, 100], [50, 40], [0, 40]];   // an L shape (concave)
  const ls = hatchM.hatchSegments([L], 'vert', 10).filter((s) => s[0] > 55 && s[0] < 95);
  ok(ls.length > 0 && ls.every((s) => near(Math.min(s[1], s[3]), 0, 1e-3) && near(Math.max(s[1], s[3]), 100, 1e-3)), 'a concave shape is clipped to its own outline');
  const hole = hatchM.hatchSegments([SQ, [[130, 130], [170, 130], [170, 170], [130, 170]]], 'horiz', 10);
  ok(hole.some((s) => near(s[1], 150, 1) && Math.abs(s[2] - s[0]) < 100), 'a cut-out is left open (even-odd)');
  ok(hatchM.hatchSegments([[[0, 0], [1e6, 0], [1e6, 1e6]]], 'cross', 1).length <= 2 * hatchM.HATCH_MAX_LINES + 4, 'a huge shape never makes thousands of strokes');
  ok(hatchM.cleanHatch('diag') === 'diag' && hatchM.cleanHatch('none') === undefined && hatchM.cleanHatch('evil') === undefined && hatchM.cleanHatchGap('x') === undefined && hatchM.cleanHatchGap(0) === 1, 'untrusted hatch values are cleaned');

  const poly = mk('polygon', { pts: SQ, style: { fill: '#336699', hatch: 'diag', hatchGap: 10 } });
  const list = shapesM.shapes(poly, {});
  const lines = list.filter((i) => i.k === 'path' && !i.fill && i.stroke === '#336699');
  ok(lines.length === 1 && lines[0].d.length > 20, 'a hatched polygon draws one path of fill-coloured lines', list.length);
  const tint = list.find((i) => i.fill === '#336699');
  ok(tint && tint.falpha < 0.1 && tint.falpha > 0.02, 'with a faint tint kept (a click inside still picks it)', tint?.falpha);
  const solid = shapesM.shapes(mk('polygon', { pts: SQ, style: { fill: '#336699' } }), {});
  ok(solid.find((i) => i.fill === '#336699').falpha === 0.25 && !solid.some((i) => i.nopick), 'no hatch: the solid fill is as before');
  for (const [type, extra] of [['rect', { rect: [0, 0, 100, 60] }], ['ellipse', { rect: [0, 0, 100, 60] }], ['cloudrect', { rect: [0, 0, 100, 60] }], ['cloud', { pts: SQ }], ['area', { pts: SQ, holes: [[[130, 130], [170, 130], [170, 170], [130, 170]]] }]]) {
    const l = shapesM.shapes(mk(type, { ...extra, style: { fill: '#aa0000', hatch: 'cross', hatchGap: 8 } }), {});
    ok(l.some((i) => i.k === 'path' && !i.fill && i.stroke === '#aa0000' && i.d.length > 4), type + ' takes a hatch');
  }
  const areaList = shapesM.shapes(mk('area', { pts: SQ, holes: [[[130, 130], [170, 130], [170, 170], [130, 170]]], style: { hatch: 'horiz', hatchGap: 10 } }), {});
  const ah = areaList.find((i) => i.k === 'path' && !i.fill && i.nopick);
  const noHole = shapesM.shapes(mk('area', { pts: SQ, style: { hatch: 'horiz', hatchGap: 10 } }), {}).find((i) => i.nopick);
  ok(ah && ah.d.length > noHole.d.length && !ah.d.some((c, i) => c[0] === 'M' && c[2] > 131 && c[2] < 169 && ah.d[i + 1][1] > 131 && ah.d[i + 1][1] < 169 && c[1] < 129 && ah.d[i + 1][1] > 171), 'an area keeps its cut-out open under a hatch');
  ok(shapesM.shapes(mk('text', { rect: [0, 0, 50, 20], style: { fill: '#336699', hatch: 'diag' } }), {}).every((i) => !i.nopick), 'a text box ignores a hatch');

  // kept: file, clipboard, tool chest
  const back = reader.fromPrivate(writer.privateData(poly, RECT), { rect: RECT }, 'G:0');
  ok(back?.style.hatch === 'diag' && back.style.hatchGap === 10, 'saved in the file and read back', back?.style);
  const bad = JSON.parse(writer.privateData(poly, RECT)); bad.style.hatch = 'x<script>'; bad.style.hatchGap = 'abc';
  const back2 = reader.fromPrivate(JSON.stringify(bad), { rect: RECT }, 'G:0');
  ok(back2 && !back2.style.hatch && !back2.style.hatchGap, 'a tampered hatch is dropped when read');
  const clip = clipM.makeClip([poly], { source: 't', sheet: 'G:0' });
  const placed = clipM.placeClip(clipM.cleanClip(JSON.parse(JSON.stringify(clip))), { sheet: 'G:0', author: 'T' });
  ok(placed[0]?.style.hatch === 'diag' && placed[0].style.hatchGap === 10, 'copy and paste keep the hatch', placed[0]?.style);
  const tool = chestM.cleanTool({ type: 'polygon', name: 'Hatch', style: { color: '#000000', fill: '#336699', hatch: 'back', hatchGap: 5 } });
  ok(tool?.style.hatch === 'back' && tool.style.hatchGap === 5, 'the tool chest keeps the hatch', tool?.style);
}

section('WB.4 legend swatch shows the real shape');
{
  const swatch = (type) => { const at = (x, y) => [x, -y]; return shapesM.legendSwatch({ type, color: '#112233' }, at, 0, 0, 14, 8); };
  const arrow = swatch('arrow');
  ok(arrow.length === 2 && arrow[1].fill === '#112233' && arrow[1].d.length === 4 && arrow[0].d.length === 2, 'an arrow: a shaft and a filled head');
  const tip = arrow[1].d[0];
  ok(near(tip[1], 13.72, 0.01) && near(tip[2], -4, 0.01), 'the head points right, at the end of the swatch', tip);
  ok(swatch('line').length === 1 && swatch('line')[0].d.length === 2 && !swatch('line')[0].fill, 'a line is a line');
  ok(swatch('ellipse')[0].d.some((c) => c[0] === 'C'), 'an ellipse is curved');
  ok(swatch('count')[0].falpha === 1 && swatch('count')[0].d.some((c) => c[0] === 'C'), 'a count is a solid circle');
  ok(swatch('measure')[0].d.filter((c) => c[0] === 'M').length === 3, 'a length has its end ticks');
  ok(swatch('polygon')[0].d.length === 6, 'a polygon is a five-sided shape');
  ok(swatch('rect')[0].d.length === 5 && swatch('stamp')[0].d.length === 5, 'a rectangle (and kinds with no picture of their own) stay a box');
  const types = ['arrow', 'line', 'highlight', 'measure', 'polyline', 'pen', 'arc', 'angle', 'ellipse', 'count', 'polygon', 'area', 'space', 'cloud', 'cloudrect', 'note', 'rect', 'text'];
  ok(types.every((ty) => swatch(ty).length >= 1 && swatch(ty).every((it) => it.k === 'path' && it.d.flat().every((v) => typeof v === 'string' || Number.isFinite(v)))), 'every kind makes a clean swatch');
  const lg = mk('legend', { rect: [600, 400, 830, 600], label: 'L', legend: { scope: 'sheet' } });
  const ar = mk('arrow', { pts: [[0, 0], [50, 50]], subject: 'Arrow', style: { color: '#c00000' } });
  const rows = legM.legendRows([ar], { sheet: 'G:0', name: (m) => m.type });
  ok(rows[0].type === 'arrow', 'the row carries its markup type');
  const list = shapesM.shapes(lg, { legend: rows });
  ok(list.some((i) => i.k === 'path' && i.stroke === '#c00000' && i.fill === '#c00000' && i.d.length === 4), 'the drawn legend has an arrowhead for an arrow row');
  const rotated = shapesM.shapes(mk('legend', { rect: [600, 400, 830, 600], label: 'L', rot: 90, legend: { scope: 'sheet' } }), { legend: rows });
  ok(rotated.some((i) => i.k === 'path' && i.fill === '#c00000' && i.d.length === 4), 'also on a rotated sheet');
  ok(legM.legendRows([mk('rect', { rect: [0, 0, 5, 5], subject: 'Same' }), mk('ellipse', { rect: [0, 0, 5, 5], subject: 'Same' })], { sheet: 'G:0', name: (m) => m.type }).length === 2, 'two kinds with one name stay two rows (each with its own picture)');
}

section('WB.3 legend filters');
{
  const ms = [mk('arrow', { pts: [[0, 0], [9, 9]], subject: 'Fire', layer: 'Life safety' }), mk('arrow', { pts: [[0, 0], [9, 9]], subject: 'Fire', layer: 'Life safety' }), mk('cloudrect', { rect: [0, 0, 9, 9], subject: 'Revision', layer: 'Plan check' }),
    mk('rect', { rect: [0, 0, 9, 9], subject: 'Egress zone' }), mk('count', { pts: [[1, 1], [2, 2]], label: 'Outlets', layer: 'Electrical' }), mk('legend', { rect: [0, 0, 9, 9] })];
  const name = (m) => model.TYPES[m.type].name;
  const all = legM.legendRows(ms, { sheet: 'G:0', name });
  ok(all.length === 4, 'no filter: every kind of markup, the legend itself left out', all.map((r) => r.label));
  const byType = legM.legendRows(ms, { sheet: 'G:0', name, filter: { types: ['arrow'] } });
  ok(byType.length === 3 && !byType.some((r) => r.type === 'arrow'), 'leave out by type');
  const byLayer = legM.legendRows(ms, { sheet: 'G:0', name, filter: { layers: ['Life safety', 'Electrical'] } });
  ok(byLayer.length === 2 && byLayer.every((r) => ['Revision', 'Egress zone'].includes(r.label)), 'leave out by layer');
  ok(legM.legendRows(ms, { sheet: 'G:0', name, filter: { layers: [''] } }).length === 3, 'leave out the markups with no layer');
  const byText = legM.legendRows(ms, { sheet: 'G:0', name, filter: { text: 'fire, egress' } });
  ok(byText.length === 2 && byText.every((r) => ['Revision', 'Count'].includes(r.label) || r.label === 'Outlets' || r.type === 'cloudrect' || r.type === 'count'), 'leave out by words in the name (any of several)', byText.map((r) => r.label));
  ok(legM.legendRows(ms, { sheet: 'G:0', name, filter: { text: 'CLOUD' } }).every((r) => r.type !== 'cloudrect'), 'words also match the kind name, any case');
  const counts = legM.legendRows(ms, { sheet: 'G:0', name, filter: { types: ['count'] } }).reduce((a, r) => a + r.n, 0);
  ok(counts === 4, 'the counts of what is left do not change', counts);
  ok(legM.rowsKey(all) !== legM.rowsKey(byType), 'the drawing cache key changes with the filter');
  const kinds = legM.legendKinds(ms, { sheet: 'G:0', name });
  ok(kinds.types.length === 4 && kinds.layers.map((l) => l.layer).join('|') === '|Electrical|Life safety|Plan check', 'the panel can list what a filter may name', kinds);
  ok(legM.cleanLegendFilter({ types: [], layers: [], text: ' ' }) === undefined && legM.cleanLegendFilter('x') === undefined, 'an empty filter is no filter');
  const cf = legM.cleanLegendFilter({ types: ['arrow', 5, 'A B', 'arrow'], layers: ['x', 7], text: 'a\u0000b' });
  ok(JSON.stringify(cf) === JSON.stringify({ types: ['arrow'], layers: ['x'], text: 'ab' }), 'a filter from a file is cleaned', cf);
  const lg = mk('legend', { rect: [0, 0, 100, 100], legend: { scope: 'sheet', filter: { types: ['arrow'], layers: [] } } });
  ok(lg.legend.filter.types[0] === 'arrow' && mk('legend', { rect: [0, 0, 1, 1], legend: { scope: 'set' } }).legend.filter === undefined, 'the legend markup keeps a filter, only when it has one');
  const back = reader.fromPrivate(writer.privateData(lg, RECT), { rect: RECT }, 'G:0');
  ok(back?.legend.filter?.types[0] === 'arrow', 'saved in the file and read back', back?.legend);
  const placed = clipM.placeClip(clipM.cleanClip(JSON.parse(JSON.stringify(clipM.makeClip([lg], { source: 't', sheet: 'G:0' })))), { sheet: 'G:0', author: 'T' });
  ok(placed[0]?.legend.filter?.types[0] === 'arrow', 'copy and paste keep it');
  if (fs.existsSync(PLAN)) {
    const PDFLib = await import(pathToFileURL(path.join(ROOT, 'public_html/assets/vendor/pdf-lib/current/pdf-lib.esm.js')).href);
    const bytes = new Uint8Array(fs.readFileSync(PLAN));
    const rows = legM.legendRows(ms, { sheet: 'G:0', name, filter: lg.legend.filter });
    const out = await writer.writeMarkedUp(PDFLib, bytes, { pages: [{ index: 0, markups: [lg], cal: null, legendOf: (m) => legM.legendRows(ms, { sheet: 'G:0', name, filter: m.legend?.filter }) }] });
    const txt = (await commentsOf(PDFLib, out.bytes)).join('\n');
    ok(/Revision: 1/.test(txt) && !/Fire: 2/.test(txt), 'the saved comment text lists only what is left (' + rows.length + ' rows)');
  }
}

section('WB.5 a typed length or area replaces the measured one');
{
  const cal = { mmPerPt: 1, unit: 'mm', label: '1:1', pts: 72, real: 25.4, scale: 1 };
  const units = await imp('units.js');
  const calib = units.validCalibration ? cal : cal;
  const m0 = mk('measure', { pts: [[0, 0], [72, 0]] });
  const textOf = (list) => list.filter((i) => i.k === 'text').flatMap((i) => i.lines);
  const measured = textOf(shapesM.shapes(m0, { cal: calib }));
  const typed = textOf(shapesM.shapes(mk('measure', { pts: [[0, 0], [72, 0]], text: "12'-6\" clear" }), { cal: calib }));
  ok(measured.length === 1 && measured[0] !== "12'-6\" clear", 'measured by default', measured);
  ok(typed[0] === "12'-6\" clear (typed)", 'a typed length is drawn instead of the measured one, and says it was typed', typed);
  ok(!/typed/.test(measured[0]), 'a measured length says nothing of the kind', measured);
  ok(textOf(shapesM.shapes(mk('measure', { pts: [[0, 0], [72, 0]], text: "12 ft" }), {}))[0] === '12 ft (typed)', 'and it needs no scale on the sheet');
  ok(textOf(shapesM.shapes(mk('measure', { pts: [[0, 0], [72, 0]], text: '   ' }), { cal: calib }))[0] === measured[0], 'blank text means the measured value');
  const am = textOf(shapesM.shapes(mk('area', { pts: SQ, text: '450 sq ft\nnet' }), { cal: calib }));
  ok(am.length === 2 && am[0] === '450 sq ft' && am[1] === 'net (typed)', 'a typed area replaces the area and perimeter lines, marked as typed', am);
  const long = textOf(shapesM.shapes(mk('area', { pts: SQ, text: 'a\nb\nc\nd\ne' }), { cal: calib }));
  ok(long.length === 4 && long[3] === 'd (typed)', 'the words stay when a long typed area is cut to four lines', long);
  ok(textOf(shapesM.shapes(mk('area', { pts: SQ }), { cal: calib })).length === 2, 'an area without text still shows both');
  const back = reader.fromPrivate(writer.privateData(mk('measure', { pts: [[0, 0], [72, 0]], text: '9 ft' }), RECT), { rect: RECT }, 'G:0');
  ok(back?.text === '9 ft', 'the typed value is saved in the file');
  if (fs.existsSync(PLAN)) {
    const PDFLib = await import(pathToFileURL(path.join(ROOT, 'public_html/assets/vendor/pdf-lib/current/pdf-lib.esm.js')).href);
    const bytes = new Uint8Array(fs.readFileSync(PLAN));
    const a = mk('area', { pts: SQ, text: '450 sq ft' });
    const out = await writer.writeMarkedUp(PDFLib, bytes, { pages: [{ index: 0, markups: [a], cal: null }] });
    ok((await commentsOf(PDFLib, out.bytes)).some((c) => /450 sq ft/.test(c)), 'other viewers read the typed area in the comment');
  }
}

section('WB.5 Length and Area draw before the sheet has a scale');
{
  const units = await imp('units.js');
  const textOf = (list) => list.filter((i) => i.k === 'text').flatMap((i) => i.lines);
  const L = mk('measure', { pts: [[0, 0], [72, 0]] });   // one inch of sheet = 72 points
  const none = textOf(shapesM.shapes(L, { cal: null }));
  ok(none.length === 1 && /72 pt/.test(none[0]) && /not to scale/.test(none[0]), 'a length with no scale reads in sheet points, marked not to scale', none);
  ok(!/Not calibrated/.test(none[0]), 'it no longer just says "Not calibrated"');
  const cal = { mmPerPt: 25.4 / 72, unit: 'mm', label: '1:1' };
  const scaled = textOf(shapesM.shapes(L, { cal }));
  ok(scaled[0] === units.measure(72, cal) && !/not to scale/.test(scaled[0]) && /25 mm/.test(scaled[0]), 'the same geometry under a scale reads in real units, unchanged from before', scaled);
  const half = { mmPerPt: 25.4 / 72 * 2, unit: 'mm', label: '1:2' };
  ok(/51 mm/.test(textOf(shapesM.shapes(L, { cal: half }))[0]), 'a later scale change recomputes it: the measurement kept only its two points');
  ok(JSON.stringify(L.pts) === '[[0,0],[72,0]]' && L.text === '', 'the markup stores geometry only, no frozen value');
  ok(textOf(shapesM.shapes(mk('measure', { pts: [[0, 0], [72, 0]], text: '9 ft' }), { cal: null }))[0] === '9 ft (typed)', 'a typed value still wins with no scale');
  ok(textOf(shapesM.shapes(mk('measure', { pts: [[0, 0], [72, 0]], text: '9 ft' }), { cal }))[0] === '9 ft (typed)', 'and with a scale');
  const A = mk('area', { pts: SQ });   // 100 x 100 pt square
  const an = textOf(shapesM.shapes(A, { cal: null }));
  ok(an.length === 2 && /10000 sq pt/.test(an[0]) && /not to scale/.test(an[0]) && /400 pt/.test(an[1]), 'an area with no scale reads in sq pt with its perimeter in pt, not to scale', an);
  const ac = textOf(shapesM.shapes(A, { cal }));
  ok(ac.length === 2 && /sq mm|sq m/.test(ac[0]) && !/not to scale/.test(ac[0]), 'calibrated area is unchanged', ac);
  const hole = textOf(shapesM.shapes(mk('area', { pts: SQ, holes: [[[130, 130], [170, 130], [170, 170], [130, 170]]] }), { cal: null }));
  ok(/8400 sq pt/.test(hole[0]), 'a cut-out comes off the unscaled area too', hole);
  ok(units.measure(72, null) === '' && units.measureArea(SQ, null).area === '', 'the calibrated-only helpers still answer empty with no scale');
  ok(units.measureAreaAny(SQ.slice(0, 2), null).area === '', 'fewer than three corners: no area');
  // the file: a measurement drawn before the scale is saved, reloaded, and follows a scale set afterwards
  const back = reader.fromPrivate(writer.privateData(L, RECT), { rect: RECT }, 'G:0');
  ok(back && back.type === 'measure' && textOf(shapesM.shapes(back, { cal: half }))[0].includes('51'), 'saved with no scale, reloaded, then scaled: it follows the scale');
  // the store and its undo model: draw, set the scale, undo the scale
  const store = new model.Store();
  const mm = store.change('add', (tx) => tx.add(mk('measure', { pts: [[0, 0], [144, 0]] })));
  const id = mm.id || [...store.markups.keys()][0];
  const shown = () => textOf(shapesM.shapes(store.get(id), { cal: store.calibrations.get('G:0') || null }))[0];
  ok(/144 pt.*not to scale/.test(shown()), 'in the store: drawn with no scale');
  store.change('scale', (tx) => tx.setCalibration('G:0', cal));
  ok(/51 mm/.test(shown()) && !/not to scale/.test(shown()), 'setting the scale updates the value shown', shown());
  store.undo();
  ok(/144 pt.*not to scale/.test(shown()), 'one undo of the scale puts "not to scale" back');
  // PDF: the area comment and the line carry the not-to-scale words; no /Measure dictionary without a scale
  if (fs.existsSync(PLAN)) {
    const PDFLib = await import(pathToFileURL(path.join(ROOT, 'public_html/assets/vendor/pdf-lib/current/pdf-lib.esm.js')).href);
    const bytes = new Uint8Array(fs.readFileSync(PLAN));
    const out = await writer.writeMarkedUp(PDFLib, bytes, { pages: [{ index: 0, markups: [mk('area', { pts: SQ }), mk('measure', { pts: [[0, 0], [72, 0]] })], cal: null }] });
    const cs = await commentsOf(PDFLib, out.bytes);
    ok(cs.some((c) => /10000 sq pt/.test(c) && /not to scale/.test(c)) && cs.some((c) => /72 pt/.test(c) && /not to scale/.test(c)), 'saved PDF comments say the values are in points, not to scale', cs);
  }
  // the source: no calibrate-first gate any more, status words, the tool still says where the scale is
  const src = (f) => fs.readFileSync(path.join(APP, f), 'utf8');
  ok(!/afterCalibrate = name/.test(src('tools-ui.js')) && !/need\.scale/.test(src('draw-ui.js')), 'Length and Area no longer send you to Calibrate first');
  ok(/scale\.nts\.status/.test(src('tools-ui.js')), 'picking Length or Area on an unscaled sheet says it is not to scale until you set the scale');
}

section('WB.5 a separate note for a typed length or area');
{
  const textOf = (list) => list.filter((i) => i.k === 'text').flatMap((i) => i.lines);
  ok(model.DIM_TOOLS.lengthnote === 'length' && model.DIM_TOOLS.areanote === 'area', 'two note tools: a length note and an area note');
  const CO = { rect: [200, 100, 300, 120], pts: [[100, 110], [190, 110]] };
  const ln = mk('callout', { ...CO, text: "12'-6\" clear", dim: 'length' });
  ok(ln.dim === 'length' && mk('callout', { ...CO, dim: 'area' }).dim === 'area', 'a callout can carry dim length or area');
  ok(mk('callout', { ...CO, dim: 'volume' }).dim === undefined && mk('rect', { rect: [0, 0, 5, 5], dim: 'length' }).dim === undefined, 'a bad value, or any other type, carries none (untrusted)');
  ok(textOf(shapesM.shapes(ln, {})).join(' ') === "12'-6\" clear (typed)", 'it draws as text with a leader, marked as typed, and needs no scale and no measuring');
  ok(shapesM.shapes(ln, {}).some((i) => i.k === 'path'), 'the leader is drawn');
  const back = reader.fromPrivate(writer.privateData(ln, ln.rect), { rect: ln.rect }, 'G:0');
  ok(back?.dim === 'length' && back.text === "12'-6\" clear", 'the kind and the typed value are saved in the file and read back');
  const clip = clipM.cleanClip(JSON.parse(JSON.stringify(clipM.makeClip([ln]))));
  const pasted = clip ? clipM.placeClip(clip, { sheet: 'G:0' }) : null;
  ok(pasted && pasted[0]?.dim === 'length' && pasted[0].text === ln.text, 'copy and paste keep the kind and the value', pasted && pasted[0]?.dim);
  ok(model.defaultStyle('lengthnote').color === '#1e48c8' && model.defaultStyle('areanote').fontSize === 12, 'the note tools have their own look (blue like measurements)');
  const store = new model.Store();
  const added = store.change('add', (tx) => tx.add(ln));
  ok([...store.markups.values()].some((m) => m.dim === 'length'), 'it goes through the store like any markup');
  store.undo();
  ok(![...store.markups.values()].some((m) => m.dim), 'one undo removes it');
  // the registry: the tools exist in the toolbar, the ribbon and the command list, with words
  const src = (f) => fs.readFileSync(path.join(APP, f), 'utf8');
  const en = JSON.parse(src('lang/en.json'));
  ok(/'lengthnote'/.test(src('ui.inc')) && /'areanote'/.test(src('ui.inc')), 'both are on the Measure toolbar');
  ok(/lengthnote: 'callout'/.test(src('markupcraft.js')) && /DRAW_TOOLS = new Set\([^)]*'lengthnote', 'areanote'/.test(src('markupcraft.js')), 'registered as drawing tools that place a callout');
  const inp = await imp('input-markupcraft.js');
  const cmds = (inp.COMMANDS || []).map((c) => c.id);
  ok(!inp.COMMANDS || (cmds.includes('tool.lengthnote') && cmds.includes('tool.areanote')), 'in the command registry', cmds.length);
  const keys = ['tool.lengthnote', 'tool.lengthnote.title', 'tool.areanote', 'tool.areanote.title', 'type.lengthnote', 'type.lengthnote.lower', 'type.areanote', 'type.areanote.lower', 'subject.lengthnote', 'subject.areanote', 'input.cmd.tool.lengthnote', 'input.cmd.tool.areanote', 'len.pt', 'area.sq_pt', 'scale.nts.value', 'scale.nts.status', 'measure.done.nts'];
  ok(keys.every((k) => typeof en[k] === 'string' && en[k]), 'every new word is in the app\'s own en.json', keys.filter((k) => !en[k]));
  ok(/WB\.5/.test(src('draw-ui.js')) && /DIM_TOOLS\[ST\.tool\]/.test(src('draw-ui.js')), 'the tool makes the callout with its kind and a subject');
}

section('a typed value is always marked as typed, never passed off as measured');
{
  const units = await imp('units.js'), csvM = await imp('csv.js'), redM = await imp('redline.js');
  const len = mk('measure', { pts: [[0, 0], [72, 0]], text: '9 ft' }), area = mk('area', { pts: SQ, text: '450 sq ft' });
  const note = mk('callout', { rect: [200, 100, 300, 124.4], pts: [[100, 110], [190, 110]], text: '9 ft', dim: 'length', style: { fontSize: 12 } });
  ok(units.typedValue(len) === '9 ft (typed)' && units.typedValue(area) === '450 sq ft (typed)' && units.typedValue(note) === '9 ft (typed)', 'Length, Area and a dimension note');
  ok(units.typedValue(mk('measure', { pts: [[0, 0], [72, 0]] })) === '' && units.typedValue(mk('area', { pts: SQ, text: ' \n ' })) === '', 'nothing typed: nothing marked');
  ok(units.typedValue(mk('callout', { rect: [0, 0, 50, 20], pts: [[0, 0]], text: 'see detail 4' })) === '' && units.typedValue(mk('text', { rect: [0, 0, 50, 20], text: '9 ft' })) === '', 'an ordinary callout or text box is left alone');
  ok(len.text === '9 ft' && note.text === '9 ft', 'the stored value stays as typed (the words are added where it is shown)');
  // a note too narrow for the words grows downward as it reads, so the PDF cannot cut them off
  const textItemOf = (m) => shapesM.shapes(m, {}).find((i) => i.k === 'text');
  const narrow = mk('callout', { rect: [200, 100, 250, 124.4], pts: [[100, 110], [190, 110]], text: '12 ft 6 in', dim: 'length', style: { fontSize: 12 } });
  const it = textItemOf(narrow);
  ok(it.lines.length > 1 && it.lines.join(' ').endsWith('(typed)'), 'the words wrap inside a narrow note', it.lines);
  ok(it.box[3] === 124.4 && it.box[1] < 100 && it.box[3] - it.box[1] >= 12 * (1.3 + 1.2 * (it.lines.length - 1)) + 8 - 1e-9, 'the box keeps its top and holds every line', it.box);
  const turned = textItemOf({ ...narrow, rot: 90, rect: [200, 100, 224.4, 150] });
  ok(turned.box[0] === 200 && turned.box[2] > 224.4 && turned.box[1] === 100 && turned.box[3] === 150, 'on a turned page it grows the way the text reads', turned.box);
  ok(textItemOf(note).box[1] === 100, 'a note with room keeps its box');
  // lists and exports
  const punched = { ...note, punch: { n: 1, assignee: '', due: '', status: 'Open' } };
  ok(csvM.punchRows([punched], () => ({})).flat().includes('9 ft (typed)'), 'the punch list marks a dimension note');
  const pkg = redM.buildRedline([note, len], [{ key: 'G:0', view: [0, 0, 600, 400], title: 'A1' }]);
  ok(pkg.items.length === 2 && pkg.items.every((i) => i.text === '9 ft (typed)'), 'the redline package marks typed values', pkg.items.map((i) => i.text));
  // the file: comments other programs read say typed; our own private copy keeps the value as typed
  if (fs.existsSync(PLAN)) {
    const PDFLib = await import(pathToFileURL(path.join(ROOT, 'public_html/assets/vendor/pdf-lib/current/pdf-lib.esm.js')).href);
    const bytes = new Uint8Array(fs.readFileSync(PLAN));
    const out = await writer.writeMarkedUp(PDFLib, bytes, { pages: [{ index: 0, markups: [len, area, note], cal: null }] });
    const cs = await commentsOf(PDFLib, out.bytes);
    ok(['9 ft (typed)', '450 sq ft (typed)'].every((v) => cs.includes(v)) && cs.filter((c) => c === '9 ft (typed)').length === 2, 'saved PDF comments say the values were typed', cs);
    // the inner text box another program would lay the words into is the grown one
    const grown = await PDFLib.PDFDocument.load((await writer.writeMarkedUp(PDFLib, bytes, { pages: [{ index: 0, markups: [narrow], cal: null }] })).bytes);
    const annot = grown.context.lookup(grown.getPage(0).node.Annots().get(0));
    const nums = (k) => annot.lookup(PDFLib.PDFName.of(k)).asArray().map((x) => x.asNumber());
    ok(near(nums('Rect')[1] + nums('RD')[3], textItemOf(narrow).box[1], 0.01), 'the PDF text box holds every line of a grown note', [nums('Rect'), nums('RD')]);
  }
  const back = reader.fromPrivate(writer.privateData(note, note.rect), { rect: note.rect }, 'G:0');
  ok(back?.text === '9 ft', 'reopened, the value is not marked twice', back?.text);
  // words another program wrote on its own dimension line were not typed here
  const dimLine = (contents, x = {}) => reader.annotToMarkup({ id: '1R', subtype: 'Line', rect: [0, 0, 100, 20], contentsObj: { str: contents }, annotationFlags: 4 }, { L: [0, 10, 72, 10], IT: 'LineDimension', ...x }, 'G:0').markup;
  const theirs = dimLine("10'-0\"\nchecked on site");
  ok(theirs.type === 'measure' && units.typedValue(theirs) === "10'-0\"" && theirs.comment === 'checked on site', 'another program\'s dimension is shown as the file has it, not as typed', [theirs.text, units.typedValue(theirs)]);
  const reopened = reader.fromPrivate(writer.privateData(theirs, RECT), { rect: RECT }, 'G:0');
  const pasted = clipM.placeClip(clipM.cleanClip(JSON.parse(JSON.stringify(clipM.makeClip([theirs], { source: 't', sheet: 'G:0' })))), { sheet: 'G:0', author: 'T' })[0];
  ok(units.typedValue(reopened) === "10'-0\"" && units.typedValue(pasted) === "10'-0\"", 'and still after saving, reopening and pasting', [units.typedValue(reopened), units.typedValue(pasted)]);
  ok(units.typedValue({ ...reopened, text: '11 ft' }) === '11 ft (typed)', 'typing over it marks the new value');
  // our own line moved by another program: the measured words are stale there, and a typed value is marked once
  const movedLine = (m, contents, line1) => dimLine(contents, { MarkupCraft: writer.privateData(m, [500, 500, 600, 520], line1) });   // no line1: a file saved before it was kept
  const moved = movedLine(mk('measure', { pts: [[0, 0], [72, 0]] }), '25.40 mm', '25.40 mm');
  ok(moved.type === 'measure' && moved.text === '' && units.typedValue(moved) === '', 'a measured length another program moved is measured again', moved.text);
  const movedTyped = movedLine(mk('measure', { pts: [[0, 0], [72, 0]], text: '9 ft' }), '9 ft (typed)\ngrid B');
  ok(movedTyped.text === '9 ft' && units.typedValue(movedTyped) === '9 ft (typed)' && movedTyped.comment === 'grid B', 'a typed one keeps its value, marked once', [movedTyped.text, movedTyped.comment]);
  ok(units.typedValue(movedLine(theirs, "12'-0\"")) === "12'-0\"", 'their words on a line they moved are read again');
  // words another program wrote over the first line of ours stay, whatever ends its lines
  {
    const PDFLib = await import(pathToFileURL(path.join(ROOT, 'public_html/assets/vendor/pdf-lib/current/pdf-lib.esm.js')).href), bytes = new Uint8Array(fs.readFileSync(PLAN));
    const saved = await PDFLib.PDFDocument.load((await writer.writeMarkedUp(PDFLib, bytes, { pages: [{ index: 0, markups: [mk('measure', { pts: [[0, 0], [72, 0]] }), mk('measure', { pts: [[0, 40], [72, 40]], text: '9 ft', comment: 'grid B' })], cal: null }] })).bytes);
    const lines = [0, 1].map((i) => { const a = saved.context.lookup(saved.getPage(0).node.Annots().get(i)), s = (k) => a.lookup(PDFLib.PDFName.of(k)).decodeText(); return [JSON.parse(s('MarkupCraft')).line1, s('Contents').split('\n')[0]]; });
    ok(lines.every(([kept, written]) => kept && kept === written), 'a saved dimension line records the first line it wrote', lines);
  }
  const plain = () => mk('measure', { pts: [[0, 0], [72, 0]] }), nine = () => mk('measure', { pts: [[0, 0], [72, 0]], text: '9 ft' });
  const shows = (m) => [m.text, units.typedValue(m), m.comment];
  const remark = movedLine(plain(), 'VERIFY ON SITE\r\n25.40 mm', '25.40 mm');
  ok(remark.text === 'VERIFY ON SITE' && units.typedValue(remark) === 'VERIFY ON SITE' && remark.comment === '25.40 mm', 'a remark put on the first line of a measured length stays', shows(remark));
  const corrected = movedLine(nine(), "10 ft\rgrid B", '9 ft (typed)');
  ok(corrected.text === '10 ft' && units.typedValue(corrected) === '10 ft' && corrected.comment === 'grid B', 'a value corrected there replaces the old typed one and keeps the comment (CR)', shows(corrected));
  const cr = movedLine(nine(), '9 ft (typed)\rgrid B', '9 ft (typed)');
  ok(cr.text === '9 ft' && units.typedValue(cr) === '9 ft (typed)' && cr.comment === 'grid B', 'CR line breaks keep the comment and the typed mark', shows(cr));
  const emptied = movedLine(nine(), '', '9 ft (typed)');
  ok(emptied.text === '9 ft', 'a text another program dropped leaves the typed value', shows(emptied));
  const old = movedLine(plain(), '25.40 mm');
  ok(old.text === '25.40 mm' && units.typedValue(old) === '25.40 mm', 'saved before the first line was kept: a measured one keeps the words it has, unmarked', shows(old));
  const oldTyped = movedLine(nine(), '9 ft\ngrid B'), oldRemark = movedLine(nine(), 'VERIFY ON SITE');
  ok(units.typedValue(oldTyped) === '9 ft (typed)' && oldRemark.text === 'VERIFY ON SITE', 'and a typed one is known by its value', [shows(oldTyped), shows(oldRemark)]);
  const tall = () => mk('measure', { pts: [[0, 0], [72, 0]], text: 'Wall A\n9 ft' });
  const tallOld = movedLine(tall(), 'Wall A\n9 ft\ngrid B'), tallNew = movedLine(tall(), 'Wall A 9 ft (typed)\ngrid B', 'Wall A 9 ft (typed)');
  ok([tallOld, tallNew].every((m) => m.text === 'Wall A\n9 ft' && m.comment === 'grid B'), 'a value typed on two lines is read once, saved before the first line was kept or after', [shows(tallOld), shows(tallNew)]);
  const crOne = dimLine('Wall A\r12\'-0"'), crLead = dimLine('\r12\'-0"');
  ok(crOne.text === 'Wall A\r12\'-0"' && crLead.text === '\r12\'-0"' && !crOne.comment && !crLead.comment, 'another program\'s own line is not split at a lone CR', [shows(crOne), shows(crLead)]);
  const savedOnce = movedLine(crOne, 'Wall A\r12\'-0"', 'Wall A\r12\'-0"');
  ok(savedOnce.text === 'Wall A\r12\'-0"' && !savedOnce.comment, 'and it stays whole after it was saved here and then moved', shows(savedOnce));
  // a caller that cuts its line keeps the words
  const wordy = units.typedValue(mk('measure', { pts: [[0, 0], [72, 0]], text: 'x'.repeat(300) }), Infinity, 80);
  ok(wordy.length === 80 && wordy.endsWith('… (typed)'), 'a long value is shortened ahead of the words, so cutting the line keeps them', wordy);
  // the places that show a markup's text without drawing it
  const src = (f) => fs.readFileSync(path.join(APP, f), 'utf8');
  const marked = /typedValue\(m(?:, Infinity, \d+)?\) \|\| m\.text/;
  ok(/typedValue\(m\)/.test(src('props-ui.js')) && marked.test(src('markup-list-ui.js')) && marked.test(src('markupcraft.js')), 'panel, punch list and spoken list use the marked value');
  ok(['tasks-ui.js', 'tasks.js', 'notes-ui.js', 'issues-markup.js', 'sidecar.js', 'agents.js'].every((f) => marked.test(src(f))), 'titles made from the text of a markup use the marked value too');
  ok(/value: \(typedValue\(m0, Infinity, 200\) \|\| m0\.text/.test(src('tasks-ui.js')), 'Make task fills its title with the marked value');
  ok(/!m\.dim/.test(src('markup-list-ui.js')) && /!m\.dim/.test(src('bcf.js')), 'the markup list and BCF take a dimension note from its marked value');
}

section('WB.2 rotate any markup');
{
  const cwOf = (p, c, deg) => { const a = deg * Math.PI / 180; return [c[0] + (p[0] - c[0]) * Math.cos(a) - (p[1] - c[1]) * Math.sin(a), c[1] + (p[0] - c[0]) * Math.sin(a) + (p[1] - c[1]) * Math.cos(a)]; };
  const line = mk('line', { pts: [[0, 0], [100, 0]] });
  const p90 = rotM.rotatePatch(line, 90);
  ok(near(p90.pts[0][0], 50) && near(p90.pts[0][1], -50) && near(p90.pts[1][0], 50) && near(p90.pts[1][1], 50), 'a line turned 90 degrees about its middle, exactly', p90.pts);
  const p45 = rotM.rotatePatch(line, 45);
  ok(near(p45.pts[1][0] - p45.pts[0][0], 70.7107, 1e-3) && near(p45.pts[1][1] - p45.pts[0][1], 70.7107, 1e-3), 'any angle: 45 degrees counter-clockwise');
  ok(near(rotM.rotatePatch(line, -90).pts[0][1], 50), 'negative turns clockwise');
  const full = rotM.rotatePatch(line, 360);
  ok(full.pts.every((p, i) => near(p[0], line.pts[i][0], 1e-3) && near(p[1], line.pts[i][1], 1e-3)), 'a full turn comes back');
  const arrow = mk('arrow', { pts: [[0, 0], [10, 0]] });
  ok(rotM.rotatePatch(arrow, 30, [0, 0]).pts[1].every(Number.isFinite), 'a given centre is used');
  const c = rotM.rotatePatch(arrow, 90, [0, 0]);
  ok(near(c.pts[1][0], 0) && near(c.pts[1][1], 10), 'about a chosen centre', c.pts);
  const ar = mk('area', { pts: SQ, holes: [[[130, 130], [170, 130], [170, 170], [130, 170]]] });
  const pa = rotM.rotatePatch(ar, 30);
  ok(pa.pts.length === 4 && pa.holes.length === 1 && pa.holes[0].length === 4, 'an area turns with its cut-outs');
  const geomM = await imp('geom.js');
  const before = shapesM.area ? shapesM.area(SQ) : 0;
  ok(near(Math.abs(shapesM.area(pa.pts)), Math.abs(before), 0.5), 'turning keeps the area');
  const rect = mk('rect', { rect: [0, 0, 100, 50] });
  const r90 = rotM.rotatePatch(rect, 90);
  ok(!r90.type && near(r90.rect[2] - r90.rect[0], 50) && near(r90.rect[3] - r90.rect[1], 100) && near((r90.rect[0] + r90.rect[2]) / 2, 50), 'a rectangle turned a quarter stays a rectangle (sides swapped)', r90);
  ok(rotM.rotatePatch(rect, 180).rect.every((v, i) => near(v, rect.rect[i])), 'a half turn leaves a rectangle as it is');
  const r30 = rotM.rotatePatch(rect, 30);
  ok(r30.type === 'polygon' && r30.rect === null && r30.pts.length === 4, 'a rectangle turned any other angle becomes a polygon, same style', r30);
  const e30 = rotM.rotatePatch(mk('ellipse', { rect: [0, 0, 100, 50] }), 30);
  ok(e30.type === 'polygon' && e30.pts.length === 48, 'an ellipse becomes a 48-sided polygon');
  ok(rotM.rotatePatch(mk('cloudrect', { rect: [0, 0, 100, 50] }), 20).type === 'cloud', 'a cloud box becomes a cloud');
  const bx = model.makeMarkup({ ...rect, ...rotM.rotatePatch(rect, 30), sheet: 'G:0' });
  ok(model.geometryOk(bx), 'the result is a valid markup');
  const txt = mk('text', { rect: [0, 0, 40, 10], text: 'hi' });
  const tp = rotM.rotatePatch(txt, 90, [100, 5]);
  ok(near(tp.rect[2] - tp.rect[0], 40) && near(tp.rect[3] - tp.rect[1], 10) && !tp.type, 'text keeps its size and stays upright, it only moves round the centre', tp);
  const co = mk('callout', { rect: [0, 0, 40, 10], pts: [[-20, 5], [0, 5]], text: 'x' });
  const cp = rotM.rotatePatch(co, 90, [0, 5]);
  ok(cp.pts.length === 2 && cp.rect, 'a callout box orbits and its tip and knee turn');
  ok(rotM.turnable(txt) === 'orbit' && rotM.turnable(line) === 'pts' && rotM.turnable(rect) === 'box' && rotM.turnable(mk('line', { pts: [[0, 0], [1, 1]], locked: true })) === null && rotM.turnable(mk('foreign', {})) === null, 'what can be turned, and what cannot');
  ok(rotM.rotatePatch(line, NaN) === null, 'no angle, no change');
  const cen = rotM.rotateCenter([line, rect]);
  ok(near(cen[0], 50) && near(cen[1], 25), 'the centre of a selection is the middle of its box', cen);
  // a group turned about a shared centre keeps its layout
  const A = mk('line', { pts: [[0, 0], [10, 0]] }), B = mk('line', { pts: [[50, 0], [60, 0]] });
  const gc = rotM.rotateCenter([A, B]);
  const A2 = rotM.rotatePatch(A, 90, gc), B2 = rotM.rotatePatch(B, 90, gc);
  ok(near(Math.hypot(A2.pts[0][0] - B2.pts[0][0], A2.pts[0][1] - B2.pts[0][1]), 50), 'a group turned together keeps the distance between its parts');
  // through the store: one undo step, the same id
  const store = new model.Store();
  if (store) {
    const mm = store.change('add', (tx) => tx.add(mk('rect', { rect: [0, 0, 100, 50] })));
    const id = [...store.markups.keys()][0];
    store.change('rotate', (tx) => tx.update(id, rotM.rotatePatch(store.get(id), 30)));
    ok(store.get(id).type === 'polygon' && store.get(id).rect === null && model.geometryOk(store.get(id)), 'in the store: same markup, now a polygon');
    store.undo();
    ok(store.get(id).type === 'rect' && store.get(id).rect[2] === 100, 'one undo brings the rectangle back');
  }
}

console.log('\n' + (fail ? 'FAILED' : 'PASSED') + ': ' + pass + ' checks passed' + (fail ? ', ' + fail + ' failed' : ''));
process.exit(fail ? 1 : 0);
