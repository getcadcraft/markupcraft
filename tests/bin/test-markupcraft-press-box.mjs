#!/usr/bin/env node
/* SPDX-License-Identifier: Apache-2.0 */
/**
 * A press on the sheet that opens a box to type in must leave the focus in the box. The browser's own mousedown comes after
 * pointerdown (after the release, for a finger) and by default focuses what was pressed, so the note box closed at once,
 * an empty note was kept and the next keys picked tools. No browser here: the app's pointer, drawing and text-box modules
 * run on a stand-in page that sends the events in a browser's order and does what mousedown does by default.
 * Run: node bin/test-markupcraft-press-box.mjs
 */
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const load = (f) => import(pathToFileURL(path.join(REPO, 'public_html/assets/apps/markupcraft/dev', f)).href);
let pass = 0, fail = 0;
const ok = (c, m, x) => { if (c) pass++; else { fail++; console.log('FAIL ' + m + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const turn = () => new Promise((res) => setTimeout(res, 5));   // the box's blur waits a turn before it commits

const doc = { activeElement: null };
globalThis.document = doc;
globalThis.window = { markupcraft: {} };

function element(tag) {
  const on = {};
  const node = {
    tag, hidden: false, value: '', style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} },
    addEventListener(type, f) { (on[type] ||= []).push(f); },
    fire(type, props = {}) {
      const e = { type, defaultPrevented: false, preventDefault() { e.defaultPrevented = true; }, stopPropagation() {}, stopImmediatePropagation() { e.stopped = true; }, ...props };
      for (const f of on[type] || []) { if (e.stopped) break; f(e); }
      return e;
    },
    focus() { if (doc.activeElement === node) return; const was = doc.activeElement; doc.activeElement = node; was?.fire('blur'); },
    matches: (sel) => sel.split(',').map((s) => s.trim()).includes(tag),
    setSelectionRange() {}, setPointerCapture() {},
  };
  return node;
}

const { mountPointer } = await load('pointer-ui.js');
const { mountDraw } = await load('draw-ui.js');
const { mountTextEdit } = await load('text-edit-ui.js');

const KIND = { select: 'select', note: 'note', text: 'box', callout: 'callout', calibrate: 'two' };

function app(tool) {
  const over = element('canvas'), edit = element('textarea'), scale = element('input'), added = [], menus = { closed: 0 };
  edit.hidden = true;
  doc.activeElement = null;
  const style = { fontSize: 12, color: '#c00', textColor: '#c00', face: 'sans' };
  const ST = { tool, sel: new Set(), editing: null, pending: null, drag: null };
  const view = { page: {}, z: 1, seenRotate: 0, toUser: (x, y) => [x, y], toScreen: (q) => q, invalidate() {}, color: (c) => c };
  const store = { get: () => null, change() {} };
  const none = () => {};
  const shared = { ST, view, cmp: {}, envOf: none, pickable: () => [], tolerance: () => 4, status: none, setTool: none, updateCursor: none, refreshAll: none, refreshSelection: none, KIND, TEXT_TYPES: new Set(['text', 'callout']), tlow: (s) => s, clampPt: (v, lo, hi) => Math.max(lo, Math.min(hi, v)) };
  const text = mountTextEdit({ ...shared, ui: { edit, over }, store, commitNew: (m) => added.push(m), tabTo: none });
  const draw = mountDraw({
    ...shared, ...text, ui: {}, store, settings: {}, curSheet: () => ({}), curKey: () => 'k', styleFor: () => style, commitNew: (m) => added.push(m),
    newMarkup: (type, geom) => ({ id: 'm' + added.length, type, style, comment: '', text: '', ...geom }),
    calibrateDialog: () => scale.focus(),
  });
  mountPointer({ ...shared, ...text, ...draw, over, localXY: (e) => [e.clientX, e.clientY], root: element('div'), openCtxMenu: none, finishPoly: none, closeMenus: () => { menus.closed++; } });

  // What a browser sends for one press and release, and what it then does by itself.
  const mousedown = () => { if (!over.fire('mousedown').defaultPrevented) over.focus(); };
  const dialog = element('dialog');   // the scale's: modal, so it covers the sheet
  const covers = ({ left, top, width, height }, x, y) => x >= parseFloat(left) && x <= parseFloat(left) + parseFloat(width) && y >= parseFloat(top) && y <= parseFloat(top) + parseFloat(height);
  async function press(x, y, pointerType = 'mouse') {
    const at = { pointerType, pointerId: 1, button: 0, detail: 0, clientX: x, clientY: y };
    const down = over.fire('pointerdown', at);
    if (pointerType !== 'touch' && !down.defaultPrevented) mousedown();
    over.fire('pointerup', at);
    // after a tap the browser looks again for what is under the finger: by now that can be the dialog or the new box
    if (pointerType === 'touch' && !over.fire('touchend').defaultPrevented && !down.defaultPrevented) {
      if (doc.activeElement === scale) dialog.focus();
      else if (edit.hidden || !covers(edit.style, x, y)) mousedown();
    }
    await turn();
  }
  return { ST, over, edit, scale, added, menus, press };
}

for (const kind of ['mouse', 'pen', 'touch']) {
  for (const tool of ['note', 'text', 'callout']) {
    const a = app(tool);
    await a.press(100, 100, kind);
    ok(!a.edit.hidden && doc.activeElement === a.edit && !a.added.length, kind + ' ' + tool + ': the box stays open with the focus, nothing kept yet', { hidden: a.edit.hidden, focus: doc.activeElement?.tag, added: a.added.length });
    ok(a.menus.closed === (kind === 'touch' ? 1 : 0), kind + ' ' + tool + ': the toolbar\'s menus are closed here only when no click will follow', a.menus.closed);
    a.edit.value = 'door';
    await a.press(400, 400, kind);
    ok(a.edit.hidden && doc.activeElement === a.over && a.added.length === 1 && a.added[0][tool === 'note' ? 'comment' : 'text'] === 'door', kind + ' ' + tool + ': a press outside keeps what was typed', { focus: doc.activeElement?.tag, added: a.added });
  }
  const c = app('calibrate');
  await c.press(100, 100, kind);
  await c.press(300, 100, kind);
  ok(doc.activeElement === c.scale, kind + ' scale by two presses: the length box keeps the focus', doc.activeElement?.tag);
}

// A press that opens nothing is left to the browser.
const s = app('select');
await s.press(100, 100);
ok(!s.over.fire('mousedown').defaultPrevented && !s.over.fire('touchend').defaultPrevented, 'an ordinary press keeps the browser\'s own handling');

console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
