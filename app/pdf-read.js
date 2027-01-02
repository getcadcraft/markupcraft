/* SPDX-License-Identifier: Apache-2.0 */
/**
 * pdf-read.js — open a PDF of the plan set with pdf.js and read its existing annotations back. No DOM.
 *
 * `openPdf(env, bytes, { fileId, name })` → a file record:
 *   { id, name, size, bytes (the original, untouched), doc (pdf.js document used for drawing),
 *     pages: [{ index, key, label, sheetNo, title, view, rotate, width, height, userUnit, annotMode }], hasForm (fillable fields: form-ui.js),
 *     markups (editable, from annotations), calibrations {sheetKey: cal}, removeRefs (ids to drop on save), layers (K3),
 *     notes: [...] }
 * env = { pdfjs, pdfLib, docOptions } — the libraries are passed in (the page uses the vendored builds,
 * the Node test the same versions).
 *
 * Annotations come from pdf.js `getAnnotations`. When a page has any we can edit, pdf-lib reads the
 * keys pdf.js does not hand out (/NM, /Subj, /IC, /L in drawing order, /Vertices, /InkList, /CL, /BE, /IT
 * and our private /MarkupCraft JSON). Ours reopen exactly; plain standard ones (Square, Circle, Line,
 * PolyLine, Polygon, Ink, FreeText, Text) become editable markups; everything else stays as it is and
 * is drawn by pdf.js (read-only). So the editable ones are not drawn twice, a page holding both kinds
 * is drawn from a copy without the editable ones; a page with only editable ones is drawn with
 * annotations off. PDF text is untrusted: it only ever reaches the page as text nodes.
 * Replies (Text with /IRT, also replies to replies and other programs' replies on read-only annotations)
 * become each markup's thread and are rewritten on save; review states set the status.
 * Grouped annotations (/IRT with /RT /Group, from any program) are markups of their own, grouped (groups.js).
 * Sheet names: typed by hand (/MarkupCraftSheet) > page label > title block (titleblock.js, from
 * getTextContent) > "<file> — page n".
 */

import { makeMarkup, geometryOk, cleanReply, statusText, STATUSES, TYPES } from './model.js';
import { joinPdfGroups } from './groups.js';
import { t } from './i18n.js';
import { validCalibration } from './units.js';
import { unpackRecords } from './records.js';
import { NOTES_KEY, cleanNotesName, PRIVATE_KEY, PRIVATE_CAL_KEY, PRIVATE_SHEET_KEY, PRIVATE_TURN_KEY, PRIVATE_LAYERS_KEY, PRIVATE_RECORDS_KEY, PRIVATE_SHELL_KEY, PRIVATE_COLUMNS_KEY, PRIVATE_PHOTO_KEY, refKey } from './pdf-write.js';
import { readTitleBlock, readTurnedTitleBlock } from './titleblock.js';
import { cleanImage } from './imagestamp.js';
import { cleanHoles } from './holes.js';
import { cleanHatch, cleanHatchGap } from './hatch.js';
import { readOutline } from './bookmarks.js';
import { BLANK_KEY, blankInfo } from './blank.js';
import { freeTextLook, apTextLook } from './freetext.js';
import { pageScale, mayHaveViewports } from './page-scale.js';
export { calFromMeasure } from './page-scale.js';

/** A /Subj that is a language key ("subject.note": a file made while that key was missing from the catalog) reads as its words (FX.1178). */
const rawSubject = (v) => {
  if (typeof v !== 'string') return '';
  const m = /^subject\.([a-z]+)$/.exec(v.trim());
  return m && TYPES[m[1]] && m[1] !== 'foreign' ? TYPES[m[1]].subject : v;
};

export const EDITABLE_SUBTYPES = new Set(['Square', 'Circle', 'Line', 'PolyLine', 'Polygon', 'Ink', 'FreeText', 'Text', 'Stamp']);
const IGNORED_SUBTYPES = new Set(['Popup', 'Link', 'Widget']);

/**
 * A sheet's number, name and display title. Order: typed by hand (`manual`), then the page label
 * ("A-101" is a sheet number; "1", "xii" are only page numbers; "Floor plan" is a name), then the title
 * block read from the page's text (`tb`), then "<file> — page n".
 * Returns { label, sheetNo, name, title, from: 'manual' | 'label' | 'title block' | 'file' }.
 */
export function sheetInfo(label, fileName, index, tb = null, manual = null) {
  const lab = typeof label === 'string' ? label.trim() : '';
  const base = String(fileName || t('file.untitled')).replace(/\.pdf$/i, '');
  const isNumber = /^\d+$/.test(lab) || /^[ivxlcdm]+$/i.test(lab);
  const labNo = lab && !isNumber && /[A-Za-z]/.test(lab) && /\d/.test(lab) && lab.length <= 24 ? lab : '';
  const labName = lab && !isNumber && !labNo ? lab : '';
  const sheetNo = (manual?.number || '').trim() || labNo || tb?.number || '';
  const name = (manual?.title || '').trim() || labName || tb?.title || '';
  const from = manual && (manual.number || manual.title) ? 'manual' : labNo || labName ? 'label' : tb && (tb.number || tb.title) ? 'title block' : 'file';   // i18n-ignore (ids; the UI words are sheet.from.*)
  const title = sheetNo && name ? t('sheet.title', { number: sheetNo, name }) : sheetNo || name ? sheetNo || name : t('sheet.title.page', { file: base, n: index + 1 });
  return { label: lab, sheetNo, name, title, from };
}

/** pdf.js color (0–255 triple) → '#rrggbb' (fallback when missing). */
export function hexColor(c, fallback = '#d0021b') {
  if (!c || c.length < 3) return fallback;
  return '#' + [c[0], c[1], c[2]].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}
const hex01 = (arr) => (Array.isArray(arr) && arr.length >= 3 ? hexColor(arr.map((v) => v * 255)) : null);

/** "D:20261010123000Z" / "D:20261010123000-05'00'" → ISO (or ''). */
export function pdfDate(s) {
  const m = /^(?:D:)?(\d{4})(\d{2})?(\d{2})?(\d{2})?(\d{2})?(\d{2})?([Zz+-])?(\d{2})?'?(\d{2})?'?/.exec(String(s || ''));
  if (!m) return '';
  const [, y, mo = '01', d = '01', h = '00', mi = '00', se = '00', z, oh = '00', om = '00'] = m;
  let t = Date.UTC(+y, +mo - 1, +d, +h, +mi, +se);
  if (z === '+' || z === '-') t -= (z === '+' ? 1 : -1) * ((+oh) * 60 + (+om)) * 60000;
  const dt = new Date(t);
  return Number.isNaN(+dt) ? '' : dt.toISOString().replace(/\.\d+Z$/, 'Z');
}

const pairs = (flat) => {
  const out = [];
  for (let i = 0; i + 1 < (flat?.length || 0); i += 2) out.push([+flat[i], +flat[i + 1]]);
  return out;
};
const str = (o) => (o && typeof o === 'object' && 'str' in o ? o.str : typeof o === 'string' ? o : '') || '';

/**
 * A text too long for pdf-lib's decodeText, which hands all of it to one call and throws (past some 125 000 characters, in some
 * browsers fewer). What we keep in a markup gets that long with many cut-outs or corners. Read when it is UTF-16, as we write it; else ''.
 */
function longText(obj) {
  try { const b = obj.asBytes(); return b[0] === 0xfe && b[1] === 0xff ? new TextDecoder('utf-16be').decode(b) : ''; } catch { return ''; }
}

/** Values of a pdf-lib object as plain JS (numbers, strings, arrays, {dicts}); names become strings. */
export function plain(lib, obj, depth = 0) {
  const { PDFNumber, PDFName, PDFString, PDFHexString, PDFArray, PDFDict, PDFBool, PDFRef } = lib;
  if (obj === undefined || obj === null || depth > 4) return null;
  if (obj instanceof PDFNumber) return obj.asNumber();
  if (obj instanceof PDFName) return obj.decodeText ? obj.decodeText() : obj.asString().replace(/^\//, '');
  if (obj instanceof PDFString || obj instanceof PDFHexString) { try { return obj.decodeText(); } catch { return longText(obj); } }
  if (obj instanceof PDFBool) return obj.asBoolean();
  if (obj instanceof PDFArray) return obj.asArray().map((v) => plain(lib, v, depth + 1));
  if (obj instanceof PDFRef) return { ref: refKey(obj.objectNumber, obj.generationNumber) };
  if (obj instanceof PDFDict) {
    const out = {};
    for (const [k, v] of obj.entries()) out[k.decodeText ? k.decodeText() : k.asString().slice(1)] = plain(lib, v, depth + 1);
    return out;
  }
  return null;
}

/** The keys we need from an annotation dictionary (pdf-lib), as plain JS. */
export function extrasOf(lib, ctx, id) {
  const m = /^(\d+)R(\d*)$/.exec(String(id || ''));
  if (!m) return {};
  const dict = ctx.lookupMaybe(lib.PDFRef.of(+m[1], +(m[2] || 0)), lib.PDFDict);
  if (!dict) return {};
  const out = {};
  // a grouped annotation's own words, color and dates: pdf.js hands out the first member's in their place
  const own = plain(lib, dict.get(lib.PDFName.of('RT'))) === 'Group' ? ['T', 'Contents', 'C', 'M', 'CreationDate'] : [];
  for (const k of [PRIVATE_PHOTO_KEY, 'NM', 'Subj', 'IC', 'CA', 'BE', 'IT', 'CL', 'RD', 'L', 'LE', 'Vertices', 'InkList', 'Name', 'DA', PRIVATE_KEY, ...own]) {
    const v = dict.get(lib.PDFName.of(k));
    if (v !== undefined) out[k] = plain(lib, ctx.lookup(v));
  }
  // a text box's look (0.7.1 71.4): its default style, rich text and what its appearance stream draws
  if (plain(lib, dict.get(lib.PDFName.of('Subtype'))) === 'FreeText') {
    for (const k of ['DS', 'RC']) { const v = dict.get(lib.PDFName.of(k)); if (v !== undefined) out[k] = plain(lib, ctx.lookup(v)); }
    try { out.APText = apLook(lib, ctx, dict); } catch { out.APText = null; }
  }
  return out;
}

/** The text colour and size an annotation's normal appearance shows (freetext.js apTextLook), or null. */
function apLook(lib, ctx, dict) {
  const ap = ctx.lookupMaybe(dict.get(lib.PDFName.of('AP')), lib.PDFDict);
  let n = ap ? ctx.lookup(ap.get(lib.PDFName.of('N'))) : null;
  if (n instanceof lib.PDFDict && !(n instanceof lib.PDFRawStream)) {
    // appearance states: the one /AS names
    const as = dict.get(lib.PDFName.of('AS'));
    n = as ? ctx.lookup(n.get(as)) : null;
  }
  const form = (s) => {
    if (!(s instanceof lib.PDFRawStream)) return null;
    const bytes = lib.decodePDFRawStream(s).decode();
    const res = ctx.lookupMaybe(s.dict.get(lib.PDFName.of('Resources')), lib.PDFDict);
    const xo = res ? ctx.lookupMaybe(res.get(lib.PDFName.of('XObject')), lib.PDFDict) : null;
    return { bytes, xobject: (name) => (xo ? form(ctx.lookup(xo.get(lib.PDFName.of(name)))) : null) };
  };
  const f = form(n);
  return f ? apTextLook(f.bytes, f.xobject) : null;
}

/** What a note's private JSON still says when fromPrivate turns the rest down (another program moved it): { id, bcfGuid }, each perhaps undefined. Untrusted: makeMarkup checks bcfGuid. */
function noteIdentity(json) {
  try {
    const d = JSON.parse(json);
    if (d?.v !== 1) return {};
    return { id: typeof d.id === 'string' && /^[A-Za-z0-9._-]{1,80}$/.test(d.id) ? d.id : undefined, bcfGuid: d.bcfGuid };
  } catch { return {}; }
}

/** Restore one of our own markups from its private JSON; null when the JSON is not usable. */
export function fromPrivate(json, a, sheet) {
  let d;
  try { d = JSON.parse(json); } catch { return null; }
  if (!d || typeof d !== 'object' || d.v !== 1 || typeof d.type !== 'string' || !TYPES[d.type] || d.type === 'foreign') return null;
  const okPts = (p) => Array.isArray(p) && p.every((q) => Array.isArray(q) && q.length === 2 && q.every(Number.isFinite));
  const okRect = (r) => Array.isArray(r) && r.length === 4 && r.every(Number.isFinite);
  if (d.pts !== null && d.pts !== undefined && !okPts(d.pts)) return null;
  if (d.rect !== null && d.rect !== undefined && !okRect(d.rect)) return null;
  // moved or resized by another program since we saved it? Then trust the annotation's geometry instead.
  if (okRect(d.ar) && a?.rect && d.ar.some((v, i) => Math.abs(v - a.rect[i]) > 0.75)) return null;
  const style = d.style && typeof d.style === 'object' ? d.style : {};
  const clean = {
    color: /^#[0-9a-f]{6}$/i.test(style.color) ? style.color : undefined,
    fill: style.fill === null || /^#[0-9a-f]{6}$/i.test(style.fill) ? style.fill : undefined,
    width: Number.isFinite(style.width) ? Math.max(0, Math.min(200, style.width)) : undefined,
    fillOpacity: Number.isFinite(style.fillOpacity) ? Math.max(0, Math.min(1, style.fillOpacity)) : undefined,
    opacity: Number.isFinite(style.opacity) ? Math.max(0.05, Math.min(1, style.opacity)) : undefined,
    fontSize: Number.isFinite(style.fontSize) ? Math.max(2, Math.min(300, style.fontSize)) : undefined,
    textColor: /^#[0-9a-f]{6}$/i.test(style.textColor) ? style.textColor : undefined,
    bold: style.bold === true ? true : undefined,
    italic: style.italic === true ? true : undefined,
    face: style.face === 'times' || style.face === 'courier' ? style.face : undefined,   // FX.960: optional, anything else is cleaned away (Helvetica)
    labelBack: style.labelBack === false ? false : undefined,
    hatch: cleanHatch(style.hatch), hatchGap: cleanHatch(style.hatch) ? cleanHatchGap(style.hatchGap) : undefined,   // WB.1
  };
  for (const k of Object.keys(clean)) if (clean[k] === undefined) delete clean[k];
  const mk = makeMarkup({
    id: typeof d.id === 'string' && /^[A-Za-z0-9._-]{1,80}$/.test(d.id) ? d.id : undefined,
    sheet, type: d.type, pts: d.pts || null, rect: d.rect || null, rot: [0, 90, 180, 270].includes(d.rot) ? d.rot : 0,
    bcfGuid: d.bcfGuid,
    style: clean, text: String(d.text ?? ''), label: String(d.label ?? ''), subject: rawSubject(String(d.subject ?? '')), comment: String(d.comment ?? ''),
    author: String(d.author ?? ''), created: String(d.created || ''), modified: String(d.modified || ''),
    group: d.group, status: d.status, punch: d.punch && typeof d.punch === 'object' ? d.punch : null, layer: typeof d.layer === 'string' ? d.layer : '', img: d.type === 'image' ? cleanImage(d.img) : '', link: typeof d.link === 'string' ? d.link : '', linkView: d.linkView, legend: d.legend, fields: d.fields, holes: d.type === 'area' ? cleanHoles(d.holes) : undefined, xd: d.xd, task: d.task, voice: d.voice, decision: d.decision, flat: d.flat === true, dim: d.dim, fileValue: d.fileValue, turned: d.turned,
  });
  return geometryOk(mk) ? mk : null;
}

/**
 * Whether a lone CR ends a line in a dimension's text: on one of ours, unless the value we stored holds one itself. Another
 * program's own line is split as it always was.
 */
function crEnds(json) {
  try { return !String(JSON.parse(json).text ?? '').includes('\r'); } catch { return false; }
}

/**
 * A dimension line another program has since moved. From our private JSON and `rows`, the lines of its text now: what was
 * typed ('' = it was measured) and how many rows that was, when the first is still what this app wrote there, or is empty.
 * null when it is not (another program's words, which stay) or when that cannot be told (not ours, unreadable, words that
 * came with a file and are stale).
 */
function keptText(json, rows) {
  let d;
  try { d = JSON.parse(json); } catch { return null; }
  if (!d || d.v !== 1 || d.type !== 'measure') return null;
  const v = String(d.text ?? '');
  if (v && v === d.fileValue) return null;
  // a file saved before `line1` was kept: only a typed value can be recognised, written there alone
  const typed = v.split('\n').map((x) => x.trim()).filter(Boolean);
  // the released app wrote a value typed on several lines as it was: all of those rows are the value, none a comment
  const lines = v.trim().split('\n');
  if (typeof d.line1 !== 'string' && lines.length > 1 && lines.every((x, i) => rows[i]?.trim() === x.trim())) return { value: v, count: lines.length };
  const ours = typeof d.line1 === 'string' ? [d.line1] : typed.length ? [typed[0], t('value.typed', { v: typed.join(' ') })] : [];
  const first = (rows[0] || '').trim();
  return !first || ours.some((x) => x.trim() === first) ? { value: v, count: 1 } : null;
}

/** One note read from a file or a sealed payload (untrusted) → a markup of that scope, with its thread; null when it is not usable (0.9 NOTES.1). */
export function noteFromData(d, sheet, scope) {
  if (!d || typeof d !== 'object') return null;
  const m = fromPrivate(JSON.stringify({ ...d, v: 1, ar: undefined }), null, sheet);
  if (!m) return null;
  m.scope = scope;
  m.replies = Array.isArray(d.replies) ? d.replies.map(cleanReply).filter(Boolean) : [];
  return m;
}
/** The file's notes stream (pdf-write.js NOTES_KEY) → { notes: [data], sealed: [blob], uid, copy, from }. Anything unreadable reads as none. */
function readNotesStream(lib, ldoc) {
  try {
    const st = ldoc.context.lookup(ldoc.catalog.get(lib.PDFName.of(NOTES_KEY)));
    if (!st || !lib.decodePDFRawStream) return { notes: [], sealed: [], ...cleanNotesName() };
    const v = JSON.parse(new TextDecoder().decode(lib.decodePDFRawStream(st).decode()));
    return { notes: Array.isArray(v?.notes) ? v.notes.slice(0, 5000) : [], sealed: Array.isArray(v?.sealed) ? v.sealed.slice(0, 200) : [], ...cleanNotesName(v) };
  } catch { return { notes: [], sealed: [], ...cleanNotesName() }; }
}

/**
 * One pdf.js annotation (+ the pdf-lib extras) → { markup } (editable), { foreign } (read-only, drawn by
 * pdf.js), { reply } (a review state for another annotation) or null (links, pop-ups, form fields).
 */
export function annotToMarkup(a, x, sheet, rot = 0) {
  const sub = a.subtype;
  if (!sub || IGNORED_SUBTYPES.has(sub)) return null;
  if (sub === 'FileAttachment' && x[PRIVATE_PHOTO_KEY] !== undefined) return null;   // our photo attachment: the photo travels on its reply
  const grouped = !!a.inReplyTo && a.replyType === 'Group';
  if (grouped) {
    const mine = (k, as) => (typeof x[k] === 'string' ? { [as]: { str: x[k] } } : {});
    a = { ...a, ...mine('T', 'titleObj'), ...mine('Contents', 'contentsObj'), ...(x.M ? { modificationDate: x.M } : {}), ...(x.CreationDate ? { creationDate: x.CreationDate } : {}),
      ...(Array.isArray(x.C) && x.C.length === 3 ? { color: x.C.map((v) => v * 255) } : {}) };
  }
  if (a.inReplyTo && sub === 'Text' && !grouped) {
    if (a.replyType && a.replyType !== 'R') return null;
    return { reply: {
      ref: a.id, to: a.inReplyTo, nm: typeof x.NM === 'string' ? x.NM : '', model: String(a.stateModel || ''), state: String(a.state || ''),
      author: str(a.titleObj), text: str(a.contentsObj), date: pdfDate(a.modificationDate) || pdfDate(a.creationDate),
      photo: typeof x[PRIVATE_PHOTO_KEY] === 'string' ? x[PRIVATE_PHOTO_KEY] : '',
    } };
  }
  const base = {
    sheet, rot,
    author: str(a.titleObj), comment: str(a.contentsObj), subject: rawSubject(x.Subj),
    created: pdfDate(a.creationDate) || pdfDate(a.modificationDate), modified: pdfDate(a.modificationDate),
    src: { ref: a.id, subtype: sub },
  };
  if (EDITABLE_SUBTYPES.has(sub) && typeof x[PRIVATE_KEY] === 'string') {
    const m = fromPrivate(x[PRIVATE_KEY], a, sheet);
    if (m) { m.src = base.src; m.fromPrivate = true; return { markup: m }; }
  }
  const hidden = (a.annotationFlags & 2) !== 0;
  const color = hexColor(a.color);
  const width = Number.isFinite(a.borderStyle?.width) ? a.borderStyle.width : 1;
  const opacity = Number.isFinite(x.CA) ? Math.max(0.05, Math.min(1, x.CA)) : 1;
  const fill = hex01(x.IC);
  const style = { color, width, opacity, fill, fillOpacity: fill ? 1 : 0.25 };
  const cloudy = x.BE && x.BE.S === 'C';
  const foreign = () => ({ foreign: makeMarkup({ ...base, type: 'foreign', rect: a.rect, locked: true, subject: base.subject || sub, style: { color } }) });
  if (hidden) return null;
  switch (sub) {
    case 'Square': case 'Circle': {
      const rd = Array.isArray(x.RD) && x.RD.length === 4 ? x.RD : [0, 0, 0, 0];
      const r = a.rect;
      // RD is [left top right bottom] from /Rect to the shape's edge; the border is painted inside that edge
      const rect = [r[0] + rd[0] + width / 2, r[1] + rd[3] + width / 2, r[2] - rd[2] - width / 2, r[3] - rd[1] - width / 2];
      if (rect[2] <= rect[0] || rect[3] <= rect[1]) return foreign();
      const type = sub === 'Circle' ? 'ellipse' : cloudy ? 'cloudrect' : 'rect';
      if (cloudy) { const inset = Math.max(4, width * 6 + 8) * 0.5; rect[0] += inset; rect[1] += inset; rect[2] -= inset; rect[3] -= inset; }
      return { markup: makeMarkup({ ...base, type, rect, style }) };
    }
    case 'Line': {
      const L = Array.isArray(x.L) && x.L.length === 4 ? x.L : a.lineCoordinates;
      if (!L || L.length !== 4) return foreign();
      const le = Array.isArray(x.LE) ? x.LE.map(String) : [];
      const isDim = x.IT === 'LineDimension';
      const arrowEnd = /Arrow/.test(le[1] || '');
      const arrowStart = /Arrow/.test(le[0] || '');
      let pts = [[L[0], L[1]], [L[2], L[3]]];
      if (arrowStart && !arrowEnd) pts = [pts[1], pts[0]];
      const type = isDim ? 'measure' : arrowEnd || arrowStart ? 'arrow' : 'line';
      // our own moved dimension keeps what was typed, not what we wrote in Contents (that may be the old measured value, or the typed one with its words)
      const rows = isDim ? str(a.contentsObj).split(crEnds(x[PRIVATE_KEY]) ? /\r\n|\r|\n/ : /\r?\n/) : [];
      const said = rows[0] || '';
      const kept = isDim ? keptText(x[PRIVATE_KEY], rows) : null;
      return { markup: makeMarkup({ ...base, type, pts, style: { ...style, fill: null }, text: kept?.value ?? said, fileValue: kept ? undefined : said, comment: isDim ? rows.slice(kept?.count ?? 1).join('\n') : base.comment }) };
    }
    case 'PolyLine': case 'Polygon': {
      const pts = pairs(Array.isArray(x.Vertices) ? x.Vertices : a.vertices ? Array.from(a.vertices) : []);
      if (pts.length < 2) return foreign();
      const type = sub === 'PolyLine' ? 'polyline' : x.IT === 'PolygonDimension' && pts.length >= 3 ? 'area' : cloudy ? 'cloud' : 'polygon';
      return { markup: makeMarkup({ ...base, type, pts, style: sub === 'PolyLine' ? { ...style, fill: null } : style }) };
    }
    case 'Ink': {
      const lists = Array.isArray(x.InkList) ? x.InkList : (a.inkLists || []).map((l) => Array.from(l));
      const strokes = lists.map(pairs).filter((p) => p.length);
      if (!strokes.length) return foreign();
      if (x.IT === 'CountMarks') {
        // a count group: each ring's center is a mark
        const marks = strokes.map((ring0) => {
          const ring = ring0.length > 2 && Math.hypot(ring0[0][0] - ring0.at(-1)[0], ring0[0][1] - ring0.at(-1)[1]) < 1e-6 ? ring0.slice(0, -1) : ring0;
          return [ring.reduce((t, p) => t + p[0], 0) / ring.length, ring.reduce((t, p) => t + p[1], 0) / ring.length];
        });
        const lab = /^(.*):\s*\d+\s*$/.exec(str(a.contentsObj).split('\n')[0] || '');
        return { markup: makeMarkup({ ...base, type: 'count', pts: marks, label: lab ? lab[1] : t('count.default'), comment: str(a.contentsObj).split('\n').slice(1).join('\n'), style: { color, width } }) };
      }
      const hl = x.IT === 'InkHighlight' || opacity < 0.7 && width >= 6;
      // one markup per stroke: a multi-stroke ink annotation becomes several pen markups
      return { markups: strokes.map((pts, i) => makeMarkup({ ...base, src: i ? null : base.src, type: hl ? 'highlight' : 'pen', pts, style: { ...style, fill: null } })) };
    }
    case 'FreeText': {
      const r = a.rect;
      const rd = Array.isArray(x.RD) && x.RD.length === 4 ? x.RD : [0, 0, 0, 0];
      const rect = [r[0] + rd[0], r[1] + rd[3], r[2] - rd[2], r[3] - rd[1]];
      if (rect[2] - rect[0] < 1 || rect[3] - rect[1] < 1) return foreign();
      // the text's own colour and size (freetext.js): /C is the box's border (or fill), never the text — a pale border
      // used to give pale text, barely visible on white paper (71.4)
      const look = freeTextLook({ ap: x.APText, rc: x.RC, ds: x.DS, da: x.DA });
      const w = x.IT === 'FreeTextCallout' ? Math.max(0.5, width) : width;
      const s = { ...style, fontSize: look.size, width: w, color: a.color && w > 0 ? color : look.color };
      if (s.color !== look.color) s.textColor = look.color;
      if (look.bold) s.bold = true;
      if (look.italic) s.italic = true;
      if (look.face && look.face !== 'helv') s.face = look.face;   // a file from another program keeps its Times or Courier (FX.960)
      const text = str(a.contentsObj);
      if (x.IT === 'FreeTextCallout' && Array.isArray(x.CL) && x.CL.length >= 4) {
        const cl = pairs(x.CL);
        return { markup: makeMarkup({ ...base, type: 'callout', rect, pts: cl.length >= 3 ? [cl[0], cl[1]] : [cl[0]], text, comment: '', style: s }) };
      }
      return { markup: makeMarkup({ ...base, type: 'text', rect, text, comment: '', style: s }) };
    }
    case 'Text': {
      const r = a.rect;
      // a note of ours that another program moved still knows the BCF topic it was imported as; openPdf gives it its id back
      const own = noteIdentity(x[PRIVATE_KEY]);
      const markup = makeMarkup({ ...base, type: 'note', pts: [[r[0], r[3]]], style: { color: color === '#000000' ? '#f2c230' : color }, bcfGuid: own.bcfGuid });
      markup.ownId = own.id;
      return { markup };
    }
    case 'Stamp':
    default:
      return foreign();
  }
}

/**
 * Open one PDF. Returns the file record described at the top. Throws a plain-language Error when the
 * file cannot be read.
 */
export async function openPdf(env, bytes, { fileId, name, onProgress, readText = true } = {}) {
  const { pdfjs } = env;
  const src = (data) => ({ data, isEvalSupported: false, enableScripting: false, ...(env.docOptions || {}) });
  let doc;
  try {
    doc = await pdfjs.getDocument(src(bytes.slice())).promise;
  } catch (e) {
    if (e?.name === 'PasswordException') throw new Error(t('open.err.password', { file: name }));
    throw new Error(t('open.err.read', { file: name, error: e?.message || t('open.err.unknown') }));
  }
  const labels = await doc.getPageLabels().catch(() => null);
  const meta = await doc.getMetadata().catch(() => null);
  // pdf.js 6 hands custom Info keys over as a Map (older builds: a plain object)
  const custom = meta?.info?.Custom;
  const ours = !!(custom instanceof Map ? custom.get(PRIVATE_KEY) : custom?.[PRIVATE_KEY]);
  // the set's markup layers as saved (0.4 K3): [{name, hidden, locked}] — untrusted, cleaned by Store.load
  let layers = [];
  let columns = [];
  try { const raw = custom instanceof Map ? custom.get(PRIVATE_COLUMNS_KEY) : custom?.[PRIVATE_COLUMNS_KEY]; columns = raw ? JSON.parse(String(raw)) : []; } catch { columns = []; }
  try { const raw = custom instanceof Map ? custom.get(PRIVATE_LAYERS_KEY) : custom?.[PRIVATE_LAYERS_KEY]; const v = raw ? JSON.parse(String(raw)) : []; layers = Array.isArray(v) ? v.slice(0, 500).filter((l) => l && typeof l === 'object') : []; } catch { layers = []; }
  // field records (0.7 LC.7): untrusted JSON by page index, cleaned by records.js; mapped to sheet keys below
  let records = [];
  try { const raw = custom instanceof Map ? custom.get(PRIVATE_RECORDS_KEY) : custom?.[PRIVATE_RECORDS_KEY]; records = unpackRecords(raw ? String(raw) : '', doc.numPages); } catch { records = []; }
  // the shell's calc sheets and design reasons (0.8 round 3): untrusted JSON, the modules clean it
  let shell = null;
  try { const raw = custom instanceof Map ? custom.get(PRIVATE_SHELL_KEY) : custom?.[PRIVATE_SHELL_KEY]; const v = raw ? JSON.parse(String(raw)) : null; if (v && typeof v === 'object' && !Array.isArray(v)) shell = { calcs: v.calcs ?? null, reasons: v.reasons ?? null, docinfo: v.docinfo ?? null, issues: v.issues && typeof v.issues === 'object' ? v.issues : null }; } catch { shell = null; }
  // File › New (blank.js): the paper and grid of a blank set, so "Add a blank page" matches it
  const blank = blankInfo(custom instanceof Map ? custom.get(BLANK_KEY) : custom?.[BLANK_KEY]);
  const pages = [];
  const raw = [];
  for (let i = 0; i < doc.numPages; i++) {
    const page = await doc.getPage(i + 1);
    // the title block, from the page's own text (scanned sheets have none: then the file name and page)
    let tb = null;
    if (readText) {
      try { tb = readTitleBlock((await page.getTextContent()).items, page.getViewport({ scale: 1 })); } catch { tb = null; }
    }
    const info = sheetInfo(labels?.[i], name, i, tb);
    const [x0, y0, x1, y1] = page.view;
    const rotate = ((page.rotate % 360) + 360) % 360;
    pages.push({ index: i, key: fileId + ':' + i, ...info, tb, view: [x0, y0, x1, y1], rotate, width: x1 - x0, height: y1 - y0, userUnit: page.userUnit || 1, annotMode: 'enable' });
    // 'any': hidden review-state replies are needed too (hidden annotations never become markups)
    raw.push(await page.getAnnotations({ intent: 'any' }).catch(() => []));
    onProgress?.(i + 1, doc.numPages);
  }

  const record = { id: fileId, name, size: bytes.length, bytes, doc, pages, markups: [], calibrations: {}, sheetNames: {}, removeRefs: new Set(), layers, columns, blank, records, shell, bookmarks: await readOutline(doc), notes: [], foreignCount: 0, cleaned: false, replyCount: 0 };
  // a fillable form (0.8): form-ui.js reads it with pdf-lib only for the files that have one
  record.hasForm = raw.some((list) => list.some((a) => a.subtype === 'Widget' && a.fieldType && a.fieldType !== 'Sig'));
  const marked = ours || raw.some((list) => list.some((a) => EDITABLE_SUBTYPES.has(a.subtype)));
  // pages.js extractPages makes a new document: no mark of ours, only its producer, yet each page brought its scale and typed name
  const extracted = !marked && meta?.info?.Producer === 'MarkupCraft';   // i18n-ignore (program name)
  // a file nobody marked up: only the scale another program stored on its pages is read, and the library only fetched when there may be one
  const scaled = !marked && !extracted && await mayHaveViewports(bytes);
  const needLib = marked || extracted || scaled;
  if (!needLib) return record;

  // pdf-lib reads what pdf.js does not hand out
  // pdf-lib may be handed over as a loader so the page fetches it only for files that need it
  let lib = null, ldoc = null;
  try { lib = typeof env.pdfLib === 'function' ? await env.pdfLib() : env.pdfLib; } catch { lib = null; }
  try { if (lib) ldoc = await lib.PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false }); } catch { ldoc = null; }
  // a damaged one where pdf-lib does not find the pages pdf.js shows still opens, and no scale or name goes to the wrong sheet
  let samePages = false;
  try { samePages = ldoc?.getPageCount() === pages.length; } catch { /* not the same */ }
  if ((extracted || scaled) && !samePages) ldoc = null;
  const ctx = ldoc?.context;
  const lastOf = new Map(ldoc ? pages.map((pg, i) => [ldoc.getPage(i)?.node, i]) : []);   // a page object the file lists twice is one page: its markups are read once, for the last sheet, or each save would write them once more
  const pageHasForeign = new Array(pages.length).fill(false);
  const pageHasEditable = new Array(pages.length).fill(false);
  const replies = [];
  const byRef = new Map();
  const grouped = [];   // [markups of one annotation, the id of the annotation it is grouped under]
  for (let i = 0; i < pages.length; i++) {
    const pg = pages[i];
    if (ldoc) {
      const node = ldoc.getPage(i)?.node;
      if (node && lastOf.get(node) !== i) raw[i] = [];
      const calRaw = node ? plain(lib, node.get(lib.PDFName.of(PRIVATE_CAL_KEY))) : null;
      let cal = null;
      if (typeof calRaw === 'string') { try { cal = JSON.parse(calRaw); } catch { cal = null; } }
      // a page turned here (pages.js rotatePages): its title block is read at the turn it came with, so the sheet keeps its name
      const came = node && readText ? plain(lib, node.get(lib.PDFName.of(PRIVATE_TURN_KEY))) : null;
      if ([0, 90, 180, 270].includes(came)) {
        try {
          const page = await doc.getPage(i + 1);
          pg.tb = readTurnedTitleBlock((await page.getTextContent()).items, (rotation) => page.getViewport({ scale: 1, rotation }), came);
          Object.assign(pg, sheetInfo(labels?.[i], name, i, pg.tb));
        } catch { /* as it was read above */ }
      }
      const nameRaw = node ? plain(lib, node.get(lib.PDFName.of(PRIVATE_SHEET_KEY))) : null;
      if (typeof nameRaw === 'string') {
        try {
          const nm = JSON.parse(nameRaw);
          const clean = { number: String(nm?.number ?? '').slice(0, 40).trim(), title: String(nm?.title ?? '').slice(0, 200).trim() };
          if (clean.number || clean.title) { record.sheetNames[pg.key] = clean; Object.assign(pg, sheetInfo(labels?.[i], name, i, pg.tb, clean)); }
        } catch { /* not ours */ }
      }
      if (validCalibration(cal)) record.calibrations[pg.key] = { mmPerPt: cal.mmPerPt, unit: cal.unit, label: String(cal.label || '').slice(0, 120) };
      else if (node && samePages) {
        const s = pageScale(lib, ldoc.getPage(i));
        if (s.cal) record.calibrations[pg.key] = s.cal;
        else if (s.partly) record.partScales = (record.partScales || 0) + 1;   // sheets whose stored scale is not for all of them: none is used, files-ui.js says so
      }
    }
    if (extracted || scaled) continue;   // none of its annotations is one we edit: pdf.js draws them
    for (const a of raw[i]) {
      const x = ldoc ? extrasOf(lib, ctx, a.id) : {};
      const r = annotToMarkup(a, x, pg.key, pg.rotate);
      // a form field keeps being drawn on a page whose other annotations became markups (0.8: with or without an appearance
      // of its own — pdf.js draws a text field's value itself, and form-ui.js the buttons that have none)
      if (!r) { if (a.subtype === 'Widget') pageHasForeign[i] = true; continue; }
      if (r.reply) { replies.push(r.reply); continue; }
      if (r.foreign) { pageHasForeign[i] = true; record.markups.push(r.foreign); record.foreignCount++; byRef.set(a.id, r.foreign); continue; }
      const list = r.markups || [r.markup];
      for (const m of list) { record.markups.push(m); if (m.src?.ref) byRef.set(m.src.ref, m); }
      if (a.inReplyTo && a.replyType === 'Group') grouped.push([list, a.inReplyTo]);
      record.removeRefs.add(a.id);
      pageHasEditable[i] = true;
    }
  }
  // A moved note gets its id back when nothing else in the file claims it (a pasted copy keeps our private keys too): its BCF
  // topic and comment GUIDs can be named after it. Before the threads, which know the note's own state reply by the id.
  const nb = ldoc ? readNotesStream(lib, ldoc) : null;
  const claims = new Map();
  for (const id of [...(nb?.notes || []).map((d) => d?.id), ...record.markups.flatMap((m) => [m.id, m.ownId])]) if (id) claims.set(id, (claims.get(id) || 0) + 1);
  for (const m of record.markups) { if (claims.get(m.ownId) === 1) m.id = m.ownId; delete m.ownId; }
  // threads: replies (ours or another program's, replies to replies too) hang off their root markup;
  // review states log status changes, and the newest one decides a markup's status
  const replyTo = new Map(replies.map((r) => [r.ref, r.to]));
  const rootOf = (ref) => { let k = ref, n = 0; while (replyTo.has(k) && n++ < 50) k = replyTo.get(k); return byRef.get(k) || null; };
  replies.sort((p, q) => String(p.date).localeCompare(String(q.date)));
  for (const rp of replies) {
    const m = rootOf(rp.to);
    if (!m) continue;   // a reply to something that is not a markup (a link, a form field): left as it is
    record.removeRefs.add(rp.ref);
    record.replyCount++;
    const review = rp.model.toLowerCase() === 'review';
    const raw = rp.state.charAt(0).toUpperCase() + rp.state.slice(1).toLowerCase();
    const st = STATUSES.includes(raw) ? raw : review && (raw === 'None' || raw === 'Canceled') ? 'Open' : '';
    if (review && st && (!m.modified || !rp.date || rp.date >= m.modified || m.src?.subtype && !m.fromPrivate)) m.status = st;
    if (rp.nm && rp.nm === m.id + '-state') continue;   // the plain status note written for a markup with no thread
    const r = cleanReply({ id: rp.nm || undefined, author: rp.author, date: rp.date || m.modified, text: rp.text || (st ? statusText(st) : ''), kind: review && st ? 'status' : 'comment', status: st, photo: rp.photo });
    if (r && !m.replies.some((x) => x.id === r.id)) m.replies.push(r);
  }
  for (const m of record.markups) delete m.fromPrivate;
  // groups other programs made (/IRT with /RT /Group); ours already carry theirs
  joinPdfGroups(grouped.flatMap(([list, ref]) => (byRef.has(ref) ? list.map((m) => [m, byRef.get(ref)]) : [])));

  // 0.9 NOTES.1: notes go in with the markups; sealed private notes wait for their writer (markupcraft notes-ui.js)
  if (nb) {
    for (const d of nb.notes) {
      const key = pages[d?.sheet]?.key;
      const m = key ? noteFromData(d, key, 'note') : null;
      if (m) record.markups.push(m);   // one with the id of a markup here is still one of its own (pages of an older copy put in): Store.load tells them apart
    }
    record.sealed = nb.sealed;
    record.notesUid = nb.uid;   // the host's file of sealed notes for this PDF (notes-ui.js)
    record.notesCopy = nb.copy; record.notesFrom = nb.from;
  }

  // draw: pages with only editable annotations → annotations off; pages with both → a cleaned copy
  const mixed = pageHasEditable.some((e, i) => e && pageHasForeign[i]);
  if (mixed && ldoc) {
    record.cleanPages = pageHasEditable.map((e, i) => (e ? i : -1)).filter((i) => i >= 0);
    dropTakenAnnots(lib, ldoc, record.removeRefs, record.cleanPages);
    const cleaned = await ldoc.save({ useObjectStreams: false });
    try {
      const doc2 = await pdfjs.getDocument(src(cleaned)).promise;
      await closePdf(doc);
      record.doc = doc2;
      record.cleaned = true;
    } catch { record.notes.push(t('open.note.twice')); }
  } else {
    for (let i = 0; i < pages.length; i++) if (pageHasEditable[i]) pages[i].annotMode = 'disable';
  }
  if (!ldoc && (marked || extracted)) record.notes.push(t('open.note.extras'));
  return record;
}

/**
 * Take the annotations MarkupCraft read as editable markups (and their replies) off these pages of a pdf-lib document,
 * so the page draws without them while the markups are drawn by MarkupCraft (the "cleaned" copy; also used for the
 * working copy of a page whose own content was edited, base-ui.js).
 */
export function dropTakenAnnots(lib, ldoc, removeRefs, pageIndexes) {
  const ctx = ldoc.context;
  for (const i of pageIndexes) {
    const node = ldoc.getPage(i).node;
    const arr = node.lookupMaybe(lib.PDFName.of('Annots'), lib.PDFArray);
    if (!arr) continue;
    const keep = arr.asArray().filter((it) => {
      if (!(it instanceof lib.PDFRef)) return true;
      if (removeRefs.has(refKey(it.objectNumber, it.generationNumber))) return false;
      const d = ctx.lookupMaybe(it, lib.PDFDict);
      const irt = d?.get(lib.PDFName.of('IRT'));
      if (d?.get(lib.PDFName.of('RT')) === lib.PDFName.of('Group')) return true;   // grouped, not a reply: drawn unless taken itself
      return !(irt instanceof lib.PDFRef && removeRefs.has(refKey(irt.objectNumber, irt.generationNumber)));
    });
    node.set(lib.PDFName.of('Annots'), ctx.obj(keep));
  }
}

/** Let go of a pdf.js document (and its worker side). */
export async function closePdf(doc) {
  try { await (doc?.loadingTask?.destroy ? doc.loadingTask.destroy() : doc?.destroy?.()); } catch { /* already gone */ }
}
