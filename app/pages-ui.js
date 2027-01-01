/* SPDX-License-Identifier: Apache-2.0 */
/**
 * pages-ui.js: markupcraft.js's 7 bindings for this topic, moved out of init() unchanged (0.11 PERF.71 round two, perf-finish-11 r2; no behaviour change). ST is init()'s state object (tools/perf/main-state.mjs).
 * mountPages(ctx) is called once by init(); ctx carries what the closure shared with this code: values by name, and
 * accessors for the variables init() assigns (read and written as ctx.<name>, exactly as the closure's own variable was).
 */
import { el, frame } from './ui-util.js';
import { t } from './i18n.js';
import { parsePageList, rotatePages, movePages, insertPages, insertBlank, deletePages, orderDelete, extractPages, replacePages } from './pages.js';
import { askReplace } from './replace-ui.js';
import { pageSize, sizeText } from './pagesize.js';
import { openPdf, closePdf } from './pdf-read.js';
import { newId } from './model.js';

export function mountPages(ctx) {
  const { ST, $, ui, store, files, viewStates, curSheet, status, busy, pdfLib, dialog, ask, dl, bake, labelsOf, refreshAll } = ctx;

  // ---- pages (0.4 K1): rotate, move, insert, delete, extract — on the PDF the open sheet belongs to ----
  // The markups are written into the file first, the pages changed, and the file read back, so every markup, thread,
  // scale and sheet name moves with its page. Undo history is cleared (said); the PDF on this computer is untouched.
  const pageEnv = () => ({ pdfjs: ST.libs.pdfjs, pdfLib, docOptions: ST.libs.docOptions });
  ui.insertFile = $('[data-insert-file]');
  ST.insertPick = null;
  ui.insertFile?.addEventListener('change', () => { const f = ui.insertFile.files[0]; ui.insertFile.value = ''; const r = ST.insertPick; ST.insertPick = null; r?.(f || null); });
  ui.insertFile?.addEventListener('cancel', () => { const r = ST.insertPick; ST.insertPick = null; r?.(null); });
  const pickPdf = () => new Promise((done) => { ST.insertPick = done; ui.insertFile.click(); });

  /** Ask for pages of `f` ("1-3, 5"); default the open sheet's page. `danger`: they are deleted, so a range needs both its ends. → 0-based indices or null. */
  async function askPages(f, title, text, okLabel, danger = false) {
    const n = f.pages.length;
    const input = el('input', { type: 'text', className: 'mc-input', id: 'mc-dlg-pages', autocomplete: 'off', value: String((curSheet()?.page.index ?? 0) + 1) });
    input.addEventListener('focus', () => input.select(), { once: true });   // typing replaces the number filled in: "2-" typed in front of a "1" would read 2-1
    let picked = null;
    const r = await dialog({
      title, text,
      body: [el('label', { className: 'mc-k', for: 'mc-dlg-pages' }, t('pages.ask.label', { n })), input, el('p', { className: 'mc-muted' }, t('pages.ask.hint', { name: f.name, n }))],
      buttons: [['cancel', t('dlg.cancel')], ['ok', okLabel, danger ? 'btn-plot btn-danger' : 'btn-plot']], submit: 'ok',
      check: () => { const p = parsePageList(input.value, n, { closed: danger }); picked = p.indices || null; return p.error || ''; },
    });
    return r.key === 'ok' ? picked : null;
  }

  /** One change of a file's pages at a time (false: one is under way): a second one would read the file later, and replaceFile would then not see what was changed after the first had read it (f.readAt). */
  function begin(f) {
    if (f.changing) { status(t('pages.working')); return false; }
    return f.changing = true;
  }

  async function pagesOp(kind) {
    const s = curSheet();
    if (!s) { status(t('need.pdf')); return; }
    ctx.commitEdit(); ctx.cancelOps();
    const f = s.file, n = f.pages.length, i = s.page.index;
    let run, show = i, rot = null, done, remap = null;   // remap: old page index → new (-1 = gone), so the records' pages follow
    const labels = labelsOf(f);
    switch (kind) {
      case 'page-rotate-cw': case 'page-rotate-ccw': {
        const d = kind === 'page-rotate-cw' ? 90 : -90;
        rot = new Map([[i, ((s.page.rotate + d) % 360 + 360) % 360]]);
        run = (lib, b) => rotatePages(lib, b, [i], d);
        done = t(d > 0 ? 'pages.done.rotate_cw' : 'pages.done.rotate_ccw', { sheet: s.page.title });
        break;
      }
      case 'page-move-up': case 'page-move-down': {
        const to = kind === 'page-move-up' ? i - 1 : i + 1;
        if (to < 0 || to >= n) { status(t(to < 0 ? 'pages.first' : 'pages.last', { name: f.name })); return; }
        run = (lib, b) => movePages(lib, b, [i], to, { labels });
        remap = (k) => (k === i ? to : i < to && k > i && k <= to ? k - 1 : i > to && k >= to && k < i ? k + 1 : k);
        show = to;
        done = t('pages.done.move', { sheet: s.page.title, page: to + 1, n });
        break;
      }
      case 'page-insert-pdf': {
        const pick = await pickPdf();
        if (!pick) return;
        if (!/\.pdf$/i.test(pick.name) && pick.type !== 'application/pdf') { status(t('pages.insert.not_pdf', { file: pick.name })); return; }
        const src = new Uint8Array(await pick.arrayBuffer());
        let count = 0;
        run = async (lib, b) => { const r = await insertPages(lib, b, src, i + 1, { labels }); count = r.count; return r.bytes; };
        const added = (await (await pdfLib()).PDFDocument.load(src, { ignoreEncryption: true, updateMetadata: false })).getPageCount();
        remap = (k) => (k > i ? k + added : k);
        show = i + 1;
        done = () => t('pages.done.insert', { n: count, file: pick.name, after: s.page.title });
        break;
      }
      case 'page-insert-blank':
        run = (lib, b) => insertBlank(lib, b, i + 1, { labels, grid: f.blank });
        remap = (k) => (k > i ? k + 1 : k);
        show = i + 1;
        done = t('pages.done.blank', { after: s.page.title });
        break;
      case 'page-add-blank':   // a blank set (File › New): one more page like the others, at its end
        run = (lib, b) => insertBlank(lib, b, n, { labels, grid: f.blank });
        show = n;
        done = t('pages.done.add_blank', { name: f.name, n: n + 1 });
        break;
      case 'page-delete': {
        const idx = await askPages(f, t('pages.delete.title'), t('pages.delete.text'), t('pages.delete.ok'), true);
        if (!idx) return;
        if (idx.length >= n) { await ask(t('pages.delete.title'), t('pages.err.all'), [['cancel', t('dlg.ok'), 'btn-plot']]); return; }
        const recs = (ST.fieldUi?.stateFor(f) || []).filter((r) => !r.removed);   // the ones kept with a second copy too, which no list shows
        const lost = idx.reduce((a, k) => a + store.onSheet(f.pages[k].key).length + recs.filter((r) => r.sheet === k).length, 0);
        if (lost && await ask(t('pages.delete.title'), t('pages.delete.markups', { n: lost, pages: idx.length }), [['cancel', t('dlg.cancel')], ['ok', t('pages.delete.ok'), 'btn-plot btn-danger']]) !== 'ok') return;
        run = (lib, b) => deletePages(lib, b, idx, { labels });
        remap = (k) => (idx.includes(k) ? -1 : k - idx.filter((d) => d < k).length);
        const left = orderDelete(n, idx);
        show = Math.max(0, left.findIndex((k) => k >= i)); if (left[show] === undefined) show = left.length - 1;
        done = t('pages.done.delete', { n: idx.length, name: f.name });
        break;
      }
      case 'page-extract': return extractPages_(f);
      case 'page-replace': return replaceOp(s);
      default: return;
    }
    if (!begin(f)) return;
    busy(t('pages.working'));
    await frame();
    try {
      const lib = await pdfLib();
      const { bytes: baked, stored } = await bake(f, lib, { rot, remap, keepNotes: true, hold: true, back: true });
      const out = await run(lib, baked);
      await replaceFile(f, out, show, kind === 'page-insert-pdf' ? remap : null, stored);
      status((typeof done === 'function' ? done() : done) + ' ' + t('pages.no_undo'));
    } catch (e) {
      f.changing = false;
      busy('');
      await ask(t('pages.failed'), e.message || String(e), [['cancel', t('dlg.ok'), 'btn-plot']]);
    }
    busy('');
  }


  /** "A1 · 841 × 594 mm" for a page record ({width,height,rotate,userUnit} or {view,rotate,userUnit}). */
  function sizeLabel(pg) {
    const w = pg.width ?? pg.view[2] - pg.view[0], h = pg.height ?? pg.view[3] - pg.view[1];
    const turned = (pg.rotate || 0) % 180;
    const z = pageSize({ width: turned ? h : w, height: turned ? w : h, userUnit: pg.userUnit || 1 });
    return (z.name || t('psize.custom')) + ' · ' + sizeText(z).replace(/ \(.*/, '');
  }

  /**
   * Pages › Replace pages from a PDF (FX.848): the open page (or the run of pages picked in the sheet list) is taken out and the chosen
   * pages of another PDF put in its place, as ONE undo step: the step keeps the file as it was and as it became, and reads either back.
   */
  async function replaceOp(s) {
    const f = s.file;
    let run = [s];
    const picked = ctx.pickedSheets ? ctx.pickedSheets() : [];
    if (picked.length > 1 && picked.some((x) => x === s)) {
      const idx = picked.map((x) => x.page.index).sort((a, b) => a - b);
      if (picked.some((x) => x.file !== f) || idx.some((k, i) => i && k !== idx[i - 1] + 1)) { await ask(t('replace.title'), t('replace.err.run'), [['cancel', t('dlg.ok'), 'btn-plot']]); return; }
      run = [...picked].sort((a, b) => a.page.index - b.page.index);
    }
    const pick = await pickPdf();
    if (!pick) return;
    if (!/\.pdf$/i.test(pick.name) && pick.type !== 'application/pdf') { status(t('pages.insert.not_pdf', { file: pick.name })); return; }
    const src = new Uint8Array(await pick.arrayBuffer());
    const what = run.length === 1 ? t('replace.what.one', { sheet: run[0].page.title }) : t('replace.what.many', { n: run.length, first: run[0].page.title, last: run.at(-1).page.title });
    let ans;
    try {
      ans = await askReplace({ dialog, pdfjs: ST.libs.pdfjs, docOptions: ST.libs.docOptions, bytes: src, name: pick.name, what, old: run.map((x) => x.page), sizeLabel });
    } catch (e) { await ask(t('pages.failed'), e.message || String(e), [['cancel', t('dlg.ok'), 'btn-plot']]); return; }
    if (!ans) return;
    const a = run[0].page.index, R = run.length, N = ans.indices.length, pair = N === R;
    const remap = (k) => (k < a ? k : k >= a + R ? k - R + N : !ans.keep ? -1 : pair ? k : k === a ? a : -1);
    const id = f.id, labels = labelsOf(f);
    if (!begin(f)) return;
    busy(t('pages.working'));
    await frame();
    try {
      const lib = await pdfLib();
      // the copy Undo puts back has the page numbers of now; the records and notes get their new ones in the copy that is made from it
      const { bytes: before, stored } = await bake(f, lib, { keepNotes: true, hold: true, back: true });
      const byPage = { records: ST.fieldUi?.packFor(f, remap) ?? null, notes: await ST.notesUi?.packFor(f, remap, { hold: true, ids: new Map() }) ?? null };
      const r = await replacePages(lib, before, src, a, { indices: ans.indices, count: R, labels, keepMarkups: ans.keep, byPage });
      await replaceFile(f, r.bytes, a, remap, byPage.notes?.stored);
      let step = null;
      let replaced = true;   // the file has the new pages
      const swap = async (bytes, which) => {
        const cur = files.find((x) => x.id === id);
        if (!cur || replaced !== (which === 'undo')) return;   // Redo pressed before an Undo that was then left out (or the other way round): the file is that way already
        const free = begin(cur);
        if (free) cur.readAt = store.dirtySheets.now;   // it goes back to a copy made before: what is changed from here on is not in that (replaceFile)
        busy(t('pages.working'));
        await frame();
        try {
          if (!free) throw new Error(t('pages.err.changed'));
          ctx.commitEdit(); ctx.cancelOps();
          await replaceFile(cur, bytes, a, which === 'undo' ? null : remap, which === 'undo' ? stored : byPage.notes?.stored);
          // reading the file back clears the history; the one step goes back where it now belongs
          if (which === 'undo') { store.undoStack = []; store.redoStack = [step]; } else { store.undoStack = [step]; store.redoStack = []; }
          status(t(which === 'undo' ? 'replace.undone' : 'replace.redone'));
          replaced = which !== 'undo';
        } catch (e) {
          if (free) cur.changing = false;
          if (files.includes(cur)) {   // the file is as it was, and so is its history: the step is back in its place, before what was changed meanwhile
            const since = store.undoStack.filter((x) => x !== step);
            store.undoStack = which === 'undo' ? [step, ...since] : since;
            store.redoStack = which === 'undo' || since.length ? [] : [step];
            refreshAll();
          }
          await ask(t('pages.failed'), e.message || String(e), [['cancel', t('dlg.ok'), 'btn-plot']]);
        }
        busy('');
      };
      let turn = Promise.resolve();   // Undo and Redo pressed right after each other: each waits until the file of the one before is in
      const queue = (bytes, which) => { turn = turn.then(() => swap(bytes, which)); };
      store.pushExternal(t('replace.undo', { n: N }), { undo: () => queue(before, 'undo'), redo: () => queue(r.bytes, 'redo') });
      step = store.undoStack.at(-1);
      status(t(r.kept ? 'replace.done_kept' : 'replace.done', { n: N, what, file: pick.name }) + ' ' + t('replace.undo_hint'));
    } catch (e) {
      f.changing = false;
      busy('');
      await ask(t('pages.failed'), e.message || String(e), [['cancel', t('dlg.ok'), 'btn-plot']]);
    }
    busy('');
  }

  /**
   * Pages that came from a copy of this PDF carry the ids of its markups: the ones that were here keep them, the ones that came in get
   * new ones. The ones that were here are on the page `remap` gives, after what came in with it (pages.js replacePages).
   */
  function freshIds(f, rec, remap) {
    const ours = new Map();   // id → the sheet its markup is on now; '' = not one of these
    for (const m of store.everything()) {
      if (!m.sheet.startsWith(f.id + ':')) continue;
      const to = remap(+m.sheet.slice(f.id.length + 1)), own = store.fileIds.get(m.id);
      if (to < 0) continue;   // went with its page
      ours.set(m.id, m.scope === 'private' ? '' : f.id + ':' + to);   // a private note is still sealed here: read after these
      if (own && !ours.has(own)) ours.set(own, '');
    }
    for (const m of [...rec.markups].reverse()) {
      if (!ours.has(m.id)) continue;
      if (ours.get(m.id) === m.sheet) ours.set(m.id, ''); else m.id = newId();
    }
  }

  /** Put a changed copy of a file in place of the file: read it back, its sheets marked unsaved, and show page `show`. `remap`: where its pages went, when pages of another PDF came in. `stored`: its private notes for the host's store, which is written when the file is saved (notes-ui.js packFor, `hold`). */
  async function replaceFile(f, bytes, show = 0, remap = null, stored = null) {
    ctx.stopCompare();
    const rec = await openPdf(pageEnv(), bytes, { fileId: f.id, name: f.name });
    // changed since the copy was made (f.readAt): that would be gone with the file the copy takes the place of
    ST.formUi?.flush();
    if (store.dirtySheets.since(f.id + ':', f.readAt)) { await closePdf(rec.doc); throw new Error(t('pages.err.changed')); }
    if (remap) freshIds(f, rec, remap);
    if (stored) Object.assign(rec, { storeBlobs: [...stored], storeKnown: f.storeKnown });
    const at = files.indexOf(f);
    for (const k of [...store.dirtySheets]) if (k.startsWith(f.id + ':')) store.dirtySheets.delete(k);
    for (const k of [...viewStates.keys()]) if (k.startsWith(f.id + ':')) viewStates.delete(k);
    store.dropSheets(f.id + ':');   // also clears undo: the history named pages that moved
    ctx.forgetText(f.id + ':');
    for (const k of [...ctx.segCache.keys()]) if (k.startsWith(f.id + ':')) ctx.segCache.delete(k);
    f.auto?.close();
    files[at] = rec;
    store.load(rec.markups, rec.calibrations, rec.sheetNames, rec.layers, rec.columns);
    ST.notesUi?.adopt(rec);   // 0.9 NOTES.1
    ST.fieldUi?.loadFrom(rec);
    await ST.formUi?.prepare(rec);   // the values typed so far were written into the copy (bake)
    for (const pg of rec.pages) store.dirtySheets.add(pg.key);
    ctx.baseUi.forget(f);
    await closePdf(f.doc);
    ST.sel = new Set();
    ST.cur = -1;
    ctx.rebuildSheets();
    const key = rec.pages[Math.max(0, Math.min(rec.pages.length - 1, show))].key;
    await ctx.goTo(ST.sheets.findIndex((x) => x.page.key === key));
    refreshAll();
  }

  async function extractPages_(f) {
    const idx = await askPages(f, t('pages.extract.title'), t('pages.extract.text'), t('pages.extract.ok'));
    if (!idx) return;
    busy(t('pages.working'));
    await frame();
    try {
      const lib = await pdfLib();
      const { bytes: baked } = await bake(f, lib, { burn: true });
      const out = await extractPages(lib, baked, idx);
      const name = t('pages.extract.file', { name: f.name.replace(/\.pdf$/i, ''), pages: rangeText(idx) }) + '.pdf';
      dl(out, name, 'application/pdf');
      status(t('pages.done.extract', { n: idx.length, file: name }));
    } catch (e) {
      busy('');
      await ask(t('pages.failed'), e.message || String(e), [['cancel', t('dlg.ok'), 'btn-plot']]);
    }
    busy('');
  }

  /** [0,1,2,4] → "1-3, 5" */
  function rangeText(idx) {
    const v = [...idx].sort((a, b) => a - b).map((k) => k + 1), out = [];
    for (let k = 0; k < v.length; k++) { let j = k; while (j + 1 < v.length && v[j + 1] === v[j] + 1) j++; out.push(j > k ? v[k] + '-' + v[j] : String(v[k])); k = j; }
    return out.join(', ');
  }

  return { pagesOp };
}
