/* SPDX-License-Identifier: Apache-2.0 */
/**
 * text-edit-ui.js: markupcraft.js's 5 bindings for this topic, moved out of init() unchanged (0.11 PERF.71 round two, perf-finish-11 r2; no behaviour change). ST is init()'s state object (tools/perf/main-state.mjs).
 * mountTextEdit(ctx) is called once by init(); ctx carries what the closure shared with this code: values by name, and
 * accessors for the variables init() assigns (read and written as ctx.<name>, exactly as the closure's own variable was).
 */
import { clone, roughBox } from './model.js';
import { t } from './i18n.js';
import { SCREEN_FONT, wrapText, textWidth } from './font.js';
import { CSS_FAMILY } from './font-faces.js';
import { frame as textFrame, shapes } from './shapes.js';

const isBox = (m) => m.type === 'text' || m.type === 'callout';

/** What the words of a text box or callout take up on the sheet, as drawn. The empty end of a wide box is not counted: it may hang over the edge. `bare`: nor is its empty bottom. */
function wordsBox(m, bare = false) {
  const it = shapes(m).find((x) => x.k === 'text'), f = textFrame(it.rot, it.box);
  const w = Math.min(f.W, 2 * it.pad + it.lines.reduce((a, l) => Math.max(a, textWidth(l, it.size, it.bold, it.face, it.italic)), 0));
  const h = Math.max(bare ? 0 : f.H, 2 * it.pad + it.size * (1 + (it.lines.length - 1) * it.lh));
  const far = [0, 1].map((i) => f.o[i] + f.u[i] * w + f.v[i] * h);
  return [Math.min(f.o[0], far[0]), Math.min(f.o[1], far[1]), Math.max(f.o[0], far[0]), Math.max(f.o[1], far[1])];
}

/**
 * Where a finished text box or callout goes so that its words stay on the sheet: { rect, off: is part of them still off it }.
 * `placed` is where the person put it ([x0, y0, x1, y1]; a click is a point). Beside the sheet it stays there (wholly on the pasteboard
 * nothing of it is cut), and it is not moved back from an edge it was placed across. Half a point is no crossing: a saved file rounds.
 */
function keepOnSheet(m, placed, page) {
  const words = wordsBox(m), bare = wordsBox(m, true), down = textFrame(m.rot || 0, m.rect).v, rect = [...m.rect];
  const beside = (b) => [0, 1].some((i) => b[i] > page[i + 2] || b[i + 2] < page[i]);
  if (beside(placed)) return { rect, off: !beside(roughBox(m)) };
  let off = false;
  for (const i of [0, 1]) {
    const lo = page[i], hi = page[i + 2], under = lo - words[i], over = words[i + 2] - hi;
    if (under <= 0.5 && over <= 0.5) continue;
    const fits = words[i + 2] - words[i] <= hi - lo && placed[i] >= lo - 0.5 && placed[i + 2] <= hi + 0.5;
    const by = under > 0 ? under : -over, tip = m.type === 'callout' && m.pts?.[0], j = 1 - i;
    // a callout moves only up or down as it reads, and never over what it points at (its box may be right above or below that)
    const covers = tip && (!down[i] || (tip[j] >= rect[j] && tip[j] <= rect[j + 2] && tip[i] >= words[i] + by && tip[i] <= words[i + 2] + by));
    if (!fits || covers) { off ||= bare[i] < lo - 0.5 || bare[i + 2] > hi + 0.5; continue; }
    rect[i] += by; rect[i + 2] += by;
  }
  return { rect, off };
}

export function mountTextEdit(ctx) {
  const { ST, ui, store, view, status, commitNew, tabTo, refreshAll } = ctx;

  // ---- text editing (a textarea over the markup) ----
  // `placed`: where the person put a new one, when that is not the whole box (a click: the box round it is the app's)
  function startEdit(m, isNew = false, placed = null) {
    commitEdit();
    const field = m.type === 'note' ? 'comment' : m.type === 'stamp' || !m.rect ? null : 'text';   // no box to type in (a line, a measurement): Properties has its comment
    if (!field) { tabTo('props'); return; }
    ST.editing = { m: clone(m), isNew, field, placed: placed || (!isNew && isBox(m) ? wordsBox(m) : m.rect) };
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
    const f = textFrame(m.rot || 0, m.rect);
    const pad = m.type === 'text' ? 3 : 4;
    const lines = wrapText(ui.edit.value, m.style.fontSize, f.W - 2 * pad, m.style.bold === true, m.style.face, m.style.italic === true);
    const need = m.style.fontSize + (lines.length - 1) * m.style.fontSize * 1.2 + 2 * pad + m.style.fontSize * 0.3;
    if (need > f.H) { m.rect = growDown(m, need); positionEditor(); }
  });
  ui.edit.addEventListener('blur', () => setTimeout(() => { if (ST.editing && document.activeElement !== ui.edit) commitEdit(); }, 0));

  function growDown(m, H) {
    const f = textFrame(m.rot || 0, m.rect);
    const [x0, y0, x1, y1] = m.rect;
    const dv = H - f.H;
    // extend along v (down on screen)
    if (f.v[1] === -1) return [x0, y0 - dv, x1, y1];
    if (f.v[1] === 1) return [x0, y0, x1, y1 + dv];
    if (f.v[0] === 1) return [x0, y0, x1 + dv, y1];
    return [x0 - dv, y0, x1, y1];
  }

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
    if (value && page && !note && isBox(ed.m)) {   // the box grew down as it was typed in: back onto the sheet if the words went past an edge
      const was = ed.m.rect, { rect, off } = keepOnSheet({ ...ed.m, text: value }, ed.placed, page);
      ed.m.rect = rect;
      said = off ? t('edit.off_sheet') : rect.some((v, i) => v !== was[i]) ? t('edit.moved') : '';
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
