/* SPDX-License-Identifier: Apache-2.0 */
/**
 * text-edit-ui.js: markupcraft.js's 5 bindings for this topic, moved out of init() unchanged (0.11 PERF.71 round two, perf-finish-11 r2; no behaviour change). ST is init()'s state object (tools/perf/main-state.mjs).
 * mountTextEdit(ctx) is called once by init(); ctx carries what the closure shared with this code: values by name, and
 * accessors for the variables init() assigns (read and written as ctx.<name>, exactly as the closure's own variable was).
 */
import { clone } from './model.js';
import { t } from './i18n.js';
import { SCREEN_FONT } from './font.js';
import { CSS_FAMILY } from './font-faces.js';
import { isBox, wordsBox, keepOnSheet, grownBox, besideBox } from './text-fit.js';

export function mountTextEdit(ctx) {
  const { ST, ui, store, view, status, commitNew, tabTo, refreshAll } = ctx;

  // ---- text editing (a textarea over the markup) ----
  // `placed`: where the person put a new one, when that is not the whole box (a click: the box round it is the app's); `rect`: the box before anything is typed
  function startEdit(m, isNew = false, placed = null) {
    commitEdit();
    const field = m.type === 'note' ? 'comment' : m.type === 'stamp' || !m.rect ? null : 'text';   // no box to type in (a line, a measurement): Properties has its comment
    if (!field) { tabTo('props'); return; }
    ST.editing = { m: clone(m), isNew, field, rect: m.rect, placed: placed || (!isNew && isBox(m) ? wordsBox(m) : m.rect) };
    if (!isNew) { view.hidden = new Set([m.id]); }
    const ta = ui.edit;
    ta.value = m[field] || '';
    ta.hidden = false;
    ta.dataset.type = m.type;
    positionEditor();
    view.invalidate(true);
    ta.focus();
    ta.setSelectionRange(ta.value.length, ta.value.length);
    status(m.type === 'note' ? t('edit.note') : t('edit.text'));
  }
  function positionEditor() {
    if (!ST.editing) return;
    const m = ST.editing.m, ta = ui.edit;
    let r;
    if (m.type === 'note') {
      const [x, y] = view.toScreen(m.pts[0]);
      r = [x + 26, y, 260, 110];
      ta.style.fontSize = '';
      ta.style.color = '';
      ta.classList.add('is-note');
    } else {
      const a = view.toScreen([m.rect[0], m.rect[1]]), b = view.toScreen([m.rect[2], m.rect[3]]);
      const x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]);
      r = [x, y, Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])];
      const px = m.style.fontSize * view.z;
      ta.style.fontSize = Math.max(9, px) + 'px';
      ta.style.lineHeight = '1.2';
      ta.style.color = view.color(m.style.textColor || m.style.color, {});
      ta.style.fontFamily = CSS_FAMILY[m.style.face] || SCREEN_FONT;   // the markup's own face while it is typed (FX.960)
      ta.style.fontWeight = m.style.bold ? '700' : '400';
      ta.style.fontStyle = m.style.italic ? 'italic' : 'normal';
      ta.classList.remove('is-note');
      ta.style.padding = Math.max(1, (m.type === 'text' ? 3 : 4) * view.z) + 'px';
    }
    ta.style.left = r[0] + 'px'; ta.style.top = r[1] + 'px';
    ta.style.width = Math.max(120, r[2]) + 'px'; ta.style.height = Math.max(m.type === 'note' ? 80 : 24, r[3]) + 'px';
  }
  ui.edit.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelEdit(); }
    else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); commitEdit(); }
    e.stopPropagation();
  });
  ui.edit.addEventListener('input', () => {
    if (!ST.editing || ST.editing.m.type === 'note') return;
    // grow the box downward as the text wraps
    const m = ST.editing.m;
    const rect = grownBox(m, ui.edit.value);
    if (rect !== m.rect) { m.rect = rect; positionEditor(); }
  });
  ui.edit.addEventListener('blur', () => setTimeout(() => { if (ST.editing && document.activeElement !== ui.edit) commitEdit(); }, 0));

  function commitEdit() {
    if (!ST.editing) return;
    const ed = ST.editing;
    ST.editing = null;
    ui.edit.hidden = true;
    view.hidden = null;
    const value = ui.edit.value.replace(/\s+$/, '');
    let said = '';
    const page = view.page?.key === ed.m.sheet ? view.page.view : null;
    const note = ed.m.scope || (ed.isNew && store.defaultScope);   // drawn past the sheet's edge too: nothing of it is cut
    const had = { ...ed.m, rect: ed.rect };
    if (!note && store.notesShown && store.offPage?.(had)) {   // wholly on the pasteboard it is a note (with the notes hidden, its words would go out of sight as they are finished)
      if (!store.offPage({ ...ed.m })) {   // the box grew onto the sheet as it was typed in
        const { rect, moved } = besideBox(had, value, store.offPage);
        ed.m.rect = rect;
        said = moved ? t('edit.moved_beside') : '';
      }
    } else if (value && page && !note && isBox(ed.m)) {   // the box grew down as it was typed in: back onto the sheet if the words went past an edge
      const { rect, moved, off } = keepOnSheet({ ...ed.m, text: value }, ed.placed, page);
      ed.m.rect = rect;
      said = off ? t('edit.off_sheet') : moved ? t('edit.moved') : '';
    }
    if (ed.isNew) {
      if (!value && ed.m.type !== 'note') { status(t('edit.empty', { type: ctx.tlow(ed.m.type) })); view.invalidate(true); return; }
      commitNew({ ...ed.m, [ed.field]: value });
    } else if (value !== (store.get(ed.m.id)?.[ed.field] || '') || (isBox(ed.m) && JSON.stringify(ed.m.rect) !== JSON.stringify(store.get(ed.m.id)?.rect))) {
      // a shape's words are not drawn: only the field grew with them, and the shape keeps its size
      store.change(t('undo.edit_text'), (tx) => tx.update(ed.m.id, { [ed.field]: value, ...(isBox(ed.m) ? { rect: ed.m.rect } : {}) }));
      refreshAll();
    } else said = '';
    status(said);
    view.invalidate(true);
    ui.over.focus({ preventScroll: true });
  }
  function cancelEdit() {
    if (!ST.editing) return;
    ST.editing = null;
    ui.edit.hidden = true;
    view.hidden = null;
    view.invalidate(true);
    status('');
    ui.over.focus({ preventScroll: true });
  }

  return { startEdit, positionEditor, commitEdit };
}
