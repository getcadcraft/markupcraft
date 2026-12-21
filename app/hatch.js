/* SPDX-License-Identifier: Apache-2.0 */
/**
 * hatch.js — hatch fills for closed shapes (WB.1). No DOM.
 * A hatch is a set of straight lines clipped to the outline (even-odd, so a cut-out stays open). The lines are
 * made here once and drawn as plain strokes on screen and in the saved PDF, so no renderer needs clip support.
 * Lines are anchored to the page origin (not to the shape), so neighbouring shapes with the same hatch line up.
 *
 *   HATCHES                              → ['none', 'diag', 'back', 'horiz', 'vert', 'cross', 'xcross']
 *   cleanHatch(v)                        → a known hatch id, or undefined ('none' and anything else)
 *   hatchSegments(rings, id, gap)        → [[x0, y0, x1, y1], …] inside the rings
 *   hatchPath(rings, id, gap)            → display-list path data (M/L pairs), [] when there is nothing to draw
 */

export const HATCHES = ['none', 'diag', 'back', 'horiz', 'vert', 'cross', 'xcross'];
const ANGLES = { diag: [45], back: [135], horiz: [0], vert: [90], cross: [0, 90], xcross: [45, 135] };
export const HATCH_MAX_LINES = 1500;

export const cleanHatch = (v) => (typeof v === 'string' && ANGLES[v] ? v : undefined);
export const cleanHatchGap = (v) => (Number.isFinite(+v) && v !== null && v !== '' ? Math.max(1, Math.min(200, +v)) : undefined);

/** Lines at `deg` degrees, `gap` apart, clipped to the rings (each ring [[x, y], …], closed implicitly). */
function oneAngle(rings, deg, gap) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  // into the hatch frame: u along the lines, v across them
  const R = rings.filter((r) => r.length > 2).map((r) => r.map(([x, y]) => [x * c + y * s, -x * s + y * c]));
  if (!R.length) return [];
  let v0 = Infinity, v1 = -Infinity;
  for (const r of R) for (const p of r) { if (p[1] < v0) v0 = p[1]; if (p[1] > v1) v1 = p[1]; }
  let g = gap;
  if ((v1 - v0) / g > HATCH_MAX_LINES) g = (v1 - v0) / HATCH_MAX_LINES;   // never thousands of strokes for a huge shape
  const out = [];
  // a hair of offset keeps a scan line off a vertex exactly (the half-open rule below handles the rest)
  for (let k = Math.ceil(v0 / g); k * g <= v1; k++) {
    const v = k * g + 1e-7;
    const xs = [];
    for (const r of R) {
      for (let i = 0; i < r.length; i++) {
        const p = r[i], q = r[(i + 1) % r.length];
        if ((p[1] <= v && q[1] > v) || (q[1] <= v && p[1] > v)) xs.push(p[0] + ((v - p[1]) / (q[1] - p[1])) * (q[0] - p[0]));
      }
    }
    xs.sort((m, n) => m - n);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      if (xs[i + 1] - xs[i] < 1e-6) continue;
      const u0 = xs[i], u1 = xs[i + 1];
      out.push([u0 * c - v * s, u0 * s + v * c, u1 * c - v * s, u1 * s + v * c]);
    }
  }
  return out;
}

export function hatchSegments(rings, id, gap = 6) {
  const angles = ANGLES[id];
  if (!angles || !rings?.length) return [];
  const g = Math.max(1, Number(gap) || 6);
  return angles.flatMap((deg) => oneAngle(rings, deg, g));
}

export function hatchPath(rings, id, gap = 6) {
  const d = [];
  for (const [x0, y0, x1, y1] of hatchSegments(rings, id, gap)) d.push(['M', x0, y0], ['L', x1, y1]);
  return d;
}
