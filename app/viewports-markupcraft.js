/* SPDX-License-Identifier: Apache-2.0 */
/**
 * viewports-markupcraft.js — four views of the open sheet at once (0.12 FX.306; the Multi-view interface style, map
 * docs/apps/app-workspace.md § Rhino). Same idea as modelcraft/dev/viewports-mc.js, for a flat sheet.
 *
 * The stage (the view's own drawing area) splits 2 × 2 with panes.js's geometry (the canonical split-screen code, used unchanged). ONE pane is
 * active and is the app's real view: the two canvases (BASE + OVER) are moved over its quadrant with inline `!important` styles, so every tool,
 * pick, snap, key and the pointer maths work as in a single view (View.resize reads the BASE canvas's box, see View.sizeEl). The other
 * three are plain canvases painted from the view itself: the sheet's low-resolution picture (View.low, ≤ 2400 px) at once, then a crisp
 * pdf.js render of each pane at its own zoom (renderCrisps, 300 ms after the panes settle, one pane at a time, the same render call as
 * View.renderCrisp, kept per pane until its view, the sheet or the sheet's picture changes) and every saved markup (the view's own onBase
 * painter, run with the pane's z / ox / oy swapped in for that call). A click or Enter on a pane makes it active: the active pane's view is saved,
 * the clicked pane's becomes the view's.
 *
 * Start: pane 1 (top left, active) = the whole sheet fitted; panes 2–4 = the top-right, bottom-left and bottom-right of the sheet at twice
 * the fitted zoom (the corners are where drawings keep their detail and title block). Why not four copies of the fit: a split of identical
 * views shows nothing; one overview and three close-ups is what the person comes to the split for. A different sheet reseeds the three.
 * Scroll mode (a column of pages) and Compare draw the active pane only; the other panes keep the open sheet's picture.
 *
 *   createViewports({ stage, base, over, view, t })
 *     .set('four' | 'single')   the layout's way in and out; leaving gives back the view the sheet had before
 *     .activate(i)  .layout  .active  .count (views on screen: 1 or 4)
 *   The View calls `view.panes.draw()` after each base redraw and `view.sizeEl` is the BASE canvas while split.
 */
import { paneRects } from './panes.js';

const PRESET = [null, [0.75, 0.25, 2], [0.25, 0.75, 2], [0.75, 0.75, 2]];   // [fx, fy of the sheet, zoom × fitted]; pane 0 = whole sheet

export function createViewports({ stage, base, over, view, t = (k) => k }) {
  let layout = 'single', active = 0, home = null, pageKey = null;
  const saved = [null, null, null, null];   // each pane's { z, ox, oy } (the active pane's lives in the view)
  let panes = [], frame = null, labels = [], ro = null;
  const SIDES = ['left', 'top', 'width', 'height', 'right', 'bottom', 'inset'];

  const size = () => {
    const A = stage.getBoundingClientRect();
    const R = paneRects('4', 0.5, 0.5, Math.max(2, A.width), Math.max(2, A.height));
    return { R, w: R[0].w, h: R[0].h };
  };
  const place = (n, r) => { n.style.setProperty('inset', 'auto', 'important'); for (const [k, v] of [['left', r.x], ['top', r.y], ['width', r.w], ['height', r.h]]) n.style.setProperty(k, v + 'px', 'important'); };

  /** Where pane i starts for the open sheet: i = 0 the fitted whole sheet, others a close-up. */
  function seed(i, w, h) {
    const fz = Math.max(0.01, Math.min((w - 32) / view.vpw, (h - 32) / view.vph));
    const p = PRESET[i];
    if (!p) return { z: fz, ox: (w - view.vpw * fz) / 2, oy: (h - view.vph * fz) / 2 };
    const z = fz * p[2];
    return { z, ox: w / 2 - p[0] * view.vpw * z, oy: h / 2 - p[1] * view.vph * z };
  }
  function reseed() {
    if (!view.page) return;
    const { w, h } = size();
    pageKey = view.page.key;
    for (let i = 0; i < 4; i++) if (i !== active) saved[i] = seed(i, w, h);
  }

  function layoutAll() {
    if (layout !== 'four') return;
    const { R } = size();
    place(base, R[active]); place(over, R[active]);
    for (const p of panes) place(p.box, R[p.i]);
    place(frame, R[active]);
    labels.forEach((l, i) => { l.style.left = R[i].x + 8 + 'px'; l.style.top = R[i].y + 6 + 'px'; });
    stage.style.setProperty('--mv-x', R[active].x + 'px'); stage.style.setProperty('--mv-y', R[active].y + 'px');
    view.resize();
    paintOthers();
  }

  function build() {
    teardown();
    frame = document.createElement('div'); frame.className = 'mc-mv-frame'; stage.append(frame);
    for (let i = 0; i < 4; i++) {
      const l = document.createElement('div'); l.className = 'mc-mv-label'; l.textContent = t('ui.vp.view', { n: i + 1 }); l.dataset.pane = String(i); stage.append(l); labels.push(l);
    }
    for (let i = 0; i < 4; i++) {
      const box = document.createElement('div'); box.className = 'mc-mv-pane'; box.dataset.pane = String(i); box.setAttribute('role', 'button'); box.tabIndex = 0;
      box.setAttribute('aria-label', t('ui.vp.activate', { view: t('ui.vp.view', { n: i + 1 }) }));
      const canvas = document.createElement('canvas'); box.append(canvas);
      box.addEventListener('pointerdown', (e) => { e.preventDefault(); activate(i); });
      box.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); activate(i); } });
      stage.append(box);
      panes.push({ i, box, canvas, ctx: canvas.getContext('2d') });
    }
    syncActive();
  }
  function teardown() {
    for (const p of panes) p.box.remove();
    for (const l of labels) l.remove();
    frame?.remove(); frame = null; panes = []; labels = [];
  }
  function syncActive() {
    for (const p of panes) p.box.hidden = p.i === active;
    labels.forEach((l, i) => l.classList.toggle('is-active', i === active));
    layoutAll();
  }

  /** The inactive panes: the desk, the sheet's low-resolution picture, the saved markups, at each pane's own view. */
  function paintOthers() {
    if (layout !== 'four') return;
    if (view.page && view.page.key !== pageKey) reseed();
    const { w, h } = size(), dpr = view.dpr;
    const keep = { z: view.z, ox: view.ox, oy: view.oy, w: view.w, h: view.h };
    try {
      for (const p of panes) {
        if (p.i === active) continue;
        const c = p.canvas, W = Math.round(w * dpr), H = Math.round(h * dpr);
        if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
        const b = p.ctx; b.setTransform(1, 0, 0, 1, 0, 0);
        b.fillStyle = view.colors.desk; b.fillRect(0, 0, W, H);
        const s = saved[p.i];
        if (!view.page || !s) continue;
        b.setTransform(dpr, 0, 0, dpr, 0, 0);
        const pw = view.vpw * s.z, ph = view.vph * s.z;
        b.fillStyle = view.colors.paper; b.fillRect(s.ox, s.oy, pw, ph);
        b.save(); b.beginPath(); b.rect(s.ox, s.oy, pw, ph); b.clip();
        b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high';
        if (view.low) { const k = s.z / view.low.s; b.drawImage(view.low.canvas, s.ox, s.oy, view.low.canvas.width * k, view.low.canvas.height * k); }
        const cr = p.crisp;
        if (cr && cr.key === view.page.key && cr.low === view.low) { const q = s.z / cr.z; b.drawImage(cr.canvas, s.ox - cr.ox * q, s.oy - cr.oy * q, (cr.canvas.width / cr.dpr) * q, (cr.canvas.height / cr.dpr) * q); }
        view.z = s.z; view.ox = s.ox; view.oy = s.oy; view.w = w; view.h = h;   // the view's own painters read these
        view.onBase?.(b, view);
        b.restore();
        view.onBoard?.(b, view);
        b.strokeStyle = view.colors.line; b.lineWidth = 1; b.strokeRect(Math.round(s.ox) - 0.5, Math.round(s.oy) - 0.5, Math.round(pw) + 1, Math.round(ph) + 1);
      }
    } finally { view.z = keep.z; view.ox = keep.ox; view.oy = keep.oy; view.w = keep.w; view.h = keep.h; }
    clearTimeout(crispTimer); crispTimer = setTimeout(renderCrisps, 300);
  }

  /** A crisp picture of each inactive pane at its own zoom (pdf.js, like View.renderCrisp). Skipped in Scroll and Compare; a pane whose
   *  picture still matches its view is left alone, so this settles after one pass. A newer pass or leaving the split stops an older one. */
  let crispTimer = 0, crispRun = 0;
  async function renderCrisps() {
    const run = ++crispRun, proxy = view.proxy, page = view.page;
    if (layout !== 'four' || !proxy || !page || view.compare || view.strip) return;
    for (const p of panes) {
      if (run !== crispRun || layout !== 'four' || view.proxy !== proxy) return;
      const s = saved[p.i]; if (p.i === active || !s) continue;
      const { w, h } = size(), dpr = view.dpr, c0 = p.crisp;
      if (c0 && c0.key === page.key && c0.low === view.low && c0.z === s.z && c0.ox === s.ox && c0.oy === s.oy && c0.w === w && c0.h === h && c0.dpr === dpr) continue;
      const c = document.createElement('canvas'); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      try {
        await proxy.render({ canvas: c, canvasContext: c.getContext('2d', { willReadFrequently: view.themed }), viewport: view.vpOf(proxy, s.z * dpr),
          transform: [1, 0, 0, 1, s.ox * dpr, s.oy * dpr], annotationMode: view.annotMode(), background: '#ffffff' }).promise;
      } catch (e) { if (e?.name !== 'RenderingCancelledException') console.warn(e); return; }
      if (run !== crispRun || layout !== 'four' || view.proxy !== proxy) return;
      view.themeize(c);
      p.crisp = { canvas: c, key: page.key, low: view.low, z: s.z, ox: s.ox, oy: s.oy, w, h, dpr };
      paintOthers();
    }
  }

  function activate(i) {
    if (layout !== 'four' || i === active || i < 0 || i > 3) return;
    saved[active] = { z: view.z, ox: view.ox, oy: view.oy };
    const s = saved[i]; active = i;
    if (s) { view.z = s.z; view.ox = s.ox; view.oy = s.oy; }
    syncActive();
    view.update();
  }

  function set(next) {
    if (next === layout) return;
    if (next === 'four') {
      home = view.page ? { z: view.z, ox: view.ox, oy: view.oy, key: view.page.key } : null;
      layout = 'four'; active = 0; pageKey = null;
      stage.classList.add('mc-mv');
      view.panes = { draw: paintOthers }; view.sizeEl = base;
      build();
      if (view.page) { const { w, h } = size(); const s = seed(0, w, h); view.z = s.z; view.ox = s.ox; view.oy = s.oy; reseed(); }
      ro = new ResizeObserver(layoutAll); ro.observe(stage);
      view.update();
    } else {
      layout = 'single'; active = 0;
      crispRun++; clearTimeout(crispTimer);
      ro?.disconnect(); ro = null;
      view.panes = null; view.sizeEl = null;
      teardown();
      stage.classList.remove('mc-mv'); stage.style.removeProperty('--mv-x'); stage.style.removeProperty('--mv-y');
      for (const n of [base, over]) for (const k of SIDES) n.style.removeProperty(k);
      view.resize();
      if (home && view.page?.key === home.key) { view.z = home.z; view.ox = home.ox; view.oy = home.oy; view.update(); }
      home = null;
    }
  }

  return { set, activate, get layout() { return layout; }, get active() { return active; }, get count() { return layout === 'four' ? 4 : 1; } };
}
