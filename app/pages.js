/* SPDX-License-Identifier: Apache-2.0 */
/**
 * pages.js — page operations on one PDF of the set (0.4 item K1): insert, delete, rotate, reorder and extract. No DOM.
 *
 * Each operation takes the file's bytes and returns new bytes; the original file on disk is never touched. The page
 * (markupcraft.js) first writes the file's markups into the bytes (pdf-write.js — the same marked-up copy Save makes),
 * runs the operation, then reopens the result (pdf-read.js), so markups, threads, scales and typed sheet names travel
 * with their pages as real annotations and page keys, and come back exactly as they were.
 *
 *   rotatePages(lib, bytes, indices, delta)        delta ±90/180 added to each page's /Rotate
 *   deletePages(lib, bytes, indices, {labels})     refuses to delete every page
 *   movePages(lib, bytes, indices, to, {labels})   the pages (kept in their order) moved so the first lands at `to`
 *                                                   (an index into the pages that are left)
 *   insertPages(lib, bytes, srcBytes, at, {indices, labels})  pages of another PDF (all, or `indices`) inserted before
 *                                                   page `at` → { bytes, count }
 *   insertBlank(lib, bytes, at, {size, labels, grid})  a blank page (default: the size and turn of the page before it;
 *                                                   grid {grid, metric} = a blank set's grid drawn on it, blank.js)
 *   extractPages(lib, bytes, indices)              a new PDF of those pages, in that order
 *   replacePages(lib, bytes, srcBytes, at, {indices, labels, keepMarkups, count, byPage})  FX.848: the run of `count` pages from `at` (default 1)
 *                                                   taken out and the chosen pages of another PDF (all, or `indices`) put in their
 *                                                   place (as many in as out: page for page; else the first old page's things go to the first new page) → { bytes, count, kept, sameFrame, freed }. The old pages' label, the bookmarks, links and named
 *                                                   destinations that pointed at the first old page now point at the first new page; the sheet name
 *                                                   and (same size) the scale go with it; `keepMarkups` carries the markup annotations over. `byPage` = {records, notes}
 *                                                   with the new page numbers (pdf-write.js writeByPage), in place of the ones `bytes` has.
 *   pageFrames(lib, bytes) / sameFrame(a, b)       each page's visible box, turn and unit (for "do the sizes match?")
 *   order*(n, …)                                   the same operations on page numbers only: new index → old index
 *                                                   (null = inserted), so the page can say what goes where
 *   parsePageList("1-3, 5", n)                     page numbers typed by a person → 0-based indices (or an error)
 *
 * pdf-lib copies a page with its annotations (copyPages), and removePage/insertPage keep the same page objects, so
 * nothing on a page is redrawn or lost. Page labels (/PageLabels, often the sheet numbers): pass `labels` (the old label
 * of each page, '' for none) and the operations write them again in the new order, one range per page; an inserted page
 * gets its page number. Without `labels` the old ranges are removed (they would name the wrong pages).
 */

import { t } from './i18n.js';
import { drawGrid } from './blank.js';
import { PRIVATE_TURN_KEY, writeByPage } from './pdf-write.js';

export const ROTATIONS = [90, 180, 270];

const norm = (deg) => ((Math.round(deg / 90) * 90) % 360 + 360) % 360;
const uniqSorted = (idx, n) => [...new Set(idx)].filter((i) => Number.isInteger(i) && i >= 0 && i < n).sort((a, b) => a - b);

async function load(lib, bytes) {
  try {
    return await lib.PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    if (/encrypt/i.test(String(e?.message || e))) throw new Error(t('save.err.encrypted'));
    throw e;
  }
}
const save = (doc) => doc.save({ useObjectStreams: false });
/** /PageLabels for the new page order (old index per page, null = inserted). */
function relabel(lib, doc, labels, order) {
  try { doc.catalog.delete(lib.PDFName.of('PageLabels')); } catch { /* no labels */ }
  if (!Array.isArray(labels) || !labels.some((l) => l)) return;
  const nums = [];
  order.forEach((old, i) => nums.push(i, doc.context.obj({ P: lib.PDFHexString.fromText(String((old === null ? '' : labels[old]) || i + 1)) })));
  doc.catalog.set(lib.PDFName.of('PageLabels'), doc.context.obj({ Nums: nums }));
}

/** Page order after an operation, as old indices (null = a page that was not there before). */
export function orderDelete(n, indices) {
  const del = new Set(uniqSorted(indices, n));
  return [...Array(n).keys()].filter((i) => !del.has(i));
}
export function orderMove(n, indices, to) {
  const mv = uniqSorted(indices, n);
  const rest = [...Array(n).keys()].filter((i) => !mv.includes(i));
  const at = Math.max(0, Math.min(rest.length, to));
  return [...rest.slice(0, at), ...mv, ...rest.slice(at)];
}
/** One run of `count` old pages from `at` replaced by `added` new ones: as many in as out, each takes the label of the page it replaces; else the first new page takes the first old page's label. */
export function orderReplace(n, at, count, added) {
  const a = Math.max(0, Math.min(n - 1, at)), c = Math.max(1, Math.min(n - a, count));
  const mid = added === c ? [...Array(c).keys()].map((k) => a + k) : [a, ...Array(Math.max(0, added - 1)).fill(null)];   // as many in as out: each new page takes its old page's place
  return [...[...Array(a).keys()], ...mid, ...[...Array(n - a - c).keys()].map((i) => i + a + c)];
}
export function orderInsert(n, at, count) {
  const a = Math.max(0, Math.min(n, at));
  return [...[...Array(a).keys()], ...Array(count).fill(null), ...[...Array(n - a).keys()].map((i) => i + a)];
}

export async function rotatePages(lib, bytes, indices, delta) {
  const doc = await load(lib, bytes);
  const n = doc.getPageCount();
  const idx = uniqSorted(indices, n);
  if (!idx.length) throw new Error(t('pages.err.none'));
  for (const i of idx) {
    const pg = doc.getPage(i), was = norm(pg.getRotation().angle || 0), key = lib.PDFName.of(PRIVATE_TURN_KEY);
    // the turn the page came with stays on it: its title block is read there (pdf-read.js), so the sheet keeps its name
    if (pg.node.get(key) === undefined) pg.node.set(key, lib.PDFNumber.of(was));
    pg.setRotation(lib.degrees(norm(was + delta)));
  }
  return save(doc);
}

export async function deletePages(lib, bytes, indices, { labels = null } = {}) {
  const doc = await load(lib, bytes);
  const n = doc.getPageCount();
  const idx = uniqSorted(indices, n);
  if (!idx.length) throw new Error(t('pages.err.none'));
  if (idx.length >= n) throw new Error(t('pages.err.all'));
  for (const i of [...idx].reverse()) doc.removePage(i);
  relabel(lib, doc, labels, orderDelete(n, idx));
  return save(doc);
}

export async function movePages(lib, bytes, indices, to, { labels = null } = {}) {
  const doc = await load(lib, bytes);
  const n = doc.getPageCount();
  const order = orderMove(n, indices, to);
  if (order.every((v, i) => v === i)) return bytes;
  const pages = doc.getPages();
  for (let i = n - 1; i >= 0; i--) doc.removePage(i);
  for (const i of order) doc.addPage(pages[i]);
  relabel(lib, doc, labels, order);
  return save(doc);
}

export async function insertPages(lib, bytes, srcBytes, at, { indices = null, labels = null } = {}) {
  const doc = await load(lib, bytes);
  const src = await load(lib, srcBytes);
  const idx = indices ? uniqSorted(indices, src.getPageCount()) : src.getPageIndices();
  if (!idx.length) throw new Error(t('pages.err.none'));
  const copies = await doc.copyPages(src, idx);
  const n = doc.getPageCount();
  const a = Math.max(0, Math.min(n, at));
  copies.forEach((p, k) => doc.insertPage(a + k, p));
  relabel(lib, doc, labels, orderInsert(n, a, copies.length));
  return { bytes: await save(doc), count: copies.length };
}

export async function insertBlank(lib, bytes, at, { size = null, labels = null, grid = null } = {}) {
  const doc = await load(lib, bytes);
  const n = doc.getPageCount();
  const a = Math.max(0, Math.min(n, at));
  const ref = n ? doc.getPage(Math.max(0, a - 1)) : null;
  const wh = size || (ref ? [ref.getWidth(), ref.getHeight()] : [612, 792]);
  const pg = doc.insertPage(a, wh);
  if (ref && !size) pg.setRotation(lib.degrees(norm(ref.getRotation().angle || 0)));
  if (grid) drawGrid(lib, doc, pg, grid.grid, !!grid.metric);   // a blank set's grid (blank.js), on the new page too
  relabel(lib, doc, labels, orderInsert(n, a, 1));
  return save(doc);
}

export async function extractPages(lib, bytes, indices) {
  const src = await load(lib, bytes);
  const idx = [...new Set(indices)].filter((i) => Number.isInteger(i) && i >= 0 && i < src.getPageCount());
  if (!idx.length) throw new Error(t('pages.err.none'));
  const doc = await lib.PDFDocument.create();
  const copies = await doc.copyPages(src, idx);
  for (const p of copies) doc.addPage(p);
  const title = src.getTitle();
  if (title) doc.setTitle(title);
  doc.setProducer('MarkupCraft');   // i18n-ignore (program name)
  return save(doc);
}

/**
 * "1-3, 5, 8-" as typed (1-based, n pages) → { indices } or { error }. An end left out is the file's first or last page;
 * `closed` refuses that, for pages about to be deleted: "2-" may be a range not typed to its end, "-1" may mean the last page.
 * A dash with spaces round it joins the two numbers beside it ("2 -4", "2 - 4" = "2-4"), unless one of them already belongs to another range.
 * With a space on one side only they must go up: "5 -3" stays page 5 and the first three, and "5 -1" may mean page 5 and the last page.
 */
export function parsePageList(text, n, { closed = false } = {}) {
  const s = String(text || '').trim().replace(/(^|[\s,;])(\d+)(\s*)([-–])(\s*)(\d+)(?=[\s,;]|$)/g,
    (as, sep, a, before, dash, after, b) => (!before === !after || +a < +b ? sep + a + dash + b : as));
  if (!s) return { error: t('pages.err.list_empty') };
  const out = [];
  for (const part of s.split(/[,;\s]+/).filter(Boolean)) {
    const m = /^(\d+)?\s*(?:(-|–)\s*(\d+)?)?$/.exec(part);
    if (!m || (!m[1] && !m[3])) return { error: t('pages.err.list_bad', { part }) };
    if (closed && m[2] && (!m[1] || !m[3])) return { error: t('pages.err.list_open', { part, n }) };
    const a = m[1] ? +m[1] : 1;
    const b = m[2] ? (m[3] ? +m[3] : n) : a;
    if (a < 1 || b < 1 || a > n || b > n) return { error: t('pages.err.list_range', { part, n }) };
    for (let i = Math.min(a, b); i <= Math.max(a, b); i++) out.push(i - 1);
  }
  return { indices: [...new Set(out)] };
}

/* ---- Replace pages (FX.848) ---- */

/** A page's visible box in points, its turn, and its UserUnit (what "the same size" means: markups sit in exactly these coordinates). */
export function frameOf(lib, page) {
  const b = page.getCropBox();
  const uu = page.node.lookupMaybe(lib.PDFName.of('UserUnit'), lib.PDFNumber);
  return { x: b.x, y: b.y, w: b.width, h: b.height, rot: norm(page.getRotation().angle || 0), uu: uu ? uu.asNumber() : 1 };
}
export async function pageFrames(lib, bytes) {
  const doc = await load(lib, bytes);
  return doc.getPages().map((p) => frameOf(lib, p));
}
export function sameFrame(a, b, tol = 0.5) {
  return !!a && !!b && a.rot === b.rot && Math.abs(a.uu - b.uu) < 1e-6 && ['x', 'y', 'w', 'h'].every((k) => Math.abs(a[k] - b[k]) <= tol);
}

/** Annotation kinds that are markups (they go with a page's markups); links, form fields and media belong to the old page's own content. */
const MARKUP_SUBTYPES = new Set(['Text', 'FreeText', 'Line', 'Square', 'Circle', 'Polygon', 'PolyLine', 'Highlight', 'Underline', 'Squiggly', 'StrikeOut', 'Stamp', 'Caret', 'Ink', 'FileAttachment']);

/** Every place that jumps to a page (outline, named destinations, link actions, open action) pointed at `oldRef` now points at `newRef`. Iterative: a long outline is a long chain. */
function retarget(lib, doc, oldRef, newRef) {
  const { PDFDict, PDFArray, PDFRef, PDFName } = lib;
  const ctx = doc.context, N = (s) => PDFName.of(s);
  const same = (r) => r instanceof PDFRef && r.objectNumber === oldRef.objectNumber && r.generationNumber === oldRef.generationNumber;
  const seen = new Set(), todo = [];
  let n = 0;
  const push = (v) => {
    if (v instanceof PDFRef) {
      if (seen.has(v.objectNumber)) return;
      seen.add(v.objectNumber);
      const o = ctx.lookup(v);
      if (o instanceof PDFDict && o.get(N('Type')) === N('Page')) return;   // never climb into a page (an annotation's /P, a structure /Pg)
      if (o instanceof PDFDict || o instanceof PDFArray) todo.push(o);   // streams carry no jumps
    } else if (v instanceof PDFDict || v instanceof PDFArray) todo.push(v);
  };
  for (const k of ['Outlines', 'Names', 'Dests', 'OpenAction', 'AA']) { const v = doc.catalog.get(N(k)); if (v) push(v); }
  for (const p of doc.getPages()) { const a = p.node.get(N('Annots')); if (a) push(a); const aa = p.node.get(N('AA')); if (aa) push(aa); }
  while (todo.length) {
    const v = todo.pop();
    if (v instanceof PDFArray) {
      if (v.size() >= 2 && same(v.get(0))) { v.set(0, newRef); n++; continue; }
      for (let i = 0; i < v.size(); i++) push(v.get(i));
    } else {
      for (const [k, val] of v.entries()) { const name = k.asString(); if (name === '/Parent' || name === '/P') continue; push(val); }
    }
  }
  return n;
}

/** Objects nothing reaches any more (the replaced pages' content) are let go, so a revised sheet does not make the file grow. → how many. */
function dropUnreachable(lib, doc) {
  const { PDFDict, PDFArray, PDFRef, PDFStream } = lib;
  const ctx = doc.context, seen = new Set(), todo = [];
  const push = (v) => {
    if (v instanceof PDFRef) { if (!seen.has(v.objectNumber)) { seen.add(v.objectNumber); const o = ctx.lookup(v); if (o) todo.push(o); } }
    else if (v instanceof PDFDict || v instanceof PDFArray || v instanceof PDFStream) todo.push(v);
  };
  for (const v of Object.values(ctx.trailerInfo || {})) if (v) push(v);
  while (todo.length) {
    const v = todo.pop();
    if (v instanceof PDFArray) for (let i = 0; i < v.size(); i++) push(v.get(i));
    else if (v instanceof PDFStream) for (const [, val] of v.dict.entries()) push(val);
    else if (v instanceof PDFDict) for (const [, val] of v.entries()) push(val);
  }
  const gone = [...ctx.enumerateIndirectObjects()].map(([ref]) => ref).filter((ref) => !seen.has(ref.objectNumber));
  for (const ref of gone) ctx.delete(ref);
  return gone.length;
}

export async function replacePages(lib, bytes, srcBytes, at, { indices = null, labels = null, keepMarkups = false, count = 1, byPage = null } = {}) {
  const { PDFName, PDFDict, PDFArray, PDFRef } = lib;
  const N = (s) => PDFName.of(s);
  const doc = await load(lib, bytes);
  const src = await load(lib, srcBytes);
  const n = doc.getPageCount();
  if (!Number.isInteger(at) || at < 0 || at >= n) throw new Error(t('pages.err.none'));
  const run = Math.max(1, Math.min(n - at, Math.floor(count) || 1));
  const idx = indices ? uniqSorted(indices, src.getPageCount()) : src.getPageIndices();
  if (!idx.length) throw new Error(t('pages.err.none'));
  const copies = await doc.copyPages(src, idx);
  const olds = doc.getPages().slice(at, at + run);
  // which old page each new page stands for: one for one when the counts are the same, else the first for the first
  const pairs = copies.length === run ? olds.map((_, k) => [k, k]) : [[0, 0]];
  const match = pairs.map(([o, w]) => sameFrame(frameOf(lib, olds[o]), frameOf(lib, copies[w])));
  // the new pages in, before the old ones (so the pages around stay where they are), then the old ones out
  copies.forEach((p, k) => doc.insertPage(at + k, p));
  const dictOf = (it) => (it instanceof PDFRef ? doc.context.lookupMaybe(it, PDFDict) : it instanceof PDFDict ? it : null);
  const refKeyOf = (it) => (it instanceof PDFRef ? it.objectNumber + ' ' + it.generationNumber : null);
  let kept = 0;
  pairs.forEach(([o, w], pi) => {
    const first = olds[o], head = copies[w];
    // what stays with the sheet: the typed sheet name, the scale (same size only), and the markups when asked
    const sheet = first.node.get(N('MarkupCraftSheet'));
    if (sheet) head.node.set(N('MarkupCraftSheet'), sheet);
    if (match[pi]) for (const k of ['VP', 'MarkupCraftCal']) { const v = first.node.get(N(k)); if (v) head.node.set(N(k), v); }
    if (keepMarkups) {
      const old = first.node.lookupMaybe(N('Annots'), PDFArray);
      if (!old) return;
      const take = [], taken = new Set();
      for (let i = 0; i < old.size(); i++) {
        const it = old.get(i), d = dictOf(it);
        if (!d) continue;
        const sub = d.get(N('Subtype'));
        const ours = d.get(N('MarkupCraftLink')) !== undefined;
        if ((sub && MARKUP_SUBTYPES.has(sub.asString().slice(1))) || (sub === N('Link') && ours)) { take.push(it); const k = refKeyOf(it); if (k) taken.add(k); }
      }
      for (let i = 0; i < old.size(); i++) {   // a pop-up goes with the markup it belongs to
        const it = old.get(i), d = dictOf(it);
        if (!d || d.get(N('Subtype')) !== N('Popup')) continue;
        const par = d.get(N('Parent'));
        if (par instanceof PDFRef && taken.has(par.objectNumber + ' ' + par.generationNumber)) take.push(it);
      }
      if (!take.length) return;
      let list = head.node.lookupMaybe(N('Annots'), PDFArray);
      if (!list) { list = doc.context.obj([]); head.node.set(N('Annots'), list); }
      for (const it of take) {
        const d = dictOf(it);
        if (d.get(N('P')) !== undefined) d.set(N('P'), head.ref);
        list.push(it);
      }
      kept += take.length;
    }
  });
  for (const [o, w] of pairs) retarget(lib, doc, olds[o].ref, copies[w].ref);
  for (let k = run - 1; k >= 0; k--) doc.removePage(at + copies.length + k);
  relabel(lib, doc, labels, orderReplace(n, at, run, copies.length));
  if (byPage) writeByPage(lib, doc, byPage);
  const freed = dropUnreachable(lib, doc);
  return { bytes: await save(doc), count: copies.length, kept, sameFrame: match.every(Boolean), freed };
}
