/* SPDX-License-Identifier: Apache-2.0 */
/**
 * notes-ui.js — notes, the pasteboard and private notes (0.9 NOTES.1): the section at the top of the Notes tab, the passphrase
 * dialogs, the Properties control and the small tags on the sheet. Words from i18n; the sealing is lib/notes/private-notes.js.
 *
 *   A note (scope 'note')       shows and hides with one switch; never prints; other PDF readers do not show it, but it is in the
 *                               saved file for anyone with MarkupCraft. Save a clean copy takes it out.
 *   A private note ('private')  the same, sealed with the writer's passphrase: in the file only as ciphertext, never in clear
 *                               anywhere but this screen. Not sent to Live, assistants, the clipboard or any export.
 *   The pasteboard              the desk around the sheet. A markup wholly on it counts as a note (store.offPage), whatever it is.
 *
 * Store: all()/onSheet() are regular markups only, so everything that leaves the app leaves these out by default (model.js).
 * A file's own sealed blobs that this person cannot open stay on `file.sealed` and are written back untouched.
 *
 * A host that keeps a project (SuperCad Studio) sets window.ccPrivateNotesStore = { read(uid) → [blob], write(uid, [blob]) } before files open. Then a
 * saved PDF holds no private notes at all, not even sealed: only a random `uid` naming them, and the host files the sealed blobs in the project.
 * `file.storeBlobs` = what the store holds that this person cannot open; blobs that arrived inside a PDF move to the store once opened and saved.
 * Saved without a host (the same PDF in a browser) the PDF keeps the name, marked `copy`: what the host has under it belongs to the PDF this one was
 * made from. The host reads it for the copy and leaves it alone: at its first save there the copy gets a name of its own, and the older one goes in
 * `from`. A name the host has nothing under (another project, or this one was not saved) is not the end: the names in `from` are asked next.
 *
 *   installNotes(o) → { takeFiled(), adopt(file), packFor(file, remap, opts), fileNotes(file, pack), stateFor(file), restore(file, st), ready, keychain, toggle(on?), setScope(list, scope),
 *                       scopeControl(list), paintTags(ctx), showBoard(), placeSnapshot(clip), lock(), sync() }
 */
import { typedValue } from './units.js';
import { el } from './ui-util.js';
import { t } from './i18n.js';
import { cleanNotesName } from './pdf-write.js';
import { clone, roughBox } from './model.js';
import { noteFromData } from './pdf-read.js';
import { groupsOf } from './groups.js';
import { createKeychain, MIN_PASS } from './private-notes.js';

const LS = 'markupcraft.notesShown';

export function installNotes({ root, store, view, status, dialog, files, curSheet, sheetTitle, author, tname, jumpTo, selectGroup = null, setTool, clearSelection, saveClean, storage = null }) {
  const keychain = createKeychain(storage ? { storage } : {});
  try { store.notesShown = localStorage.getItem(LS) !== '0'; } catch { /* no storage: shown */ }

  // ---- files ---------------------------------------------------------------------------------------------------------------
  const hostStore = () => window.ccPrivateNotesStore || null;
  const nameOf = (f) => ({ uid: f.notesUid || null, copy: !!f.notesCopy, from: f.notesFrom || [] });
  const newName = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
  let filed = false, newest = 0;   // newest: the latest time in a private note sealed or opened here
  /** What the host's store holds of a file, read once: a save or a page operation may come before its notes have. False: it could not be
   * read. Then it is not written either, and what is new stays sealed in the PDF, next to the uid; the next one to ask reads it again. */
  function readStore(f) {
    if (f.storeBlobs) return true;
    const read = async () => {
      let held = [];
      for (const name of f.notesUid ? [f.notesUid, ...(f.notesFrom || [])] : []) { held = (await hostStore().read(name)) || []; if (held.length) break; }
      f.storeKnown = new Set(held.map((b) => b?.iv));   // the blobs of the store this file has had in hand: what else is there at a save is another PDF's
      f.storeBlobs = held.filter((b) => !f.storeOpened?.has(b?.iv));
      return true;
    };
    return f.storeRead ||= read().catch(() => false).finally(() => { f.storeRead = null; });
  }
  /** Those of the names the host's store has nothing under, or cannot tell: they stay with the PDF, as another project may have notes there. */
  async function notHere(names) {
    const left = [];
    for (const name of names) { try { if ((await hostStore().read(name))?.length) continue; } catch { /* it stays */ } left.push(name); }
    return left;
  }
  /** A file's notes in clear, and its private notes as one new sealed blob (null: none). Sealing failing fails the save. */
  async function sealMine(f, remap, ids = store.idsInFile(f.id + ':')) {
    const notes = [], mine = [];
    for (const pg of f.pages) {
      const i = remap ? remap(pg.index) : pg.index;
      if (i < 0) continue;
      for (const m of store.everyOn(pg.key)) {
        if (m.type === 'foreign' || store.isShared(m)) continue;
        const d = { ...clone(m), id: ids.get(m.id) || m.id, sheet: i, v: 1 };
        if (m.scope === 'private') mine.push(d); else notes.push({ ...d, scope: 'note' });
      }
    }
    if (mine.length) newest = Math.max(Date.now(), newest + 1);   // later than what it was made from, also when a clock is wrong
    return { notes, blob: mine.length ? await keychain.sealPayload({ writer: author() || '', at: newest, markups: mine }) : null };
  }
  /** What a file saves. `persist` (a real save or page operation): with a host store, private notes go there and the PDF gets only their uid. Otherwise they stay with the file. `ids`: the ids they are written under (model.js idsInFile).
   * Nothing goes to the host store here: what it keeps must never differ from the PDF on disk, and that one may not be written at all (Cancel, a full
   * disk). The blobs for it come back as `stored`; fileNotes puts them there once the file is saved.
   * `hold` (the copy is read back in place of the file, or only looked at): it names what the store has now, and its `stored` are the `storeBlobs` of
   * the file read back from it (pages-ui.js replaceFile). `inPdf`: the store did not take them; they stay sealed in the PDF, next to the uid. */
  async function packFor(f, remap = null, { persist = true, hold = false, inPdf = false, ids } = {}) {
    const hs = persist && hostStore(), can = hs && await readStore(f) && !inPdf;
    const inStore = [...(f.storeBlobs || [])], sealed = [...(f.sealed || [])];   // now, with the notes on the sheets: one that is opened while those are sealed is not left out
    const { notes, blob } = await sealMine(f, remap, ids);
    const mine = blob ? [blob] : [];
    if (can) {
      const stored = [...inStore, ...mine];
      if (stored.length && !f.notesUid) f.notesUid = newName();
      const pack = { notes, sealed, stored, ...nameOf(f) };   // named with none left too: the save takes them out of the store
      if (hold || !(stored.length || f.storeKnown.size)) return pack;
      if (f.notesCopy) Object.assign(pack, { uid: newName(), copy: false, from: [f.notesUid, ...pack.from] });
      if (!stored.length) pack.from = await notHere(pack.from);   // all deleted: older ones do not come back in their place
      return pack;
    }
    const late = inStore.filter((b) => !f.storeKnown?.has(b?.iv));   // sealed by Lock since the last save: the store does not have them
    const name = { ...nameOf(f), ...(persist ? {} : { uid: null }), ...(hs ? {} : { copy: true }) };
    return { notes, sealed: [...sealed, ...late, ...mine], ...name, unfiled: !!hs && late.length + mine.length > 0 };
  }
  /** The PDF with this `pack` in it is saved: its private notes go to the host's store. What another PDF with the same name has put there since this
   * one read it stays there too. False: the store did not take them, and they must go in the PDF (packFor `inPdf`). */
  async function fileNotes(f, { stored, uid, copy, from }) {
    if (!stored) return true;
    try {
      const now = (uid && await hostStore().read(uid)) || [];
      if (now.length || stored.length) await hostStore().write(uid, [...now.filter((b) => !f.storeKnown.has(b?.iv)), ...stored]);
    } catch { return false; }
    for (const b of stored) f.storeKnown.add(b?.iv);
    Object.assign(f, { notesUid: uid, notesCopy: copy, notesFrom: from });
    if (stored.length) filed = true;
    return true;
  }
  /** Were private notes just filed with the host? Once. */
  const takeFiled = () => { const v = filed; filed = false; return v; };
  /** Open what this person can of a file's sealed notes; they become private markups, unsaved work does not change. */
  async function adopt(f) {
    await ready;
    if (hostStore()) await readStore(f);
    if (keychain.state !== 'open' || !(f.sealed?.length || f.storeBlobs?.length)) { sync(); return 0; }
    const add = new Map();   // id → its newest: the PDF and the host store can both have it (a recovered copy is newer than the store, an older copy of the PDF is not)
    const openAll = async (list) => {
      const left = [];
      for (const blob of list || []) {
        const p = await keychain.openPayload(blob);
        if (!p || !Array.isArray(p.markups)) { left.push(blob); continue; }
        const at = Number(p.at) || 0;   // none: sealed by a build before 0.18; then the store's counts, as it did there
        newest = Math.max(newest, at);
        for (const d of p.markups) {
          const key = (f.pages[d?.sheet] || f.pages[f.pages.length - 1])?.key;   // a sealed note stays put when pages were moved without it: at worst on the last page
          const m = key ? noteFromData(d, key, 'private') : null;
          if (m && !(add.get(m.id)?.at > at)) add.set(m.id, { m, at });
        }
      }
      return left;
    };
    const was = f.sealed, held = f.storeBlobs, sealed = await openAll(was), inStore = held && await openAll(held);
    if (f.sealed !== was || f.storeBlobs !== held) return adopt(f);   // others took their place meanwhile (a recovered copy, another reading): these may be older
    f.sealed = sealed; f.storeBlobs = inStore;   // only now, with the notes going on the sheets: a save while they were opened has them sealed
    if (!files().includes(f)) return 0;   // read back once more meanwhile (Undo, then Redo at once): its page numbers are not the ones on screen any more
    // what is on the file's sheets by now (another reading may have been quicker) is not brought in twice; another file's markup with the same id is no reason to leave a note out
    const here = new Set(store.everything().filter((m) => m.sheet.startsWith(f.id + ':')).flatMap((m) => [m.id, store.fileIds.get(m.id)]));
    const fresh = [...add.values()].map((x) => x.m).filter((m) => !here.has(m.id));
    if (fresh.length) store.load(fresh);
    sync();
    return fresh.length;
  }
  const stateFor = async (f) => {
    const notesName = nameOf(f);   // a save may have given it one that the PDF kept with this copy does not have
    const left = new Set((f.storeBlobs || []).map((b) => b?.iv)), notesOpened = [...(f.storeKnown || [])].filter((iv) => !left.has(iv));   // the blobs of the store that were opened here: what is left of them is in `sealed`
    try { const { notes, sealed } = await packFor(f, null, { persist: false }); return { boardNotes: notes, sealed, notesName, notesOpened }; } catch { return { boardNotes: [], sealed: f.sealed || [], notesName }; }
  };
  /** A recovered copy: its notes and sealed blobs replace what the file held. */
  async function restore(f, st) {
    const add = [];
    for (const d of Array.isArray(st?.boardNotes) ? st.boardNotes : []) { const pg = f.pages[d?.sheet]; const m = pg ? noteFromData(d, pg.key, 'note') : null; if (m) add.push(m); }
    if (add.length) store.load(add);
    if (Array.isArray(st?.sealed)) f.sealed = st.sealed;
    const { uid, copy, from } = cleanNotesName(st?.notesName);
    if (uid) Object.assign(f, { notesUid: uid, notesCopy: copy, notesFrom: from, storeBlobs: null, storeOpened: new Set(Array.isArray(st.notesOpened) ? st.notesOpened : []) });   // read again, under the name of the last save; a note deleted since does not come back
    await adopt(f);
  }
  const allBlobs = () => files().flatMap((f) => [...(f.sealed || []), ...(f.storeBlobs || [])]);
  async function adoptAll() { let n = 0; for (const f of files()) n += await adopt(f); return n; }

  // ---- the passphrase ------------------------------------------------------------------------------------------------------
  function passBody(setup) {
    const pass = el('input', { type: 'password', className: 'mc-input', id: 'mc-pn-pass', autocomplete: setup ? 'new-password' : 'current-password', dataset: { pnPass: '' } });
    const again = setup ? el('input', { type: 'password', className: 'mc-input', id: 'mc-pn-again', autocomplete: 'new-password', dataset: { pnAgain: '' } }) : null;
    const rem = el('input', { type: 'checkbox', id: 'mc-pn-rem', checked: true, dataset: { pnRemember: '' } });
    return { pass, again, rem, body: [
      el('label', { for: 'mc-pn-pass' }, t('pnotes.pass.label')), pass,
      ...(again ? [el('label', { for: 'mc-pn-again' }, t('pnotes.pass.again')), again] : []),
      el('label', { for: 'mc-pn-rem', className: 'mc-radio' }, rem, ' ', t('pnotes.pass.remember')),
      el('p', { className: 'mc-note' }, t(setup ? 'pnotes.pass.warn' : 'pnotes.pass.remember.note')),
    ] };
  }
  /** Turn private notes on, or unlock them. True when they are open. */
  async function ensureOpen() {
    await ready;
    if (keychain.state === 'open') return true;
    const setup = keychain.state === 'off';
    const b = passBody(setup);
    const r = await dialog({ title: t(setup ? 'pnotes.setup.title' : 'pnotes.unlock.title'), text: t(setup ? 'pnotes.setup.text' : 'pnotes.unlock.text'), body: b.body, submit: 'ok',
      buttons: [['cancel', t('dlg.cancel')], ['ok', t(setup ? 'pnotes.setup.ok' : 'pnotes.unlock.ok'), 'btn-plot']],
      check: () => (b.pass.value.length < MIN_PASS ? t('pnotes.pass.short', { n: MIN_PASS }) : b.again && b.again.value !== b.pass.value ? t('pnotes.pass.differ') : '') });
    if (r.key !== 'ok') return false;
    status(t('pnotes.working'));
    const res = await keychain.unlock(b.pass.value, { remember: b.rem.checked, blobs: allBlobs() });
    if (!res.ok) { status(t('pnotes.pass.wrong')); return ensureOpen(); }
    const n = await adoptAll();
    status(n ? t('pnotes.opened', { n }) : t('pnotes.ready'));
    sync();
    return true;
  }
  /** Notes sealed on another device or under another passphrase of this person's: the passphrase opens them too. */
  async function openMore() {
    if (!await ensureOpen()) return;
    const b = passBody(false);
    b.rem.closest('label').hidden = true; b.body[b.body.length - 1].hidden = true;
    const r = await dialog({ title: t('pnotes.more.title'), text: t('pnotes.more.text'), body: b.body, submit: 'ok', buttons: [['cancel', t('dlg.cancel')], ['ok', t('pnotes.unlock.ok'), 'btn-plot']] });
    if (r.key !== 'ok') return;
    status(t('pnotes.working'));
    const added = await keychain.addPassphrase(b.pass.value, allBlobs());
    const n = added ? await adoptAll() : 0;
    status(n ? t('pnotes.opened', { n }) : t('pnotes.more.none'));
    sync();
  }
  /** Seal this person's notes back into their files and out of memory, undo history included. */
  async function lock() {
    for (const f of files()) {
      const { blob } = await sealMine(f);
      if (blob) (f.storeBlobs || (f.sealed ||= [])).push(blob);   // no storeBlobs: no host store, or not read yet
      for (const pg of f.pages) for (const m of store.everyOn(pg.key)) if (m.scope === 'private') store.markups.delete(m.id);
    }
    store.undoStack = []; store.redoStack = [];
    if (store.defaultScope === 'private') store.defaultScope = undefined;
    clearSelection();
    await keychain.lock();
    store.emit('load');
    status(t('pnotes.locked'));
    sync();
  }
  async function forget() {
    const r = await dialog({ title: t('pnotes.forget.title'), text: t('pnotes.forget.text'), buttons: [['cancel', t('dlg.cancel')], ['ok', t('pnotes.forget.ok'), 'btn-plot btn-danger']] });
    if (r.key !== 'ok') return;
    if (keychain.state === 'open') await lock();
    await keychain.forget();
    status(t('pnotes.forgotten'));
    sync();
  }

  // ---- show, hide, what a markup is ------------------------------------------------------------------------------------------
  function toggle(on = !store.notesShown) {
    store.notesShown = !!on;
    try { localStorage.setItem(LS, on ? '1' : '0'); } catch { /* still works this session */ }
    if (!on) clearSelection();
    view.invalidate(true);
    status(t(on ? 'pnotes.shown' : 'pnotes.hidden'));
    sync();
  }
  async function setScope(list, scope) {
    const ms = list.filter((m) => m && !m.locked && m.type !== 'foreign');
    if (!ms.length) return false;
    if (scope === 'private' && !await ensureOpen()) { sync(); return false; }
    store.change(t('pnotes.undo'), (tx) => { for (const m of ms) tx.update(m.id, { scope: scope || null }); });
    if (scope && !store.notesShown) toggle(true);
    return true;
  }
  const scopeSelect = (id, value, onPick) => el('select', { id, className: 'mc-select', onchange: (e) => onPick(e.target.value) },
    ...[['', 'pnotes.scope.regular'], ['note', 'pnotes.scope.note'], ['private', 'pnotes.scope.private']].map(([v, k]) => el('option', { value: v, selected: value === v }, t(k))));
  /** The Properties control for what the selection is. */
  function scopeControl(list) {
    const vals = new Set(list.map((m) => m.scope || ''));
    const sel = scopeSelect('mc-pn-scope', vals.size === 1 ? [...vals][0] : '', async (v) => { if (!await setScope(list, v)) sel.value = vals.size === 1 ? [...vals][0] : ''; });
    sel.dataset.pnScope = '';
    return el('div', { className: 'mc-flat' }, el('label', { for: 'mc-pn-scope' }, t('pnotes.scope.label')), sel);
  }

  // ---- the pasteboard ------------------------------------------------------------------------------------------------------
  function boardBox() {
    const s = curSheet();
    if (!s) return null;
    const [x0, y0, x1, y1] = s.page.view;
    const mx = (x1 - x0) * 0.4, my = (y1 - y0) * 0.08;
    const box = [x0 - mx, y0 - my, x1 + mx, y1 + my];
    for (const m of store.everyOn(s.page.key)) {
      if (store.isShared(m)) continue;
      const b = roughBox(m);
      if (b) { box[0] = Math.min(box[0], b[0]); box[1] = Math.min(box[1], b[1]); box[2] = Math.max(box[2], b[2]); box[3] = Math.max(box[3], b[3]); }
    }
    return box;
  }
  function showBoard() {
    const b = boardBox();
    if (!b) { status(t('need.pdf')); return; }
    if (!store.notesShown) toggle(true);
    view.zoomTo(b, 0.95);
  }
  /** A picture of part of the sheet (Copy area's clip), set beside the sheet at its size on paper, under what is already there. */
  function placeSnapshot(clip) {
    const s = curSheet();
    if (!s || !clip) return null;
    const v = s.page.view, gap = 18;
    const w = clip.px[0] * clip.ptPerPx, h = clip.px[1] * clip.ptPerPx;
    let top = v[3];
    for (const m of store.everyOn(s.page.key)) {
      const b = roughBox(m);
      if (b && b[0] > v[2]) top = Math.min(top, b[1] - gap);
    }
    const rect = [v[2] + gap, top - h, v[2] + gap + w, top];
    let made = null;
    store.change(t('pnotes.undo.snapshot'), (tx) => { made = tx.add({ sheet: s.page.key, type: 'image', rect, img: clip.src, author: author() || '', scope: store.defaultScope === 'private' ? 'private' : 'note' }); });
    showBoard();
    status(t('pnotes.snapshot.done'));
    return made;
  }

  // ---- on the sheet --------------------------------------------------------------------------------------------------------
  function paintTags(ctx) {
    if (!store.notesShown) return;
    const key = curSheet()?.page.key;
    if (!key) return;
    const tagged = store.everyOn(key).filter((m) => !store.isShared(m) && m.type !== 'foreign' && store.shown(m));
    const groups = groupsOf(tagged), done = new Set();
    for (const m of tagged) {
      // one tag for a group (NOTES.2), at the top left of all its notes; one for each note outside a group
      const g = groups.get(m.id);
      if (g && done.has(g.key)) continue;
      if (g) done.add(g.key);
      const list = g ? g.members : [m];
      const boxes = list.map(roughBox).filter(Boolean);
      if (!boxes.length) continue;
      const [x, y] = view.toScreen([Math.min(...boxes.map((b) => b[0])), Math.max(...boxes.map((b) => b[3]))]);
      const priv = list.some((n) => n.scope === 'private');
      const words = [...new Set(list.map((n) => t(n.scope === 'private' ? 'pnotes.tag.private' : 'pnotes.tag.note')))].join(' · ');
      const text = g ? t('grp.tag', { words, n: list.length }) : words;
      ctx.save();
      ctx.font = '600 10px system-ui, sans-serif';   // i18n-ignore
      const w = ctx.measureText(text).width + 8;
      ctx.fillStyle = priv ? '#6d3fc4' : '#9a6a00';
      ctx.fillRect(x, y - 15, w, 14);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(text, x + 4, y - 4.5);
      ctx.restore();
    }
  }

  // ---- the panel -----------------------------------------------------------------------------------------------------------
  const box = root.querySelector('[data-pnotes]');
  const showBox = el('input', { type: 'checkbox', id: 'mc-pn-show', dataset: { pnShow: '' }, onchange: (e) => toggle(e.target.checked) });
  const newSel = scopeSelect('mc-pn-new', '', async (v) => {
    if (v === 'private' && !await ensureOpen()) { newSel.value = store.defaultScope || ''; return; }
    store.defaultScope = v || undefined;
    if (v && !store.notesShown) toggle(true);
    status(t('pnotes.new.' + (v || 'regular')));
    sync();
  });
  newSel.dataset.pnNew = '';
  const lockLine = el('p', { className: 'mc-muted', dataset: { pnState: '' }, role: 'status' });
  const btn = (act, icon, key, onclick, cls = 'btn-line') => el('button', { type: 'button', className: cls + ' btn-sm-cc', dataset: { pnAct: act }, onclick }, el('i', { className: 'bi ' + icon, 'aria-hidden': 'true' }), ' ', t(key));
  const unlockBtn = btn('unlock', 'bi-unlock', 'pnotes.unlock.btn', () => ensureOpen());
  const lockBtn = btn('lock', 'bi-lock', 'pnotes.lock.btn', () => lock());
  const moreBtn = btn('more', 'bi-key', 'pnotes.more.btn', () => openMore());
  const forgetBtn = btn('forget', 'bi-x-circle', 'pnotes.forget.btn', () => forget(), 'btn-line btn-danger');
  const list = el('ol', { className: 'mc-list mc-act', dataset: { pnList: '' } });
  box?.append(
    el('div', { className: 'mc-pn-row' }, el('label', { for: 'mc-pn-show', className: 'mc-radio' }, showBox, ' ', t('pnotes.show'))),
    el('p', { className: 'mc-note' }, t('pnotes.about')),
    el('label', { for: 'mc-pn-new' }, t('pnotes.new.label')), newSel,
    el('div', { className: 'mc-actions' }, btn('board', 'bi-aspect-ratio', 'pnotes.board', () => showBoard()), btn('snap', 'bi-camera', 'pnotes.snapshot', () => setTool('areacopy'))),
    el('h3', { className: 'mc-h' }, t('pnotes.private.h')),
    lockLine,
    el('div', { className: 'mc-actions' }, unlockBtn, lockBtn, moreBtn, forgetBtn),
    el('h3', { className: 'mc-h' }, t('pnotes.send.h')),
    el('p', { className: 'mc-note' }, t(hostStore() ? 'pnotes.send.note.project' : 'pnotes.send.note')),
    el('div', { className: 'mc-actions' }, btn('clean', 'bi-file-earmark-check', 'pnotes.clean', () => saveClean())),
    el('h3', { className: 'mc-h' }, t('pnotes.list.h')),
    list,
  );
  function sync() {
    const mine = store.everything().filter((m) => m.type !== 'foreign' && !store.isShared(m));
    showBox.checked = store.notesShown;
    newSel.value = store.defaultScope || '';
    const st = keychain.state;
    lockLine.textContent = t('pnotes.state.' + st, { n: mine.filter((m) => m.scope === 'private').length });
    unlockBtn.hidden = st === 'open';
    unlockBtn.lastChild.textContent = ' ' + t(st === 'off' ? 'pnotes.setup.btn' : 'pnotes.unlock.btn');
    lockBtn.hidden = moreBtn.hidden = st !== 'open';
    forgetBtn.hidden = st === 'off';
    const row = (m) => el('li', { dataset: { pnRow: m.scope === 'private' ? 'private' : 'note' } },
      el('button', { type: 'button', className: 'mc-linkbtn', onclick: () => { if (!store.notesShown) toggle(true); jumpTo(m.id); } },
        el('i', { className: 'bi ' + (m.scope === 'private' ? 'bi-lock-fill' : 'bi-sticky'), 'aria-hidden': 'true' }), ' ',
        String(typedValue(m, Infinity, 80) || m.text || m.label || m.comment || tname(m.type)).slice(0, 80), ' ', el('span', { className: 'mc-muted' }, sheetTitle(m.sheet))));
    // a group's notes sit together under its name (NOTES.2)
    const groups = groupsOf(store.everything()), done = new Set(), rows = [];
    for (const m of mine) {
      const g = groups.get(m.id);
      if (!g) { rows.push(row(m)); continue; }
      if (done.has(g.key)) continue;
      done.add(g.key);
      const notes = mine.filter((n) => groups.get(n.id) === g);
      rows.push(el('li', { dataset: { pnGroup: g.id } },
        el('button', { type: 'button', className: 'mc-linkbtn', onclick: () => { if (!store.notesShown) toggle(true); selectGroup?.(g.members.map((n) => n.id)); } },
          el('i', { className: 'bi bi-union', 'aria-hidden': 'true' }), ' ', el('strong', {}, g.name || t('grp.unnamed')), ' ', el('span', { className: 'mc-muted' }, sheetTitle(g.sheet))),
        el('ol', { className: 'mc-list mc-group-members' }, ...notes.map(row))));
    }
    list.replaceChildren(...(rows.length ? rows : [el('li', { className: 'mc-muted' }, t('pnotes.list.empty'))]));
    for (const b of root.querySelectorAll('.mc-nav [data-act="notes-toggle"]')) {
      b.setAttribute('aria-pressed', String(store.notesShown));
      const i = b.querySelector('i'); if (i) i.className = 'bi ' + (store.notesShown ? 'bi-eye' : 'bi-eye-slash');
      b.title = t(store.notesShown ? 'nav.notes.on.title' : 'nav.notes.off.title', { n: mine.length });
    }
  }
  let queued = false;
  store.on(() => { if (!queued) { queued = true; queueMicrotask(() => { queued = false; sync(); }); } });
  const ready = keychain.load().catch(() => 'off').then(() => { sync(); });
  return { takeFiled, adopt, packFor, fileNotes, stateFor, restore, ready, keychain, toggle, setScope, scopeControl, paintTags, showBoard, placeSnapshot, lock, ensureOpen, sync };
}
