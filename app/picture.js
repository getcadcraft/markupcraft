/* SPDX-License-Identifier: Apache-2.0 */
/* i18n-ignore-file — sizes and limits read by the assistant program. */
/**
 * picture.js — the part of a sheet around a markup (MW.526). DOM-free: view.js draws it (BCF snapshots, assistants' pictures),
 * agents.js checks the arguments and describes it, bin/test-markupcraft.mjs tests the arithmetic.
 */
export const PICTURE = { sizeMin: 200, sizeMax: 2000, sizeDefault: 900, marginMax: 1000, maxCount: 20, maxBytes: 12 * 1024 * 1024, maxScale: 6 };

/** Clean the options an assistant gave: size = pixels on the long side, margin = points of sheet around the markup (default: a quarter of it, at least 36 pt). */
export function pictureOptions(o = {}) {
  const size = o.size === undefined || o.size === null ? PICTURE.sizeDefault : Number(o.size);
  if (!Number.isFinite(size) || size < PICTURE.sizeMin || size > PICTURE.sizeMax) throw new Error('size is pixels on the long side, ' + PICTURE.sizeMin + ' to ' + PICTURE.sizeMax + '.');
  let margin = null;
  if (o.margin !== undefined && o.margin !== null) {
    margin = Number(o.margin);
    if (!Number.isFinite(margin) || margin < 0 || margin > PICTURE.marginMax) throw new Error('margin is points of sheet around the markup, 0 to ' + PICTURE.marginMax + '.');
  }
  return { size: Math.round(size), margin, redline: o.redline !== false };
}

/**
 * The cut-out: `box` = [x0, y0, x1, y1] in the page's reading frame at scale 1 (top-left origin, points), `pw` × `ph` the page.
 * Returns the region in the same frame, the scale to draw it at, and the pixel size. `margin` null = max(36, quarter of the markup's long side).
 * The picture is never wider than `maxPx` on its long side, and the scale never goes past maxScale (a tiny markup is not blown up).
 */
export function pictureRegion(pw, ph, box, maxPx = PICTURE.sizeDefault, margin = null) {
  let x0 = Math.min(box[0], box[2]), y0 = Math.min(box[1], box[3]), w = Math.abs(box[2] - box[0]), h = Math.abs(box[3] - box[1]);
  const m = margin === null || margin === undefined ? Math.max(36, Math.max(w, h) * 0.25) : margin;
  x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m);
  w = Math.min(pw - x0, w + 2 * m); h = Math.min(ph - y0, h + 2 * m);
  w = Math.max(w, 1); h = Math.max(h, 1);
  const scale = Math.min(maxPx / Math.max(w, h), PICTURE.maxScale);
  return { x0, y0, w, h, scale, width: Math.max(1, Math.ceil(w * scale)), height: Math.max(1, Math.ceil(h * scale)) };
}

/** The region as fractions 0 to 1 of the sheet from its lower-left corner (the units markup_add takes): [x0, y0, x1, y1]. */
export function regionFractions(r, pw, ph) {
  const f = (v) => Math.round(v * 10000) / 10000;
  return [f(r.x0 / pw), f(1 - (r.y0 + r.h) / ph), f((r.x0 + r.w) / pw), f(1 - r.y0 / ph)];
}
