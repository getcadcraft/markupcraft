#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
// lane: light
/**
 * Copy and paste between sheets that read different ways: what reads upright (text boxes, callouts, stamps, pictures, legends) keeps
 * the shape it was copied in, a copy put at the pointer looks as it was copied, and a paste on a sheet that reads the same way is what
 * it always was. The clipboard (clip.js, rotate.js) and its commands (clipboard-ui.js) are the real modules; only the screen is stood in for.
 *   node bin/test-markupcraft-paste-turned.mjs [--verbose]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const VERBOSE = process.argv.includes('--verbose');
const APP = path.join(ROOT, 'public_html/assets/apps/markupcraft/dev');
const imp = (f) => import(pathToFileURL(path.join(APP, f)).href);
const i18n = await imp('i18n.js');
i18n.init({ locale: 'en', strings: JSON.parse(fs.readFileSync(path.join(APP, 'lang/en.json'), 'utf8')) });
const { Store, makeMarkup, roughBox } = await imp('model.js');
const { shapes, frame } = await imp('shapes.js');
const { makeClip, cleanClip, placeClip, clipBounds } = await imp('clip.js');
const { turnWithPage } = await imp('rotate.js');
const storage = new Map();
globalThis.localStorage = { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)) };
globalThis.window = { addEventListener: () => {}, markupcraft: {} };
globalThis.document = { addEventListener: () => {} };
const { mountClipboard } = await imp('clipboard-ui.js');

let pass = 0, fail = 0;
const ok = (c, label, detail) => { if (c) { pass++; if (VERBOSE) console.log('  ok   ' + label); } else { fail++; console.log('  FAIL ' + label + (detail !== undefined ? '  -> ' + JSON.stringify(detail).slice(0, 300) : '')); } };
const section = (s) => console.log('\n== ' + s);
const near = (a, b, e = 1e-3) => a.length === b.length && a.every((v, i) => Math.abs(v - b[i]) <= e);
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAIAAAABCAYAAAD0In+KAAAAEUlEQVR4nGP4z8Dwn+E/w38ADf4D/RwFRPcAAAAASUVORK5CYII=';   // 2 x 1 pixels
const UPRIGHT = {   // what reads upright, as placed on a sheet that is not turned
  text: ['text', { rect: [433.4, 487.2, 793.4, 508.8], text: 'Check this beam size before ordering steel' }],
  stamp: ['stamp', { rect: [612.6, 697, 858.6, 787], label: 'Approved' }],
  callout: ['callout', { rect: [554.4, 529.8, 854.4, 554.2], pts: [[367.3, 408.3], [534.4, 542]], text: 'Move this wall 200 mm to the east' }],
  picture: ['image', { rect: [300, 800, 500, 900], img: PNG, label: 'Photo' }],
  legend: ['legend', { rect: [540, 900, 774, 960] }],
};
const DRAWN = {
  rect: ['rect', { rect: [100, 541, 234, 608] }], ellipse: ['ellipse', { rect: [300, 541, 334, 608] }], line: ['line', { pts: [[10, 10], [200, 60]] }], measure: ['measure', { pts: [[10, 100], [82, 100]] }],
  area: ['area', { pts: [[400, 400], [500, 400], [500, 460]], holes: [[[460, 410], [480, 410], [480, 420]]] }], cloud: ['cloud', { pts: [[300, 300], [360, 300], [330, 350]] }], count: ['count', { pts: [[50, 50], [60, 60]] }], note: ['note', { pts: [[700, 700]] }],
};
const PAGE = [0, 0, 1000, 1000];
const make = ([type, geom], rot = 0, sheet = 'f1:0') => makeMarkup({ sheet, type, rot, author: 'T', ...geom });
const copy = (list) => makeClip([list].flat(), { source: 'tab', sheet: 'f1:0' });
const paste = (list, o) => placeClip(copy(list), { sheet: 'f1:1', author: 'T', page: PAGE, ...o });
const geom = (m) => [m.rect, m.pts, m.holes];
/** How a markup reads: the size of its box in the reading direction, and the words and letter sizes drawn in it. */
const reads = (m) => { const f = frame(m.rot, m.rect); return { box: [f.W, f.H], text: shapes(m, {}).filter((i) => i.k === 'text').map((i) => [i.lines, Math.round(i.size * 1e3) / 1e3]) }; };
const sameLook = (a, b) => near(reads(a).box, reads(b).box) && same(reads(a).text, reads(b).text);
const inside = (r, [x0, y0, x1, y1]) => r[0] >= x0 - 1e-6 && r[1] >= y0 - 1e-6 && r[2] <= x1 + 1e-6 && r[3] <= y1 + 1e-6;
const middle = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
const covers = (r, p) => p[0] > r[0] && p[0] < r[2] && p[1] > r[1] && p[1] < r[3];
/** Where a point lies from another, as seen on a sheet that reads at `rot`: [to the right, down]. */
const seen = (rot, a, b) => { const f = frame(rot, [0, 0, 1, 1]), d = [b[0] - a[0], b[1] - a[1]]; return [f.u, f.v].map((e) => d[0] * e[0] + d[1] * e[1]); };

section('on a sheet that reads the same way: what it always was');
for (const rot of [0, 90, 180, 270]) {
  const all = Object.values({ ...UPRIGHT, ...DRAWN }).map((k) => make(k, rot));
  const at = paste(all, { rot, delta: [12.3, -7.7] }), place = paste(all, { rot, delta: [0, 0] }), mid = paste(all, { rot, center: [400, 300] });
  const b = clipBounds(all), d = [400 - (b[0] + b[2]) / 2, 300 - (b[1] + b[3]) / 2];
  const moved = (m, [dx, dy]) => [m.rect && [m.rect[0] + dx, m.rect[1] + dy, m.rect[2] + dx, m.rect[3] + dy], m.pts?.map(([x, y]) => [x + dx, y + dy]) ?? null, m.holes?.map((h) => h.map(([x, y]) => [x + dx, y + dy]))];
  ok(all.every((m, i) => same(geom(at[i]), moved(m, [12.3, -7.7])) && same(geom(place[i]), moved(m, [0, 0])) && same(geom(mid[i]), moved(m, d)) && [at, place, mid].every((l) => l[i].rot === rot)), rot + ' to ' + rot + ': only moved, to the last digit');
}
{
  const out = make(['text', { rect: [900, 40, 1260, 61.6], text: 'Over the edge' }]);
  ok(same(paste(out, { rot: 0, delta: [0, 0] })[0].rect, out.rect), 'one that ran over the edge still does');
  const half = paste(make(UPRIGHT.text), { rot: 180, delta: [0, 0] })[0];
  ok(half.rot === 180 && same(half.rect, UPRIGHT.text[1].rect), 'upside down: the box is right as it is');
}

section('one copy on a sheet that reads the other way');
for (const [from, to] of [[0, 90], [0, 270], [90, 0], [270, 0], [90, 180], [180, 270], [270, 180]]) {
  for (const [k, def] of Object.entries(UPRIGHT)) {
    const m = make(def, 0);
    if (from) Object.assign(m, { rot: from }, turnWithPage(m, from, PAGE).rect ? { rect: turnWithPage(m, from, PAGE).rect } : {});   // placed on that sheet, a proper box there
    const here = paste(m, { rot: to, center: [500, 480] })[0], spot = paste(m, { rot: to, delta: [0, 0] })[0], b = roughBox(here);
    ok(here.rot === to && sameLook(here, m) && near(middle(b), [500, 480]), k + ' ' + from + ' to ' + to + ', at the pointer: same shape, same lines, centered there', [here.rect, reads(here), reads(m)]);
    ok(spot.rot === to && sameLook(spot, m) && inside(spot.rect, PAGE), k + ' ' + from + ' to ' + to + ', in place: same shape, on the page', [spot.rect, reads(spot), reads(m)]);
    if (k === 'text') ok(near(frame(to, spot.rect).o, frame(from, m.rect).o), 'a text box starts at the spot it started at', spot.rect);
    if (k === 'stamp' || k === 'picture') ok(near(middle(spot.rect), middle(m.rect)), k + ' stays over its spot', spot.rect);
    if (k === 'callout') {
      ok(same(spot.pts, m.pts) && !covers(spot.rect, spot.pts[0]), 'a callout in place points at the same spot', spot);
      ok(!covers(here.rect, here.pts[0]) && here.pts.every((p, i) => near(seen(to, here.rect.slice(0, 2), p).map(Math.abs), seen(to, here.rect.slice(0, 2), here.pts[i]).map(Math.abs))) && near(seen(to, middle(here.rect), here.pts[0]), seen(from, middle(m.rect), m.pts[0])), 'at the pointer its leader goes the way it was copied', here);
    }
    ok(here.turned === undefined && spot.turned === undefined, 'and nothing is kept for turning it back');
  }
}

section('several together');
{
  const notes = [700, 670, 640].map((y, i) => make(['text', { rect: [100, y, 460, y + 21.6], text: 'General note ' + (i + 1) + ', to be read with the others' }]));
  const pic = make(['image', { rect: [100, 500, 300, 600], img: PNG }]), cap = make(['text', { rect: [100, 470, 300, 491.6], text: 'Photo 1' }]);
  for (const rot of [90, 270]) {
    const list = [...notes, pic, cap], made = paste(list, { rot, center: [500, 500] });
    ok(made.every((m, i) => sameLook(m, list[i])) && made.every((m, i) => near(seen(rot, middle(made[0].rect), middle(m.rect)), seen(0, middle(list[0].rect), middle(list[i].rect)))), rot + ', at the pointer: a stack of notes and a picture with its caption look as they were copied', made.map((m) => m.rect));
    ok(near(middle(clipBounds(made)), [500, 500]), rot + ': centered there', clipBounds(made));
    // with something drawn among them: a tag in its rectangle, everything else there is to draw
    const tag = make(['text', { rect: [110, 580, 170, 601.6], text: 'Door 12' }]), mix = [tag, make(UPRIGHT.callout), ...Object.values(DRAWN).map((k) => make(k))], at = paste(mix, { rot, center: [500, 500] });
    const points = (m) => [...(m.rect ? [m.rect.slice(0, 2), m.rect.slice(2)] : []), ...(m.pts || []), ...(m.holes || []).flat()], from = middle(mix[0].rect), to = middle(at[0].rect);
    const spread = (r, c, m) => { const p = points(m).map((q) => seen(r, c, q)); return [0, 1].flatMap((i) => (m.rect && !m.pts ? [Math.min(...p.map((q) => q[i])), Math.max(...p.map((q) => q[i]))] : p.map((q) => q[i]))); };
    ok(sameLook(at[0], tag) && at.every((m, i) => (m.type === 'callout' ? sameLook(m, mix[i]) && near(seen(rot, to, m.pts[0]), seen(0, from, mix[i].pts[0])) : near(spread(rot, to, m), spread(0, from, mix[i])))), rot + ', at the pointer with lines and shapes: all of it looks as it was copied', at.map((m) => m.rect || m.pts));
    ok(near(middle(clipBounds(at)), [500, 500]), rot + ': and it is centered', clipBounds(at));
    const spot = paste(mix, { rot, delta: [0, 0] });
    ok(spot.slice(2).every((m, i) => same(geom(m), geom(mix[i + 2]))) && near(frame(rot, spot[0].rect).o, frame(0, tag.rect).o), rot + ', in place: what is drawn stays on its spot, the tag starts where it did in the rectangle', spot.map((m) => m.rect));
  }
  const drawn = Object.values(DRAWN).map((k) => make(k));
  ok(paste(drawn, { rot: 90, delta: [0, 0] }).every((m, i) => m.rot === 90 && same(geom(m), geom(drawn[i]))) && same(paste(drawn, { rot: 90, center: [500, 500] }).map(geom), paste(drawn, { rot: 0, center: [500, 500] }).map(geom)), 'only drawn markups paste as they always did');
}

section('near the edge, no room, and beside the page');
{
  const top = make(['text', { rect: [100, 970, 460, 991.6], text: 'Near the top edge of the sheet' }]), t90 = paste(top, { rot: 90, delta: [0, 0], page: PAGE })[0];
  ok(sameLook(t90, top) && inside(t90.rect, PAGE), 'moved in from the edge', t90.rect);
  const s = paste(top, { rot: 90, delta: [30, 0] })[0];
  ok(near(s.rect, t90.rect.map((v, i) => v + [30, 0][i % 2])), 'a step beside the copy counts from there', s.rect);
  const corner = make(['image', { rect: [890, 900, 990, 990], img: PNG }]), run = [0, 24, 48].map((d) => paste(corner, { rot: 90, delta: [d, d] })[0].rect);
  ok(inside(run[0], PAGE) && run.every((r, i) => near(r, run[0].map((v) => v + 24 * i))), 'pasted again and again in a corner of the page: no copy hides the last', run);
  const long = make(['text', { rect: [40, 300, 740, 321.6], text: 'A long note '.repeat(9).trim() }]);
  for (const rot of [90, 270]) {
    const m = paste(long, { rot, delta: [0, 0], page: [0, 0, 1000, 612] })[0], o = frame(rot, m.rect).o;
    ok(m.rot === rot && sameLook(m, long) && o[0] >= 0 && o[0] <= 1000 && o[1] >= 0 && o[1] <= 612 && m.rect[0] >= 0 && m.rect[2] <= 1000, rot + ', longer than the page has room for: reads upright, starts on the page', m.rect);
  }
  const co = make(['callout', { rect: [500, 962, 800, 986.4], pts: [[650, 912], [650, 942]], text: 'Close to the top edge' }]), c90 = paste(co, { rot: 90, delta: [0, 0] })[0];
  ok(turnWithPage(co, 90, PAGE).rot === undefined && c90.rot === 90 && sameLook(c90, co) && !covers(c90.rect, c90.pts[0]) && same(c90.pts, co.pts) && inside(c90.rect, PAGE), 'a callout that would hide what it points at goes beside it', c90);
  for (const [side, r] of [['right', [1040, 500, 1400, 521.6]], ['left', [-400, 500, -40, 521.6]], ['above', [300, 1010, 660, 1031.6]], ['below', [300, -40, 660, -18.4]]]) {
    const m = make(['text', { rect: r, text: 'A note beside the sheet, never printed' }]);
    for (const rot of [90, 270]) {
      const p = paste(m, { rot, delta: [0, 0] })[0], b = p.rect;
      ok(sameLook(p, m) && (b[2] < 0 || b[0] > 1000 || b[3] < 0 || b[1] > 1000), side + ' of the page, ' + rot + ': stays beside it', b);
    }
  }
}

section('copies of what a page turn moved, and turning the page after a paste');
{
  const m = make(UPRIGHT.text), turned = { ...m, ...turnWithPage(m, 90, PAGE) };
  ok(turned.turned && !('turned' in copy(turned).items[0]) && !('turned' in cleanClip(JSON.stringify({ ...copy(turned), items: [{ ...copy(turned).items[0], turned: turned.turned }] })).items[0]), 'where it was before the turn stays with the original');
  const p = paste(m, { rot: 90, center: [300, 300] })[0], on = { ...p, ...turnWithPage(p, 180, PAGE) }, back = { ...on, ...turnWithPage(on, 90, PAGE) };
  ok(sameLook(on, m) && near(back.rect, p.rect, 0), 'a pasted box turns with its page and back like any other', back.rect);
  const old = { ...make(UPRIGHT.text), rot: 90 };   // the released app turned this page: the text turned, its box not
  ok(same(paste(old, { rot: 0, delta: [0, 0] })[0].rect, old.rect) && near(reads(paste(old, { rot: 0, center: [500, 500] })[0]).box, [360, 21.6]), 'a box the released app left behind is right again on a sheet that is not turned');
  const all = Object.values(UPRIGHT).map((k) => make(k)), other = cleanClip(JSON.stringify(copy(all)));   // through another tab
  ok(same(placeClip(other, { sheet: 'f2:0', rot: 270, page: PAGE, delta: [0, 0] }).map(geom), paste(all, { rot: 270, delta: [0, 0] }).map(geom)), 'a copy from another tab pastes the same');
  ok(placeClip(copy(all), { sheet: 'f1:1' }).every((x, i) => x.rot === 0 && same(geom(x), geom(all[i]))), 'no rotation given: nothing turns');
}

section('the commands');
{
  const T = { 0: ([, H]) => [1, 0, 0, -1, 0, H], 90: () => [0, 1, 1, 0, 0, 0], 180: ([W]) => [-1, 0, 0, 1, W, 0], 270: ([W, H]) => [0, -1, -1, 0, H, W] };   // sheet to screen, as pdf.js turns a page
  const sheets = [[0, 1000, 800], [90, 800, 1000], [270, 800, 1000], [0, 1000, 800]].map(([rotate, w, h], i) => ({ page: { key: 'f1:' + i, rotate, view: [0, 0, w, h] } }));
  let cur = 0, extra = 0, pan = [0, 0];
  const mat = () => { const { rotate, view: v } = sheets[cur].page; return T[(rotate + extra) % 360](v.slice(2)); };
  const view = {
    w: 1000, h: 1000, invalidate: () => {},
    get seenRotate() { return (sheets[cur].page.rotate + extra) % 360; },
    toScreen: ([x, y]) => { const [a, b, c, d, e, f] = mat(); return [a * x + c * y + e - pan[0], b * x + d * y + f - pan[1]]; },
    toUser: (x, y) => { const [a, b, c, d, e, f] = mat(), k = a * d - b * c, X = x + pan[0] - e, Y = y + pan[1] - f; return [(d * X - c * Y) / k, (a * Y - b * X) / k]; },
  };
  const none = () => {}, store = new Store(), ST = { sel: new Set(), tool: 'select', author: 'P', clip: null, contentClip: null, areaClip: null, pointer: null, pasteRun: { key: '', n: 0 } };
  const ui = mountClipboard({ ST, store, view, settings: {}, curSheet: () => sheets[cur], curKey: () => sheets[cur].page.key, status: none, commitEdit: none, cancelOps: none, setTool: none, renderNav: none, refreshAll: none, refreshToolbar: none, refreshSelection: none, root: {}, TAB: 'tab-1', PASTE_STEP: 12, lowFirst: (s) => s });
  const put = (def) => store.change('add', (tx) => tx.add(make(def))).id, got = () => [...ST.sel].map((id) => store.get(id));
  const a = put(UPRIGHT.text), was = structuredClone(store.get(a)), n = store.all().length;
  ST.sel = new Set([a]);
  ui.copySelection();
  cur = 1;
  ui.paste('pointer', [420, 380]);
  ok(got()[0].sheet === 'f1:1' && sameLook(got()[0], was) && near(view.toScreen(middle(got()[0].rect)), [420, 380]), 'Paste here on a turned sheet: the box as it was, centered on the pointer', got()[0]);
  const first = structuredClone(got()[0]);
  ui.undo();
  ok(store.all().length === n && same(store.get(a), was), 'one undo takes it away, the original untouched');
  ui.redo();
  ok(same(store.get(first.id), first), 'redo puts it back as it was');
  ui.paste('place');
  ok(sameLook(got()[0], was) && near(frame(90, got()[0].rect).o, frame(0, was.rect).o), 'Paste in place: starts at the same spot on the paper', got()[0].rect);
  ui.paste('offset');
  const one = got()[0]; ui.paste('offset');
  ok(sameLook(one, was) && near(frame(90, one.rect).o, frame(0, was.rect).o) && near(view.toScreen(frame(90, got()[0].rect).o), view.toScreen(frame(90, one.rect).o).map((v) => v + 12)), 'Paste: there first, then a step down and right', [one.rect, got()[0].rect]);
  // zoomed in on the middle of where the original was, which is not where the turned box is
  view.w = view.h = 200; cur = 2; pan = [0, 0]; pan = view.toScreen(middle(was.rect)).map((v) => v - 100);
  ui.paste('offset');
  ok(near(view.toScreen(middle(got()[0].rect)), [100, 100]) && sameLook(got()[0], was), 'when the turned box is out of view, it lands in the middle of it', view.toScreen(middle(got()[0].rect)));
  view.w = view.h = 1000; cur = 3; pan = [0, 0];
  ui.paste('offset');
  ok(same(got()[0].rect, was.rect), 'on a sheet that reads the same way: where it was');
  cur = 0; extra = 90; ST.sel = new Set([a]);
  ui.duplicate();
  ok(got()[0].id !== a && got()[0].rot === 90 && sameLook(got()[0], was) && same(store.get(a), was), 'Duplicate in a view turned by hand: upright as it is seen, its shape kept', got()[0].rect);
  extra = 0; ST.sel = new Set([a]);
  ui.duplicate();
  ok(near(got()[0].rect, was.rect.map((v, i) => v + [12, -12][i % 2]), 1e-9) && got()[0].rot === 0, 'Duplicate on the sheet as it is: a step down and right');
}

console.log('\n' + (fail ? 'FAILED' : 'PASSED') + ': ' + pass + ' checks passed' + (fail ? ', ' + fail + ' failed' : ''));
process.exit(fail ? 1 : 0);
