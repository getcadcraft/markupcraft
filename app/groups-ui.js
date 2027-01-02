/* SPDX-License-Identifier: Apache-2.0 */
/**
 * groups-ui.js: Group, Ungroup and renaming a group of markups (NOTES.2, proposed). The model is groups.js; picking a group
 * on the sheet is draw-ui.js, its rows are markup-list-ui.js and notes-ui.js, its one tag is notes-ui.js.
 *
 *   mountGroups({ ST, store, status, dialog, refreshAll, refreshSelection }) → { group(), ungroup(), rename(memberId), panel(list) }
 */
import { t } from './i18n.js';
import { el } from './ui-util.js';
import { makeGroup, ungroup as apart, renameGroup, canGroup, canUngroup, groupsOf, withMembers, heldByLayer, lockBars } from './groups.js';

export function mountGroups({ ST, store, status, dialog, refreshAll, refreshSelection }) {
  const nameOf = (g) => g.name || t('grp.unnamed');

  function group() {
    const made = makeGroup(store, ST.sel, t('undo.group'), (n) => t('grp.name', { n }));
    if (!made) { status(t(lockBars(store, ST.sel) ? 'grp.locked' : 'grp.need')); return; }
    ST.sel = withMembers(store, ST.sel);
    refreshSelection();
    status(t('grp.done', { name: made.name, n: made.n }));
  }

  function ungroup() {
    const r = apart(store, ST.sel, t('undo.ungroup'));
    if (!r.n) { status(t(lockBars(store, ST.sel) ? 'grp.locked' : 'grp.none')); return; }
    refreshSelection();
    status(t('grp.ungrouped', { n: r.n }));
  }

  async function rename(memberId) {
    const g = groupsOf(store.everything()).get(memberId);
    if (!g) return;
    if (heldByLayer(store, g.members).size) { status(t('grp.held', { name: nameOf(g) })); return; }
    const input = el('input', { type: 'text', className: 'mc-input', id: 'mc-grp-name', maxlength: '80', value: g.name, dataset: { groupName: '' } });
    const r = await dialog({ title: t('grp.rename'), body: [el('label', { for: 'mc-grp-name' }, t('grp.rename.label')), input], submit: 'ok',
      buttons: [['cancel', t('dlg.cancel')], ['ok', t('grp.rename.ok'), 'btn-plot']],
      check: () => (input.value.trim() ? '' : t('grp.rename.empty')) });
    if (r.key !== 'ok' || !renameGroup(store, memberId, input.value, t('undo.group.name'))) return;
    refreshAll();
    status(t('grp.renamed', { name: input.value.trim() }));
  }

  /** The Properties lines for a selection that has to do with a group, or with making one; null otherwise. */
  function panel(list) {
    const all = groupsOf(store.everything()), ids = list.map((m) => m.id);
    const found = [...new Set(ids.map((id) => all.get(id)))];
    const g = found.length === 1 ? found[0] : null;   // every chosen markup is in this one group
    const whole = !!g && g.members.filter((m) => store.shown(m)).length <= ids.length;   // all that can be seen
    const held = !!g && heldByLayer(store, g.members).size > 0;
    const btn = (act, key, onclick) => el('button', { type: 'button', className: 'btn-line btn-sm-cc', dataset: { groupAct: act }, onclick }, t(key));
    const buttons = [
      canGroup(store, ids) ? btn('group', 'menu.group', group) : null,
      g && !whole && !held ? btn('select', 'grp.select', () => { ST.sel = withMembers(store, ids); refreshSelection(); }) : null,
      g && !held ? btn('rename', 'grp.rename', () => rename(ids[0])) : null,
      canUngroup(store, ids) ? btn('ungroup', 'menu.ungroup', ungroup) : null,
    ].filter(Boolean);
    if (!buttons.length && !held) return null;
    return el('div', { className: 'mc-flat', dataset: { groupPanel: '' } },
      g ? el('p', { className: 'mc-note' }, t(whole ? 'grp.is' : 'grp.part', { name: nameOf(g) })) : null,
      held ? el('p', { className: 'mc-note' }, t('grp.held', { name: nameOf(g) })) : null,
      el('div', { className: 'mc-actions' }, ...buttons));
  }

  return { group, ungroup, rename, panel };
}
