/* SPDX-License-Identifier: Apache-2.0 */
/**
 * legend.js — a markup legend that counts as you go (0.4 K21). No DOM.
 * A legend is a markup of type 'legend' (a box; `label` = its title; `legend.scope` = 'sheet' | 'set'). Its rows are
 * worked out from the other markups whenever it is drawn or saved: one row per kind of markup — its subject (or type
 * name) and color — with how many there are (a count group counts its marks). Legends, spaces and comments from other
 * programs are left out.
 *
 *   legendRows(markups, { sheet, scope, name, filter }) → [{ label, color, type, n }], most first (≤ 40)
 *   filter (WB.3) = { types: [type ids to leave out], layers: [layer names to leave out ('' = no layer)], text: 'words' }:
 *     a markup is left out when its type or layer is listed, or its name, type name or layer contains the text
 *     (several words separated by commas: any one matches)
 *   legendKinds(markups, { sheet, scope, name }) → { types: [{ type, name, n }], layers: [{ layer, n }] } of what a filter can name
 *   rowsKey(rows)                                → a short string that changes when the rows do (for the drawing cache)
 */

const SKIP = new Set(['legend', 'foreign', 'space']);

/** A clean filter: known shapes only, short lists, no duplicates; undefined when it leaves nothing out. */
export function cleanLegendFilter(f) {
  if (!f || typeof f !== 'object') return undefined;
  const list = (v, n) => [...new Set((Array.isArray(v) ? v : []).filter((x) => typeof x === 'string').map((x) => x.slice(0, 60)))].slice(0, n);
  const out = { types: list(f.types, 40).filter((x) => /^[a-z]+$/.test(x)), layers: list(f.layers, 100), text: typeof f.text === 'string' ? f.text.replace(/[\u0000-\u001f]/g, '').trim().slice(0, 120) : '' };
  return out.types.length || out.layers.length || out.text ? out : undefined;
}

const leftOut = (m, f, name) => {
  if (!f) return false;
  if (f.types?.includes(m.type)) return true;
  if (f.layers?.includes(m.layer || '')) return true;
  const words = String(f.text || '').toLowerCase().split(',').map((w) => w.trim()).filter(Boolean);
  if (!words.length) return false;
  const hay = [m.subject, name(m), m.type, m.label, m.layer].map((x) => String(x || '').toLowerCase());
  return words.some((w) => hay.some((h) => h.includes(w)));
};

export function legendKinds(markups, { sheet, scope = 'sheet', name = (m) => m.type } = {}) {
  const types = new Map(), layers = new Map();
  for (const m of markups) {
    if (SKIP.has(m.type) || m.locked) continue;
    if (scope !== 'set' && m.sheet !== sheet) continue;
    const ty = types.get(m.type) || { type: m.type, name: name(m), n: 0 }; ty.n++; types.set(m.type, ty);
    const ly = layers.get(m.layer || '') || { layer: m.layer || '', n: 0 }; ly.n++; layers.set(m.layer || '', ly);
  }
  return { types: [...types.values()].sort((a, b) => a.name.localeCompare(b.name)), layers: [...layers.values()].sort((a, b) => a.layer.localeCompare(b.layer)) };
}

export function legendRows(markups, { sheet, scope = 'sheet', name = (m) => m.type, filter } = {}) {
  const by = new Map();
  for (const m of markups) {
    if (SKIP.has(m.type) || m.locked) continue;
    if (scope !== 'set' && m.sheet !== sheet) continue;
    if (leftOut(m, filter, name)) continue;
    const label = (m.subject || name(m)).trim() || name(m);
    const color = m.style?.color || '#000000';
    const k = label + '\u0000' + color + '\u0000' + m.type;
    const n = m.type === 'count' ? (m.pts?.length || 0) : 1;
    const r = by.get(k);
    if (r) r.n += n; else by.set(k, { label, color, type: m.type, n });
  }
  return [...by.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).slice(0, 40);
}

export const rowsKey = (rows) => rows.map((r) => r.label + ':' + r.color + ':' + r.type + ':' + r.n).join('|');
