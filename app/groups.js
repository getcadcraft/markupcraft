/* SPDX-License-Identifier: Apache-2.0 */
/**
 * groups.js — groups of markups (NOTES.2, proposed): two or more markups on one sheet, picked and edited as one object. No DOM.
 *
 * A group is not an object of its own: each member carries `group: { id, name }` (model.js cleanGroup), so it is saved, undone,
 * carried through Live and pasted like any other field. Groups are flat (no group inside a group: grouping members of groups
 * makes one group of all of them). A group exists while two or more markups on one sheet carry its id; one markup left with an
 * id is a plain markup again (the field stays, so Undo brings the group back). Read-only and foreign markups are never members.
 *
 *   groupable(m)                          → may this markup be a member?
 *   groupsOf(markups)                     → Map markup id → { key, id, name, sheet, members } (groups of two or more among them)
 *   withMembers(store, ids)               → Set: those ids and every other member of their groups
 *   heldByLayer(store, markups)           → Set of member ids whose group has a member on a locked layer (not pickable)
 *   pickedWith(store, hits, from, inside) → the ids a drag picked, groups taken whole
 *   keptOnLock(store, ids)                → the chosen ids that stay chosen after a layer is locked
 *   canGroup(store, ids) · canUngroup(store, ids)  Group, Ungroup and Rename leave a markup on a locked layer alone
 *   lockBars(store, ids)                  → is one of those markups, or a member of its group, on a locked layer?
 *   makeGroup(store, ids, label, nameFor) → { id, name, n } | null                                   one undo step
 *   ungroup(store, ids, label)            → { groups, n }                                            one undo step
 *   renameGroup(store, memberId, name, label) → boolean                                              one undo step
 *   regroup(markups)                      → the same new markups (a paste), their groups given ids of their own
 *   joinPdfGroups(links)                  → another program's PDF groups (/IRT with /RT /Group): [[markup, primary]]
 */

import { newId, cleanGroup } from './model.js';

export const groupable = (m) => !!m && m.type !== 'foreign' && !m.locked;
const gidOf = (m) => (groupable(m) ? cleanGroup(m.group)?.id || '' : '');
const keyOf = (m) => { const id = gidOf(m); return id ? m.sheet + '\n' + id : ''; };

/** Every group among these markups (two or more members), by member id. */
export function groupsOf(markups) {
  const by = new Map();
  for (const m of markups) {
    const key = keyOf(m);
    if (!key) continue;
    const g = by.get(key);
    if (g) g.members.push(m);
    else by.set(key, { key, ...cleanGroup(m.group), sheet: m.sheet, members: [m] });
  }
  const out = new Map();
  for (const g of by.values()) if (g.members.length > 1) for (const m of g.members) out.set(m.id, g);
  return out;
}

/**
 * Those ids and the other members of their groups. A member that cannot be seen (a hidden layer, hidden notes) is not added, so
 * Move, Delete and the rest never change what is out of sight; `hidden: true` takes every member.
 */
export function withMembers(store, ids, { hidden = false } = {}) {
  const out = new Set(ids);
  const keys = new Set();
  for (const id of out) { const m = store.get(id); const k = m ? keyOf(m) : ''; if (k) keys.add(k); }
  if (keys.size) for (const m of store.everything()) if (keys.has(keyOf(m)) && (hidden || store.shown(m))) out.add(m.id);
  return out;
}

const onLocked = (store, m) => !!m?.layer && store.layerState(m.layer).locked;
/** Group, Ungroup and Rename write to every member, so a locked layer under any of them bars the command. */
export const lockBars = (store, ids) => [...withMembers(store, ids, { hidden: true })].some((id) => onLocked(store, store.get(id)));

/** A group with a member on a locked layer is locked as a whole: moving the others would pull it apart. */
export function heldByLayer(store, markups) {
  const held = new Set();
  for (const [id, g] of groupsOf(markups)) if (g.members.some((m) => onLocked(store, m))) held.add(id);
  return held;
}

/** The chosen markups that stay chosen once a layer is locked: not those on it, nor a member of a group it now holds. */
export function keptOnLock(store, ids) {
  const held = heldByLayer(store, store.everything());
  return [...ids].filter((id) => store.open(store.get(id) || {}) && !held.has(id));
}

/** What a list may take of a whole group: nothing when a member is on a locked layer, else the members that can be seen (all of
 *  them when none can). */
export function pickFromList(store, ids) {
  if (heldByLayer(store, ids.map((id) => store.get(id)).filter(Boolean)).size) return [];
  const seen = ids.filter((id) => store.shown(store.get(id)));
  return seen.length ? seen : ids;
}

/** What a window or lasso picked. A drag that must hold things inside takes a group only when it holds every member it could pick. */
export function pickedWith(store, hits, from, inside) {
  const got = new Set(hits.map((m) => m.id));
  if (inside) {
    const groups = groupsOf(from);
    const part = [...got].filter((id) => groups.has(id) && !groups.get(id).members.every((m) => got.has(m.id)));
    for (const id of part) got.delete(id);
  }
  return withMembers(store, got);
}

/** The markups Group would take: the chosen ones on one sheet and the other members of their groups. */
function toGroup(store, ids) {
  const chosen = [...ids].map((id) => store.get(id)).filter(groupable);
  if (chosen.some((m) => m.sheet !== chosen[0].sheet)) return [];
  return [...withMembers(store, chosen.map((m) => m.id), { hidden: true })].map((id) => store.get(id));   // regrouping splits no group
}
export function canGroup(store, ids) {
  const list = toGroup(store, ids);
  return list.length > 1 && !list.some((m) => onLocked(store, m)) && !(keyOf(list[0]) && list.every((m) => keyOf(m) === keyOf(list[0])));   // not already exactly one group
}
export function canUngroup(store, ids) {
  const all = store.everything(), groups = groupsOf(all), held = heldByLayer(store, all);
  return [...ids].some((id) => groups.has(id) && !held.has(id));
}

/** Group the chosen markups. `nameFor(n)` words the nth default name ("Group 3"). */
export function makeGroup(store, ids, label, nameFor) {
  if (!canGroup(store, ids)) return null;
  const list = toGroup(store, ids);
  const taken = new Set(store.everything().map((m) => cleanGroup(m.group)?.name));
  let n = 1;
  while (taken.has(nameFor(n))) n++;
  const group = { id: newId(), name: nameFor(n) };
  store.change(label, (tx) => { for (const m of list) tx.update(m.id, { group }, { touch: false }); });
  return { ...group, n: list.length };
}

/** Take apart every group a chosen markup belongs to. */
export function ungroup(store, ids, label) {
  const groups = groupsOf(store.everything());
  const found = new Set([...ids].map((id) => groups.get(id)).filter((g) => g && !g.members.some((m) => onLocked(store, m))));
  const list = [...found].flatMap((g) => g.members);
  if (list.length) store.change(label, (tx) => { for (const m of list) tx.update(m.id, { group: null }, { touch: false }); });
  return { groups: found.size, n: list.length };
}

export function renameGroup(store, memberId, name, label) {
  const g = groupsOf(store.everything()).get(memberId);
  if (!g || g.members.some((m) => onLocked(store, m))) return false;
  const group = cleanGroup({ id: g.id, name });
  if (!group.name || group.name === g.name) return false;
  store.change(label, (tx) => { for (const m of g.members) tx.update(m.id, { group }, { touch: false }); });
  return true;
}

/** Copies are a new group, not more members of the copied one; a single copied member is a plain markup. */
export function regroup(markups) {
  const groups = groupsOf(markups);
  const ids = new Map();
  for (const m of markups) {
    const g = groups.get(m.id);
    if (!g) { m.group = undefined; continue; }
    if (!ids.has(g.key)) ids.set(g.key, newId());
    m.group = { id: ids.get(g.key), name: g.name };
  }
  return markups;
}

/**
 * Groups made by another program: each link is [markup, the markup its /IRT names with /RT /Group]. A markup that already has
 * a group (our own data) keeps it.
 */
export function joinPdfGroups(links) {
  const up = new Map(links);
  for (const [m, first] of links) {
    let primary = first, n = 0;
    while (up.has(primary) && up.get(primary) !== primary && n++ < 50) primary = up.get(primary);
    if (m === primary || !groupable(m) || !groupable(primary) || m.sheet !== primary.sheet || cleanGroup(m.group)) continue;
    primary.group = cleanGroup(primary.group) || { id: newId(), name: '' };
    m.group = { ...primary.group };
  }
}
