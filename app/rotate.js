/* SPDX-License-Identifier: Apache-2.0 */
/**
 * rotate.js — turn a markup by any angle (WB.2). No DOM.
 * Positive degrees turn counter-clockwise as the sheet is seen (a sheet's own /Rotate never changes that).
 *
 *   rotatePatch(m, deg, [cx, cy]) → a patch for store.update(), or null when this kind cannot be turned
 *   turnable(m)                   → 'pts' | 'box' | 'orbit' | null
 *       'pts'   every point turns about the centre (lines, arrows, polygons, areas with their cut-outs, clouds, counts, …)
 *       'box'   a box shape (rectangle, ellipse, cloud box): a quarter turn swaps its sides and stays what it is; any other
 *               angle makes it its outline (rectangle → polygon, ellipse → 48-sided polygon, cloud box → cloud), same style
 *       'orbit' text, stamps, pictures, legends, callouts: they read upright, so they only move round the centre
 *   rotateCenter(list)            → [cx, cy], the middle of the box round everything in the list
 *   turnWithPage(m, rot, view)    → a patch for a markup whose page is turned to `rot` (Pages › Rotate page)
 *   turnPasted(items, rot, view)  → copied markups, their boxes turned for a page that reads at `rot` (clip.js placeClip)
 */
import { roughBox } from './model.js';
import { frame, LINE_H } from './shapes.js';
import { textWidth, wrapText } from './font.js';
import { imageInfo } from './imagestamp.js';

const PTS_TYPES = new Set(['pen', 'highlight', 'line', 'arrow', 'arc', 'angle', 'measure', 'polyline', 'polygon', 'cloud', 'area', 'count', 'space', 'note']);
const BOX_TYPES = new Set(['rect', 'ellipse', 'cloudrect']);
const ORBIT_TYPES = new Set(['text', 'stamp', 'image', 'legend', 'callout']);
const r4 = (v) => Math.round(v * 1e4) / 1e4;

export function turnable(m) {
  if (!m || m.locked) return null;
  if (PTS_TYPES.has(m.type) && m.pts?.length) return 'pts';
  if (BOX_TYPES.has(m.type) && m.rect) return 'box';
  if (ORBIT_TYPES.has(m.type) && m.rect) return 'orbit';
  return null;
}

export function rotateCenter(list) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const m of list) {
    const b = roughBox(m);
    if (!b) continue;
    x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
  }
  return Number.isFinite(x0) ? [(x0 + x1) / 2, (y0 + y1) / 2] : [0, 0];
}

const turnPt = (p, c, cos, sin) => [r4(c[0] + (p[0] - c[0]) * cos - (p[1] - c[1]) * sin), r4(c[1] + (p[0] - c[0]) * sin + (p[1] - c[1]) * cos)];

export function rotatePatch(m, deg, center) {
  const kind = turnable(m);
  if (!kind || !Number.isFinite(deg)) return null;
  const a = (deg * Math.PI) / 180;
  const quarter = Math.abs(((deg % 90) + 90) % 90) < 1e-9 || Math.abs(((deg % 90) + 90) % 90 - 90) < 1e-9;
  // exact for quarter turns (no 1e-16 left over in the points)
  const q = ((Math.round(deg / 90) % 4) + 4) % 4;
  const cos = quarter ? [1, 0, -1, 0][q] : Math.cos(a), sin = quarter ? [0, 1, 0, -1][q] : Math.sin(a);
  const c = center || rotateCenter([m]);
  const turn = (p) => turnPt(p, c, cos, sin);
  if (kind === 'pts') {
    const patch = { pts: m.pts.map(turn) };
    if (m.type === 'area' && m.holes?.length) patch.holes = m.holes.map((h) => h.map(turn));
    return patch;
  }
  const [x0, y0, x1, y1] = m.rect;
  if (kind === 'orbit') {
    const mid = turn([(x0 + x1) / 2, (y0 + y1) / 2]), w = x1 - x0, h = y1 - y0;
    const patch = { rect: [r4(mid[0] - w / 2), r4(mid[1] - h / 2), r4(mid[0] + w / 2), r4(mid[1] + h / 2)] };
    if (m.pts?.length) patch.pts = m.pts.map(turn);   // a callout's tip and knee go round too
    return patch;
  }
  if (quarter) {   // a box turned by a quarter: the same shape, its middle moved, its sides swapped for an odd count
    const mid = turn([(x0 + x1) / 2, (y0 + y1) / 2]);
    const w = q % 2 ? y1 - y0 : x1 - x0, h = q % 2 ? x1 - x0 : y1 - y0;
    return { rect: [r4(mid[0] - w / 2), r4(mid[1] - h / 2), r4(mid[0] + w / 2), r4(mid[1] + h / 2)] };
  }
  if (m.type === 'ellipse') {
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2, ry = (y1 - y0) / 2, n = 48;
    const ring = Array.from({ length: n }, (_, i) => turn([cx + rx * Math.cos((2 * Math.PI * i) / n), cy + ry * Math.sin((2 * Math.PI * i) / n)]));
    return { type: 'polygon', rect: null, pts: ring };
  }
  const corners = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(turn);
  return { type: m.type === 'rect' ? 'polygon' : 'cloud', rect: null, pts: corners };
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const covers = (r, p) => p[0] > r[0] && p[0] < r[2] && p[1] > r[1] && p[1] < r[3];

/**
 * A markup whose page is turned to `rot`; `view` = the page's visible box. What is drawn stays on its spot. What reads upright
 * ('orbit') keeps the shape it reads in, so a quarter turn turns its box too: a text box about the corner its text starts at, a
 * callout about the spot nearest its leader, the others about their middle; then it is moved in from the page's edge.
 * `turned` keeps the box from before, so turning the page back puts it back exactly, unless it was moved in between.
 * With no room (longer than the page now is that way, or over what its leader points at) it stays as it was drawn and reads sideways.
 */
export function turnWithPage(m, rot, view) {
  if (!ORBIT_TYPES.has(m.type) || !m.rect || (rot - (m.rot || 0)) % 180 === 0) return { rot };
  const { from, to } = m.turned || {};
  if (to?.every((v, i) => Math.abs(v - m.rect[i]) < 1e-6)) return { rot, rect: from, turned: undefined };
  if (leftBehind(m)) return { rot };
  const [x0, y0, x1, y1] = m.rect, w = y1 - y0, h = x1 - x0;   // the turned box, as the page's own axes run
  if (w > view[2] - view[0] || h > view[3] - view[1]) return {};
  const [tip, knee = tip] = (m.type === 'callout' && m.pts) || [];
  let x, y;
  if (m.type === 'text') {
    const start = frame(m.rot || 0, m.rect).o, corner = frame(rot, [0, 0, w, h]).o;
    x = start[0] - corner[0]; y = start[1] - corner[1];
  } else {
    x = x0 + (h - w) * (knee ? clamp((knee[0] - x0) / h || 0, 0, 1) : 0.5);
    y = y0 + (w - h) * (knee ? clamp((knee[1] - y0) / w || 0, 0, 1) : 0.5);
  }
  x = clamp(x, view[0], view[2] - w); y = clamp(y, view[1], view[3] - h);
  const rect = [x, y, x + w, y + h];
  if (tip && covers(rect, tip) && !covers(m.rect, tip)) return {};
  return { rot, rect, turned: { from: m.rect, to: rect } };
}

/**
 * Copied markups for a page that reads at `rot`. What reads upright keeps the shape it was copied in: where the page reads the other
 * way, its box is turned. `view` = the page's visible box: each box turns on its own spot, as with its page, and what is drawn stays as
 * it is. No `view`: the paste puts the copy anywhere (at the pointer), so it turns as one, drawn markups along with the text among them.
 */
export function turnPasted(items, rot, view = null) {
  const upright = (m) => ORBIT_TYPES.has(m.type) && m.rect, boxes = items.filter(upright), from = boxes[0]?.rot || 0;
  if (!view && boxes.length && (rot - from) % 180 !== 0 && boxes.every((m) => (m.rot || 0) === from && !leftBehind(m))) {
    const turn = (m) => rotatePatch(m, rot - from, [0, 0]);
    return items.map((m) => ({ ...m, ...(upright(m) ? { ...turn({ type: 'rect', rect: m.rect }), ...turn({ type: 'line', pts: m.pts }) } : turn(m)) }));
  }
  return items.map((m) => (upright(m) ? { ...m, rect: pastedBox(m, rot, view || [-1e9, -1e9, 1e9, 1e9]) } : m));
}

/**
 * The box of one copy, turned on its spot by turnWithPage, with what a new markup needs otherwise. It always reads upright: longer than
 * the page has room for, it starts on the page and runs over the edge; a callout that would hide what it points at goes beside that.
 * One that lies beside the page (the pasteboard, never printed) stays on that side of it.
 */
function pastedBox(m, rot, view) {
  const b = roughBox(m), before = [0, 1].map((i) => b[i + 2] < view[i]), after = [0, 1].map((i) => b[i] > view[i + 2]);
  if ([...before, ...after].some(Boolean)) view = [...after.map((v, i) => (v ? b[i] : -1e9)), ...before.map((v, i) => (v ? b[i + 2] : 1e9))];
  // the page, longer past the end of the lines when they need it
  const f = frame(m.rot || 0, m.rect), p = frame(rot, view), W = Math.max(p.W, f.W + 0.001), H = Math.max(p.H, f.H + 0.001);
  const end = [0, 1].map((i) => p.o[i] + p.u[i] * W + p.v[i] * H), lo = p.o.map((v, i) => Math.min(v, end[i])), hi = p.o.map((v, i) => Math.max(v, end[i]));
  const patch = turnWithPage(m, rot, [...lo, ...hi]);
  if (patch.rot !== undefined) return patch.rect || m.rect;
  // a callout over its own tip: aside of it, the way the box is narrow
  const rect = turnWithPage({ ...m, pts: null }, rot, [...lo, ...hi]).rect, i = rect[2] - rect[0] < rect[3] - rect[1] ? 0 : 1;
  const size = rect[i + 2] - rect[i], tip = m.pts[0][i], low = tip - m.style.fontSize - size, high = tip + m.style.fontSize;
  rect[i] = high + size > hi[i] || (rect[i] + size / 2 < tip && low >= lo[i]) ? low : high;
  rect[i + 2] = rect[i] + size;
  return rect;
}

/**
 * Up to 0.17 a page turn turned the text and left its box, so a file from then can hold a one-line box that reads a few letters wide.
 * Turning such a page puts the text back along its box, as it did then. Known by: a text box that is, read the other way, just as high
 * as typing makes it, or one that narrow with a word cut in two that its other side has room for; a stamp twice as high as it reads
 * wide; a legend as high as the app makes one wide; a picture whose sides are the wrong way round.
 */
function leftBehind(m) {
  const { W, H } = frame(m.rot || 0, m.rect), s = m.style;
  if (m.type === 'stamp') return H > W * 2;
  if (m.type === 'image') { const i = imageInfo(m.img); return !!i && Math.abs((W * i.width) / (H * i.height) - 1) < 0.005; }
  if (m.type === 'legend') return H > W && Math.abs(H - 26 * s.fontSize) < 1.5;   // markup-list-ui.js addLegend; it rounds the letter size
  const pad = m.type === 'text' ? 3 : 4, look = [s.bold === true, s.face, s.italic === true];   // shapes.js
  const typed = (w) => s.fontSize * (1.3 + LINE_H * (wrapText(m.text, s.fontSize, w - 2 * pad, ...look).length - 1)) + 2 * pad;   // how high typing makes a box that wide (text-edit-ui.js)
  if (Math.abs(W - typed(H)) < 0.01 && Math.abs(H - typed(W)) > 0.01) return true;
  const word = String(m.text || '').split(/\s+/).reduce((a, v) => Math.max(a, textWidth(v, s.fontSize, ...look)), 0);
  return W < 5 * s.fontSize && word > W - 2 * pad && word <= H - 2 * pad;
}
