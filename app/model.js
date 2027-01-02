/* SPDX-License-Identifier: Apache-2.0 */
/**
 * model.js — the markups of an open plan set, with undo/redo. No DOM.
 *
 * A markup lives on one sheet (`sheet` = the sheet key, "<fileId>:<pageIndex>") in PDF user space
 * (points, y up), so it stays put at every zoom:
 *   { id, sheet, type, pts: [[x,y]…] | null, rect: [x0,y0,x1,y1] | null, rot (0/90/180/270: the page
 *     rotation, so text reads upright), style: {color, width, fill, fillOpacity, opacity, fontSize},
 *     text, label (stamp), subject, comment, author, created, modified (ISO), status,
 *     punch: null | {n, assignee, due, status}, locked (read-only: kept from the file as it was),
 *     group: {id, name} | undefined (grouped with the other markups on the sheet that carry the id: groups.js),
 *     src: null | {ref, subtype} (the annotation it was read from) }
 * Geometry by type: pen/highlight/polyline/polygon/cloud → pts; line/arrow/measure → pts[2]; arc → pts [start,
 * a point on the arc, end]; angle → pts [arm end, vertex, arm end] (0.4 K4);
 * rect/ellipse/text/stamp/cloudrect → rect; callout → rect (text box) + pts [tip, knee];
 * note → pts [[x,y]] (icon's top-left corner).
 *
 * Every edit goes through `store.change(label, (tx) => …)`: tx.add / tx.update / tx.remove /
 * tx.setCalibration / tx.setPunchNext. One change = one undo step.
 */

import { t } from './i18n.js';
import { cleanFields, cleanColumns } from './columns.js';
import { cleanImage } from './imagestamp.js';
import { cleanAddonData } from './addons.js';
import { cleanTask } from './tasks.js';   // 0.8 EG.64
import { cleanVoice, cleanDecision } from './voice.js';   // 0.8 EG.66
import { cleanLegendFilter } from './legend.js';   // WB.3

/** Markup types. `name` (what the UI calls it) and `subject` (the default PDF /Subj) come from the language file:
 *  type.<type> and subject.<type>. */
const TYPE_IDS = ['pen', 'highlight', 'line', 'arrow', 'arc', 'rect', 'ellipse', 'polyline', 'polygon', 'cloudrect', 'cloud', 'callout', 'text', 'note', 'stamp', 'image', 'measure', 'angle', 'area', 'count', 'space', 'legend', 'foreign'];
export const TYPES = Object.fromEntries(TYPE_IDS.map((k) => [k, {
  get name() { return t('type.' + k); },
  get subject() { return k === 'foreign' ? '' : t('subject.' + k); },
}]));

/** Stored values (written into files as they are); statusName / punchStatusName / stampLabel give the words to show. */
export const STATUSES = ['Open', 'Accepted', 'Rejected', 'Completed'];                                      // i18n-ignore
export const PUNCH_STATUSES = ['Open', 'In progress', 'Ready for review', 'Closed'];                         // i18n-ignore
export const STAMPS = ['Approved', 'Approved as noted', 'Revise and resubmit', 'Rejected', 'Reviewed', 'Void'];   // i18n-ignore
const keyOf = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_');
export const statusName = (s) => (STATUSES.includes(s) ? t('status.' + keyOf(s)) : String(s || ''));
export const punchStatusName = (s) => (PUNCH_STATUSES.includes(s) ? t('punch.status.' + keyOf(s)) : String(s || ''));
/** A built-in stamp's words in the page's language (a stamp's label is what prints, so new stamps use these). */
export const stampLabel = (s) => (STAMPS.includes(s) ? t('stamp.' + keyOf(s)) : String(s || ''));
/** The built-in stamps as they read in the page's language. */
export const stamps = () => STAMPS.map(stampLabel);

/** Default style per type (colors are #rrggbb; widths in points). */
export function defaultStyle(type) {
  const base = { color: '#d0021b', width: 2, fill: null, fillOpacity: 0.25, opacity: 1, fontSize: 12 };
  switch (type) {
    case 'highlight': return { ...base, color: '#f5e000', width: 14, opacity: 0.45 };
    case 'pen': return { ...base, width: 1.5 };
    case 'text': return { ...base, width: 0, color: '#d0021b', fontSize: 12 };
    case 'callout': return { ...base, width: 1, fontSize: 12 };
    case 'lengthnote': case 'areanote': return { ...base, color: '#1e48c8', width: 1, fontSize: 12 };   // WB.5: the dimension-note tools' own style (blue, like measurements)
    case 'note': return { ...base, color: '#f2c230', width: 1 };
    case 'stamp': return { ...base, color: '#1e8c3a', width: 2.5, fontSize: 18 };
    case 'image': return { ...base, width: 0 };
    case 'legend': return { ...base, color: '#17202b', width: 1, fill: '#ffffff', fillOpacity: 0.92, fontSize: 9 };
    case 'space': return { ...base, color: '#1e8c3a', width: 1, fill: '#1e8c3a', fillOpacity: 0.06, fontSize: 11 };
    case 'measure': case 'angle': return { ...base, color: '#1e48c8', width: 1, fontSize: 10 };
    case 'area': return { ...base, color: '#1e48c8', width: 1, fill: '#1e48c8', fillOpacity: 0.15, fontSize: 10 };
    case 'count': return { ...base, color: '#c25e00', width: 1.5, fontSize: 9 };
    case 'cloud': case 'cloudrect': return { ...base, width: 1.5 };
    default: return base;
  }
}

/** Stamp color by meaning (approved green, revise orange, rejected/void red, reviewed blue); a built-in stamp in the
 *  page's language counts as its English one. */
const STAMP_COLORS = ['#1e8c3a', '#1e8c3a', '#c25e00', '#c4122f', '#1e48c8', '#c4122f'];
export function stampColor(label) {
  const l = String(label).toLowerCase();
  const i = STAMPS.findIndex((s) => s.toLowerCase() === l || stampLabel(s).toLowerCase() === l);
  if (i >= 0) return STAMP_COLORS[i];
  if (l.startsWith('approved')) return '#1e8c3a';   // i18n-ignore (matching English words in files)
  if (l.startsWith('revise')) return '#c25e00';     // i18n-ignore
  if (l.startsWith('rejected')) return '#c4122f';   // i18n-ignore
  return '#9a1f86';
}

let seq = 0;
export function newId() {
  const rnd = (globalThis.crypto?.getRandomValues ? globalThis.crypto.getRandomValues(new Uint32Array(2)) : [Math.random() * 2 ** 32, Math.random() * 2 ** 32]);
  return 'mc-' + Date.now().toString(36) + '-' + (rnd[0] >>> 0).toString(36) + (rnd[1] >>> 0).toString(36).slice(0, 4) + (seq++).toString(36);
}

export const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
export const nowIso = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');

/** Add-on data on a markup (0.5 AO.6; docs/ADDONS-SPEC.md §5.5): the shared loader's rule (addons.js cleanAddonData). */
export const cleanXd = cleanAddonData;
/** The GUID of the BCF topic a markup was imported as (8-4-4-4-12 hex, lowercased) or undefined: a later import or export of that topic finds it wherever it has been moved (LR.17). Untrusted. */
export const cleanBcfGuid = (v) => (typeof v === 'string' && v.match(/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i) ? v.toLowerCase() : undefined);

/**
 * A sheet link's view (0.9 SU.1085 batch links): { id (detail number, ≤ 8), box ([x0,y0,x1,y1] in the target sheet's PDF user
 * space, or null = the whole sheet), ref (the callout text it was made from; set only by batch links, ≤ 40) } or undefined.
 * Untrusted (files, Live, the clipboard).
 */
export function cleanLinkView(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return undefined;
  const id = String(v.id ?? '').toUpperCase().replace(/[^A-Z0-9.-]/g, '').slice(0, 8);
  const box = Array.isArray(v.box) && v.box.length === 4 && v.box.every((n) => Number.isFinite(+n) && Math.abs(+n) < 1e6) ? v.box.map((n) => Math.round(+n * 100) / 100) : null;
  const ref = String(v.ref ?? '').replace(/[\u0000-\u001f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (box && (box[2] <= box[0] || box[3] <= box[1])) return id || ref ? { id, box: null, ref } : undefined;
  return id || box || ref ? { id, box, ref } : undefined;
}

/** WB.5: a callout that only carries a typed length or area (a dimension note): 'length' | 'area' | undefined. Untrusted. */
export const cleanDim = (v, type) => (type === 'callout' && (v === 'length' || v === 'area') ? v : undefined);
/** The words another program wrote on its own dimension line, kept beside them so they are not called typed. Untrusted. */
export const cleanFileValue = (v, type) => (type === 'measure' && typeof v === 'string' && v ? v.slice(0, 20000) : undefined);
/** The box of what reads upright before and after its page was turned, { from, to } (rotate.js turnWithPage), or undefined. Untrusted. */
export function cleanTurned(v) {
  const box = (r) => Array.isArray(r) && r.length === 4 && r.every((n) => Number.isFinite(n) && Math.abs(n) < 1e7) && r[2] > r[0] && r[3] > r[1];
  const { from, to } = v || {}, same = (a, b) => Math.abs(a - b) < 1e-3;
  if (!box(from) || !box(to)) return undefined;
  return same(from[2] - from[0], to[3] - to[1]) && same(from[3] - from[1], to[2] - to[0]) ? { from: [...from], to: [...to] } : undefined;   // the same box, its sides swapped
}
/** The two tools that place one: tool id → what the note carries. They make an ordinary callout (rect + leader), so every export, the PDF and the undo model treat it as one. */
export const DIM_TOOLS = { lengthnote: 'length', areanote: 'area' };
/** What a markup is: 'note', 'private', or undefined for a regular markup (0.9 NOTES.1). Untrusted. */
export const cleanScope = (s) => (s === 'note' || s === 'private' ? s : undefined);
/** The group a markup belongs to (NOTES.2; groups.js): { id, name } or undefined. Untrusted. */
export function cleanGroup(v) {
  if (!v || typeof v !== 'object' || typeof v.id !== 'string' || !/^[A-Za-z0-9._-]{1,80}$/.test(v.id)) return undefined;
  return { id: v.id, name: String(v.name ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80) };
}
/** A markup's box from its own geometry, without drawing it: [x0, y0, x1, y1] or null. */
export function roughBox(m) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const add = (x, y) => { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; };
  if (m.rect) { add(m.rect[0], m.rect[1]); add(m.rect[2], m.rect[3]); }
  for (const p of m.pts || []) add(p[0], p[1]);
  return Number.isFinite(x0) ? [x0, y0, x1, y1] : null;
}

/** A new markup with every field present. */
export function makeMarkup(fields) {
  const t = fields.type;
  const now = nowIso();
  return {
    id: fields.id || newId(),
    sheet: fields.sheet,
    type: t,
    pts: fields.pts ? fields.pts.map((p) => [+p[0], +p[1]]) : null,
    rect: fields.rect ? normRect(fields.rect) : null,
    rot: fields.rot || 0,
    style: { ...defaultStyle(t), ...(fields.style || {}) },
    text: fields.text ?? '',
    label: fields.label ?? '',
    img: t === 'image' ? String(fields.img ?? '') : '',
    legend: t === 'legend' ? { scope: fields.legend?.scope === 'set' ? 'set' : 'sheet', ...(cleanLegendFilter(fields.legend?.filter) ? { filter: cleanLegendFilter(fields.legend.filter) } : {}) } : undefined,
    holes: t === 'area' && Array.isArray(fields.holes) ? fields.holes.map((h) => h.map((p) => [+p[0], +p[1]])) : undefined,
    layer: cleanLayerName(fields.layer),
    fields: cleanFields(fields.fields),   // custom column values (0.4 K19)
    xd: cleanXd(fields.xd),               // add-ons' own data, by add-on id (0.5 AO.6); kept untouched without the add-on
    link: String(fields.link ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60),   // the sheet it jumps to (0.4 K9)
    linkView: fields.link ? cleanLinkView(fields.linkView) : undefined,   // the view on that sheet + the callout it was made from (0.9 SU.1085)
    scope: cleanScope(fields.scope),   // 0.9 NOTES.1: 'note' (shows and hides, never prints) | 'private' (sealed, its writer only) | undefined (a regular markup)
    dim: cleanDim(fields.dim, t),   // WB.5: a callout that carries a typed length / area
    fileValue: cleanFileValue(fields.fileValue, t),
    turned: cleanTurned(fields.turned),   // its box before the page was turned, so turning back puts it back
    flat: fields.flat === true ? true : undefined,   // flattened into the page when saved; a markup until then (0.7.1 71.7)
    subject: fields.subject ?? (TYPES[t]?.subject || ''),
    comment: fields.comment ?? '',
    author: fields.author ?? '',
    created: fields.created || now,
    modified: fields.modified || fields.created || now,
    status: STATUSES.includes(fields.status) ? fields.status : 'Open',
    punch: fields.punch ? { n: +fields.punch.n || 0, assignee: String(fields.punch.assignee || ''), due: String(fields.punch.due || ''), status: PUNCH_STATUSES.includes(fields.punch.status) ? fields.punch.status : 'Open' } : null,
    task: cleanTask(fields.task),           // 0.8 EG.64: a markup that acts (tasks.js)
    voice: cleanVoice(fields.voice),        // 0.8 EG.66: a recorded note (voice.js)
    decision: cleanDecision(fields.decision),   // 0.8 EG.66: a decision pinned on the plan
    group: cleanGroup(fields.group),   // NOTES.2: grouped markups are picked and edited as one (groups.js)
    locked: !!fields.locked,
    src: fields.src || null,
    bcfGuid: cleanBcfGuid(fields.bcfGuid),   // the BCF topic it was imported as
    replies: Array.isArray(fields.replies) ? fields.replies.map(cleanReply).filter(Boolean) : [],
  };
}

const RECT_TYPES = new Set(['rect', 'ellipse', 'text', 'stamp', 'image', 'legend', 'cloudrect', 'callout']);
const MIN_PTS = { space: 3, pen: 1, highlight: 1, line: 2, arrow: 2, arc: 3, angle: 3, measure: 2, polyline: 2, polygon: 3, cloud: 3, note: 1, callout: 1, area: 3, count: 1 };
/** Does a markup carry the geometry its type needs? (checked on data read from files) */
export function geometryOk(m) {
  const fin = (v) => Number.isFinite(v) && Math.abs(v) < 1e7;
  if (RECT_TYPES.has(m.type) && !(Array.isArray(m.rect) && m.rect.length === 4 && m.rect.every(fin))) return false;
  if (m.type === 'image' && !/^data:image\/(png|jpeg);base64,/.test(m.img || '')) return false;
  if (m.holes && !(Array.isArray(m.holes) && m.holes.every((h) => Array.isArray(h) && h.length >= 3 && h.every((p) => Array.isArray(p) && fin(p[0]) && fin(p[1]))))) return false;
  const need = MIN_PTS[m.type];
  if (need) {
    if (!Array.isArray(m.pts) || m.pts.length < need || m.pts.length > 100000) return false;
    if (!m.pts.every((p) => Array.isArray(p) && p.length === 2 && fin(p[0]) && fin(p[1]))) return false;
  }
  return true;
}

/** One reply of a markup's thread: { id, author, date (ISO), text, kind: 'comment' | 'status', status } */
export function cleanReply(r) {
  if (!r || typeof r !== 'object') return null;
  const kind = r.kind === 'status' ? 'status' : 'comment';
  const status = kind === 'status' && STATUSES.includes(r.status) ? r.status : '';
  const text = String(r.text ?? '').slice(0, 20000);
  const photo = kind === 'comment' ? cleanImage(r.photo) : '';   // a photo on the thread (0.4 K20)
  if (kind === 'comment' && !text.trim() && !photo) return null;
  if (kind === 'status' && !status) return null;
  return {
    id: typeof r.id === 'string' && /^[A-Za-z0-9._-]{1,80}$/.test(r.id) ? r.id : newId(),
    author: String(r.author ?? '').slice(0, 120), date: String(r.date || nowIso()), text, kind, status, ...(photo ? { photo } : {}),
  };
}

/** "Status set to Accepted by Ann." — the words of a status entry (also written as the PDF reply's /Contents). */
export const statusText = (status, author) => (author ? t('reply.status.by', { status: statusName(status), author }) : t('reply.status', { status: statusName(status) }));

/** A layer name as stored: plain text, trimmed, ≤ 60 characters ('' = no layer). */
/** A layer's own color (0.15 VX.9): '#rrggbb' or '' (none: the palette's color by order stands in). Anything else is dropped. */
export function cleanLayerColor(v) { const m = /^#([0-9a-f]{6})$/i.exec(String(v ?? '').trim()); return m ? '#' + m[1].toLowerCase() : ''; }
/** The fixed palette a layer without its own color takes from, by its place in the layer list (0.15 VX.9): eight hues that show on white and on dark. */
export const LAYER_PALETTE = ['#1e48c8', '#b3122e', '#17703a', '#9a1f86', '#b85c00', '#00778b', '#6a4bc4', '#5c6b00'];
export function cleanLayerName(v) { return String(v ?? '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 60); }

/** The status-change entry logged in a markup's thread. */
export function statusReply(status, author) {
  return cleanReply({ kind: 'status', status, author, date: nowIso(), text: statusText(status, author) });
}

export function normRect(r) {
  return [Math.min(r[0], r[2]), Math.min(r[1], r[3]), Math.max(r[0], r[2]), Math.max(r[1], r[3])];
}

/**
 * The sheets with changes that are in no saved file yet. Saving a file reads its markups at the start and can take a minute to write
 * them, so each change has a number: a save notes `now` before it reads anything, and only what was changed up to then counts as saved.
 */
class UnsavedSheets extends Set {
  #n = 0;
  #last = new Map();   // sheet key → the number of its last change
  get now() { return this.#n; }
  add(key) { this.#last.set(key, ++this.#n); return super.add(key); }
  /** Was a sheet whose key starts with `prefix` changed after `at`? */
  since(prefix, at) { return [...this.#last].some(([key, n]) => key.startsWith(prefix) && n > at); }
  /** The file whose sheet keys start with `prefix` was written as it was at `at`. An older copy can be written over a newer one (Save pressed twice): then what only the newer one had is unsaved again. */
  saved(prefix, at) { for (const [key, n] of this.#last) if (key.startsWith(prefix)) { if (n > at) super.add(key); else this.delete(key); } }
}

export class Store {
  constructor() {
    this.markups = new Map();         // id → markup (insertion order = drawing order)
    this.calibrations = new Map();    // sheet key → {mmPerPt, unit, label}
    this.punchNext = 1;
    this.sheetNames = new Map();      // sheet key → {number, title} typed by hand
    this.undoStack = [];
    this.redoStack = [];
    this.listeners = new Set();
    this.version = 0;
    this.dirtySheets = new UnsavedSheets();   // sheets changed since the last save of their file
    this.layers = new Map();          // layer name → { hidden, locked, color? } (color: 0.15 VX.9, only when set by hand) (0.4 K3; a view state, not undoable)
    this.columns = [];                // custom columns (0.4 K19): [{ key, name, type, choices }] — the set's, not undoable
    this.base = new Map();            // sheet key → edits to the page's own content (0.6 DF.14, base-edit.js), undoable
    this.records = new Map();         // id → field record (0.7 LC.7, records.js): RFIs, submittals, daily logs; removed ones stay as marks
    this.notesShown = true;           // 0.9 NOTES.1: the Show notes switch (a view state, not undoable)
    this.defaultScope = undefined;    // what new markups are: undefined | 'note' | 'private'
    this.offPage = null;              // (markup) → wholly on the pasteboard? Set by the app, which knows the pages; such a markup counts as a note
    this.fileIds = new Map();         // id here → id in its file, for a markup that came in while another one had its id (load)
    this.sharedGone = new Set();      // ids removed in a live session: anyone's Undo can bring them back (live.js)
  }

  // ---- layers (0.4 K3) ----
  /** Every layer: the ones made here and the ones markups name, in name order. */
  layerNames() {
    const names = new Set(this.layers.keys());
    for (const m of this.markups.values()) if (m.layer) names.add(m.layer);
    return [...names].sort((a, b) => a.localeCompare(b));
  }
  layerState(name) { return this.layers.get(name) || { hidden: false, locked: false }; }
  /** The color a layer shows in (0.15 VX.9): its own when set, else the palette's by its place in the layer list. '' for no layer. */
  layerColor(name, names = null) {
    if (!name) return '';
    const own = this.layers.get(name)?.color;
    if (own) return own;
    const i = (names || this.layerNames()).indexOf(name);   // `names`: a caller drawing every row passes the list once (PERF.76)
    return LAYER_PALETTE[(i < 0 ? 0 : i) % LAYER_PALETTE.length];
  }
  /** Add a layer, or change whether it shows / is locked. */
  setLayer(name, patch = {}) {
    const n = cleanLayerName(name);
    if (!n) return;
    const st = { ...this.layerState(n), ...patch };
    const color = cleanLayerColor(st.color);
    this.layers.set(n, { hidden: !!st.hidden, locked: !!st.locked, ...(color ? { color } : {}) });
    this.emit('layers', { name: n });
  }
  /** Forget a layer's own entry (its markups keep the name until moved). */
  dropLayer(name) { if (this.layers.delete(name)) this.emit('layers', { name }); }
  /** Replace the set's custom columns (values on markups whose column goes are kept, unseen, until saved). */
  setColumns(cols) { this.columns = cleanColumns(cols); this.emit('columns'); }
  /** A regular markup, the only kind that may leave the app (0.9 NOTES.1): not a note, not private, not on the pasteboard. */
  isShared(m) { return !m.scope && !this.offPage?.(m); }
  shown(m) { return (this.notesShown || this.isShared(m)) && (!m.layer || !this.layerState(m.layer).hidden); }
  open(m) { return this.shown(m) && (!m.layer || !this.layerState(m.layer).locked); }

  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(kind, info) { this.version++; for (const fn of this.listeners) fn(kind, info); }

  get(id) { return this.markups.get(id) || null; }
  // all() and onSheet() are regular markups only, so that every export, list, summary, print, assistant and copy leaves notes
  // and private notes out without having to remember to. Only what draws and edits them on this screen uses everything() / everyOn().
  onSheet(sheet) { const out = []; for (const m of this.markups.values()) if (m.sheet === sheet && this.isShared(m)) out.push(m); return out; }
  all() { return [...this.markups.values()].filter((m) => this.isShared(m)); }
  everyOn(sheet) { const out = []; for (const m of this.markups.values()) if (m.sheet === sheet) out.push(m); return out; }
  everything() { return [...this.markups.values()]; }

  /** Run one edit. `fn(tx)` calls tx.add/update/remove/setCalibration/setPunchNext/setSheetName/setBase. */
  change(label, fn) {
    const ops = [];
    const tx = {
      add: (m) => {
        const mk = m.id && m.type && m.style ? clone(m) : makeMarkup(m);
        if (this.defaultScope && !mk.scope && mk.type !== 'foreign') mk.scope = this.defaultScope;
        if (this.markups.has(mk.id)) throw new Error('duplicate markup id');   // i18n-ignore (programming error)
        this.markups.set(mk.id, mk);
        ops.push({ op: 'add', id: mk.id, after: clone(mk), sheet: mk.sheet });
        return mk;
      },
      update: (id, patch, { touch = true } = {}) => {
        const old = this.markups.get(id);
        if (!old) return null;
        const before = clone(old);
        // a new object each edit: caches keyed by the markup object (display lists) stay right
        const m = { ...clone(old), ...clone(patch) };
        if (patch.style) m.style = { ...before.style, ...clone(patch.style) };
        if (patch.rect) m.rect = normRect(m.rect);
        if (touch && !('modified' in patch)) m.modified = nowIso();
        this.markups.set(id, m);
        ops.push({ op: 'update', id, before, after: clone(m), sheet: m.sheet });
        return m;
      },
      remove: (id) => {
        const m = this.markups.get(id);
        if (!m) return;
        const order = [...this.markups.keys()].indexOf(id);
        this.markups.delete(id);
        ops.push({ op: 'remove', id, before: clone(m), order, sheet: m.sheet });
      },
      setCalibration: (sheet, cal) => {
        const before = clone(this.calibrations.get(sheet) ?? null);
        if (cal) this.calibrations.set(sheet, clone(cal)); else this.calibrations.delete(sheet);
        ops.push({ op: 'cal', sheet, before, after: clone(cal ?? null) });
      },
      setPunchNext: (n) => { ops.push({ op: 'punch', before: this.punchNext, after: n }); this.punchNext = n; },
      /** A sheet's page-content edits (base-edit.js state; null = none). */
      setBase: (sheet, state) => {
        const before = clone(this.base.get(sheet) ?? null);
        const empty = !state || (!Object.keys(state.o || {}).length && !(state.add || []).length);
        if (empty) this.base.delete(sheet); else this.base.set(sheet, clone(state));
        ops.push({ op: 'base', sheet, before, after: empty ? null : clone(state) });
      },
      setSheetName: (sheet, name) => {
        const before = clone(this.sheetNames.get(sheet) ?? null);
        if (name) this.sheetNames.set(sheet, clone(name)); else this.sheetNames.delete(sheet);
        ops.push({ op: 'name', sheet, before, after: clone(name ?? null) });
      },
      /** A field record (records.js): add, change or remove (a removal keeps the record with `removed` set, so a merge cannot bring it back). */
      setRecord: (rec) => {
        const before = clone(this.records.get(rec.id) ?? null);
        this.records.set(rec.id, clone(rec));
        ops.push({ op: 'rec', id: rec.id, before, after: clone(rec), sheet: rec.sheet });
        return rec;
      },
      get: (id) => this.markups.get(id) || null,
    };
    const result = fn(tx);
    if (ops.length) {
      this.undoStack.push({ label, ops });
      if (this.undoStack.length > 500) this.undoStack.shift();
      this.redoStack = [];
      for (const o of ops) if (o.sheet) this.dirtySheets.add(o.sheet);
      this.emit('change', { label, ops });
    }
    return result;
  }

  /**
   * A step whose undo and redo are done by code, not by markup operations (a page replaced from another PDF changes the file
   * itself: pages-ui.js). `undo` and `redo` start the work (they may be async: the file is read back) and are called once per
   * Undo / Redo; the step is one entry on the history like any other.
   */
  pushExternal(label, { undo, redo }) {
    this.undoStack.push({ label, ops: [{ op: 'ext', undo, redo }] });
    if (this.undoStack.length > 500) this.undoStack.shift();
    this.redoStack = [];
    this.emit('change', { label, ops: [] });
  }

  /**
   * Give markups that were just made a field they could not have when they were made (the author, asked for after the first markup:
   * FX.879). It changes them inside the step that made them, and in every step since (the box can come after a move): Undo and Redo keep
   * the name, and there is no extra undo step.
   */
  amend(ids, patch) {
    const step = [...this.undoStack].reverse().find((s) => s.ops.some((o) => o.op === 'add' && ids.includes(o.id)));   // not always the last one: a picture placed by the same answer comes after the note
    const ops = [];
    for (const id of ids) {
      const old = this.markups.get(id);
      if (!old) continue;
      const m = { ...clone(old), ...clone(patch) };
      this.markups.set(id, m);
      ops.push({ op: 'update', id, before: clone(old), after: clone(m), sheet: m.sheet });
      for (const o of [...this.undoStack, ...this.redoStack].flatMap((s) => s.ops)) if (o.id === id && o.op !== 'rec') for (const k of ['before', 'after']) if (o[k]) o[k] = { ...o[k], ...clone(patch) };
      if (m.sheet) this.dirtySheets.add(m.sheet);
    }
    if (ops.length) this.emit('change', { label: step ? step.label : '', ops });
  }

  get canUndo() { return this.undoStack.length > 0; }
  get canRedo() { return this.redoStack.length > 0; }

  undo() {
    const step = this.undoStack.pop();
    if (!step) return null;
    for (const o of [...step.ops].reverse()) this.#apply(o, true);
    this.redoStack.push(step);
    this.emit('undo', step);
    return step.label;
  }

  redo() {
    const step = this.redoStack.pop();
    if (!step) return null;
    for (const o of step.ops) this.#apply(o, false);
    this.undoStack.push(step);
    this.emit('redo', step);
    return step.label;
  }

  #apply(o, back) {
    if (o.sheet) this.dirtySheets.add(o.sheet);
    switch (o.op) {
      case 'add':
        if (back) this.markups.delete(o.id); else this.markups.set(o.id, clone(o.after));
        break;
      case 'remove':
        if (back) this.#insertAt(clone(o.before), o.order); else this.markups.delete(o.id);
        break;
      case 'update':
        this.markups.set(o.id, clone(back ? o.before : o.after));
        break;
      case 'cal': {
        const v = back ? o.before : o.after;
        if (v) this.calibrations.set(o.sheet, clone(v)); else this.calibrations.delete(o.sheet);
        break;
      }
      case 'name': {
        const v = back ? o.before : o.after;
        if (v) this.sheetNames.set(o.sheet, clone(v)); else this.sheetNames.delete(o.sheet);
        break;
      }
      case 'rec': {
        const v = back ? o.before : o.after;
        if (v) this.records.set(o.id, clone(v)); else this.records.delete(o.id);
        break;
      }
      case 'ext':
        try { (back ? o.undo : o.redo)?.(); } catch { /* the step reports its own failure */ }
        break;
      case 'punch':
        this.punchNext = back ? o.before : o.after;
        break;
      case 'base': {
        const v = back ? o.before : o.after;
        if (v) this.base.set(o.sheet, clone(v)); else this.base.delete(o.sheet);
        break;
      }
    }
  }

  #insertAt(m, order) {
    const entries = [...this.markups.entries()];
    entries.splice(Math.min(order, entries.length), 0, [m.id, m]);
    this.markups = new Map(entries);
  }

  /**
   * Bring in what one file's sheets hold (used when a file opens). Not undoable. Ids come from the file, and a copy of an open file has
   * the same ones: a markup whose id is taken gets a new one here, so it never takes the other's place. It is saved under its own id
   * again (idsInFile), as BCF topics, tasks files and merges know it by that; only the second of two in one file has lost its claim.
   */
  load(markups, calibrations = {}, sheetNames = {}, layers = [], columns = []) {
    for (const c of cleanColumns(columns)) if (!this.columns.some((x) => x.key === c.key || x.name === c.name)) this.columns.push(c);
    for (const l of Array.isArray(layers) ? layers : []) { const n = cleanLayerName(l?.name); if (n && !this.layers.has(n)) { const color = cleanLayerColor(l.color); this.layers.set(n, { hidden: !!l.hidden, locked: !!l.locked, ...(color ? { color } : {}) }); } }
    const taken = this.#takenIds(this.markups), read = new Set();
    for (const id of this.sharedGone) taken.add(id);
    for (const m of markups) {
      const id = m.id;
      if (taken.has(id) || read.has(id)) {
        m.id = newId();
        if (!read.has(id)) this.fileIds.set(m.id, id);
      }
      read.add(id);
      this.markups.set(m.id, m);
    }
    for (const [k, v] of Object.entries(calibrations)) this.calibrations.set(k, v);
    for (const [k, v] of Object.entries(sheetNames)) this.sheetNames.set(k, v);
    let max = 0;
    for (const m of this.markups.values()) if (m.punch?.n > max) max = m.punch.n;
    this.punchNext = Math.max(this.punchNext, max + 1);
    this.emit('load');
  }

  /** The ids in use among the markups or the records: of the ones here, and of those Undo or Redo can bring back. */
  #takenIds(map) {
    const ids = new Set(map.keys());
    for (const step of [...this.undoStack, ...this.redoStack]) for (const o of step.ops) if (o.id && (o.op === 'rec') === (map === this.records)) ids.add(o.id);
    return ids;
  }

  /** The markups on one file's sheets that have another id in the file than here: Map(id here → id in the file). */
  idsInFile(prefix) {
    const out = new Map();
    if (!this.fileIds.size) return out;
    const list = this.everything().filter((m) => m.sheet.startsWith(prefix)), used = new Set(list.map((m) => m.id));
    for (const m of list) { const id = this.fileIds.get(m.id); if (id && !used.has(id)) { used.add(id); out.set(m.id, id); } }
    return out;
  }

  /** Forget one file's sheets (closing it). Not undoable; clears history touching them. */
  dropSheets(prefix) {
    for (const [id, m] of this.markups) if (m.sheet.startsWith(prefix)) this.markups.delete(id);
    for (const k of [...this.calibrations.keys()]) if (k.startsWith(prefix)) this.calibrations.delete(k);
    for (const k of [...this.sheetNames.keys()]) if (k.startsWith(prefix)) this.sheetNames.delete(k);
    for (const k of [...this.base.keys()]) if (k.startsWith(prefix)) this.base.delete(k);
    for (const [id, r] of this.records) if (r.sheet.startsWith(prefix)) this.records.delete(id);
    if (!prefix) { this.layers.clear(); this.columns = []; this.fileIds.clear(); }
    this.undoStack = []; this.redoStack = [];
    this.emit('load');
  }

  /** Records (cleaned by records.js) read from a file: not undoable. Returns the ones left out, whose id is in use here (a copy of their file is open). */
  loadRecords(list) {
    const taken = this.#takenIds(this.records), left = [];
    for (const r of list) if (taken.has(r.id)) left.push(r); else { taken.add(r.id); this.records.set(r.id, r); }
    this.emit('load');
    return left;
  }
  /** The records people see (not removed), as a list. */
  liveRecords() { return [...this.records.values()].filter((r) => !r.removed); }
  onSheetRecords(sheet) { return this.liveRecords().filter((r) => r.sheet === sheet); }

  /** Markups on punch, ordered by number. */
  punchItems() { return this.all().filter((m) => m.punch).sort((a, b) => a.punch.n - b.punch.n); }
}
