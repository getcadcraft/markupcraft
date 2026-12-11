/* SPDX-License-Identifier: Apache-2.0 */
/**
 * replace-ui.js: the dialog of Pages › Replace pages from a PDF… (FX.848). Browser only; pages-ui.js runs the replace itself.
 *
 *   askReplace({ dialog, pdfjs, docOptions, bytes, name, what, old, sizeLabel })
 *     → { indices, keep } (0-based pages of the other PDF, and whether the markups stay) or null.
 *
 * The other PDF is shown as a grid of page thumbnails (drawn as they scroll into view, one at a time, so a big PDF opens at once)
 * beside a "pages" box ("2", "1-3, 5", "all"): clicking thumbnails writes the box, typing in the box marks the thumbnails.
 * Click = that page only, Ctrl/Cmd+click = add or remove, Shift+click = a range. `old` is the run being replaced:
 * [{ view, rotate, userUnit, title }]. Markups stay by default when the first chosen page is the same size as the page it replaces.
 */
import { el } from './ui-util.js';
import { t } from './i18n.js';
import { View } from './view.js';
import { parsePageList } from './pages.js';
import { closePdf } from './pdf-read.js';

/** Same visible box (0.5 pt), turn and unit: what keeps markups and the scale in place. */
export function sameBox(a, b) {
  if (!a || !b) return false;
  const v = (p) => p.view || [0, 0, p.width, p.height];
  const x = v(a), y = v(b);
  return (((a.rotate || 0) % 360) + 360) % 360 === (((b.rotate || 0) % 360) + 360) % 360 && Math.abs((a.userUnit || 1) - (b.userUnit || 1)) < 1e-6 && x.every((n, i) => Math.abs(n - y[i]) <= 0.5);
}

/** "1-3, 5" for 0-based indices. */
export function rangeText(idx) {
  const v = [...idx].sort((a, b) => a - b).map((k) => k + 1), out = [];
  for (let k = 0; k < v.length; k++) { let j = k; while (j + 1 < v.length && v[j + 1] === v[j] + 1) j++; out.push(j > k ? v[k] + '-' + v[j] : String(v[k])); k = j; }
  return out.join(', ');
}

export async function askReplace({ dialog, pdfjs, docOptions, bytes, name, what, old, sizeLabel }) {
  let doc;
  try {
    doc = await pdfjs.getDocument({ data: bytes.slice(), isEvalSupported: false, enableScripting: false, ...(docOptions || {}) }).promise;
  } catch (e) {
    if (e?.name === 'PasswordException') throw new Error(t('open.err.password', { file: name }));
    throw new Error(t('open.err.read', { file: name, error: e?.message || t('open.err.unknown') }));
  }
  const n = doc.numPages;
  const run = old.length;
  let picked = new Set(n === 1 ? [0] : n === run ? [...Array(n).keys()] : [0]);
  let anchor = [...picked][0] ?? 0;
  let keepTouched = false;
  const infoCache = new Map();
  const infoOf = async (i) => {
    if (!infoCache.has(i)) { const pg = await doc.getPage(i + 1); infoCache.set(i, { view: [...pg.view], rotate: ((pg.rotate % 360) + 360) % 360, userUnit: pg.userUnit || 1 }); pg.cleanup(); }
    return infoCache.get(i);
  };

  const input = el('input', { type: 'text', className: 'mc-input', id: 'mc-dlg-replace-pages', autocomplete: 'off', value: rangeText([...picked]) });
  const grid = el('div', { className: 'mc-rep-grid', role: 'group', 'aria-label': t('replace.grid') });
  const keep = el('input', { type: 'checkbox', id: 'mc-dlg-replace-keep', className: 'mc-check' });
  const keepNote = el('p', { className: 'mc-muted mc-rep-note' });
  const sum = el('p', { className: 'mc-muted mc-rep-sum', 'aria-live': 'polite' });
  const cells = [];
  const queue = [];
  let busy = false, closed = false;
  const pump = async () => {
    if (busy) return;
    busy = true;
    while (queue.length && !closed) {
      const c = queue.shift();
      if (!c.isConnected) continue;
      try {
        const pg = await doc.getPage(+c.dataset.i + 1);
        await View.thumb(pg, c, 72, 96, Math.min(2, window.devicePixelRatio || 1));
        c.classList.add('is-ready');
        pg.cleanup();
      } catch { /* closed meanwhile */ }
    }
    busy = false;
  };
  const watcher = new IntersectionObserver((entries) => {
    for (const en of entries) if (en.isIntersecting) { watcher.unobserve(en.target); queue.push(en.target); }
    pump();
  }, { root: grid, rootMargin: '120px' });

  for (let i = 0; i < n; i++) {
    const canvas = el('canvas', { className: 'mc-thumb', dataset: { i: String(i) }, 'aria-hidden': 'true' });
    const b = el('button', { type: 'button', className: 'mc-rep-cell', dataset: { i: String(i) }, 'aria-pressed': 'false', 'aria-label': t('replace.page', { n: i + 1 }) },
      el('span', { className: 'mc-thumb-box' }, canvas), el('span', { className: 'mc-rep-no' }, String(i + 1)));
    b.addEventListener('click', (e) => {
      if (e.shiftKey && anchor !== null) { const [a, z] = [Math.min(anchor, i), Math.max(anchor, i)]; picked = new Set(e.ctrlKey || e.metaKey ? [...picked] : []); for (let k = a; k <= z; k++) picked.add(k); }
      else if (e.ctrlKey || e.metaKey) { if (picked.has(i)) picked.delete(i); else picked.add(i); anchor = i; }
      else { picked = new Set([i]); anchor = i; }
      input.value = rangeText([...picked]);
      show(true);
    });
    cells.push(b);
    grid.append(b);
    watcher.observe(canvas);
  }

  let version = 0;
  /** Marks the thumbnails and says what will happen; sets the keep box from the sizes until the person has touched it. */
  async function show(fromGrid) {
    const mine = ++version;
    cells.forEach((b, i) => b.setAttribute('aria-pressed', picked.has(i) ? 'true' : 'false'));
    const idx = [...picked].sort((a, b) => a - b);
    if (!idx.length) { sum.textContent = t('replace.none'); keepNote.textContent = ''; return; }
    sum.textContent = t('replace.sum', { what, n: idx.length, file: name });
    const first = await infoOf(idx[0]);
    if (mine !== version) return;
    const pairwise = idx.length === run;
    const checks = pairwise ? await Promise.all(idx.map(async (k, j) => sameBox(old[j], await infoOf(k)))) : [sameBox(old[0], first)];
    if (mine !== version) return;
    const match = checks.every(Boolean);
    if (!keepTouched) keep.checked = match;
    const z = { a: sizeLabel(old[0]), b: sizeLabel(first) };
    keepNote.textContent = match ? t('replace.keep.same') : t(keep.checked ? 'replace.keep.diff_on' : 'replace.keep.diff', z);
    keep.dataset.match = match ? '1' : '0';
  }
  input.addEventListener('input', () => {
    const p = parsePageList(/^\s*all\s*$/i.test(input.value) ? '1-' : input.value, n);
    if (p.indices) { picked = new Set(p.indices); anchor = p.indices[0] ?? null; show(false); }
  });
  keep.addEventListener('change', () => { keepTouched = true; show(false); });

  show(false);
  let out = null;
  const all = el('button', { type: 'button', className: 'btn-line btn-sm-cc', onclick: () => { picked = new Set([...Array(n).keys()]); anchor = 0; input.value = rangeText([...picked]); show(true); } }, t('replace.all'));
  const r = await dialog({
    title: t('replace.title'),
    text: t('replace.intro', { what, file: name, n }),
    body: [
      el('label', { className: 'mc-k', for: 'mc-dlg-replace-pages' }, t('pages.ask.label', { n })),
      el('div', { className: 'mc-rep-row' }, input, all),
      grid,
      sum,
      el('label', { className: 'mc-rep-keep' }, keep, ' ', t('replace.keep')),
      keepNote,
    ],
    buttons: [['cancel', t('dlg.cancel')], ['ok', t('replace.ok'), 'btn-plot']], submit: 'ok',
    check: () => {
      const p = parsePageList(/^\s*all\s*$/i.test(input.value) ? '1-' : input.value, n);
      if (p.error) return p.error;
      out = { indices: p.indices.sort((a, b) => a - b), keep: keep.checked };
      return '';
    },
  });
  closed = true;
  watcher.disconnect();
  await closePdf(doc);
  return r.key === 'ok' ? out : null;
}
